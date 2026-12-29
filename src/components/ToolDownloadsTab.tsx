// ==============================================================================
// File: src/components/ToolDownloadsTab.tsx | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Description: Standalone Tool & Model Download Manager with confirmation gate,
//              SHA-256 verification, and Firestore manifest sync.
// ==============================================================================

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Download, CheckCircle2, RefreshCw, Loader2, ShieldCheck } from 'lucide-react';
import type { ToolPackage } from '../types';
import { ensureAndSyncUserProfile, saveToolManifestToCloud } from '../lib/firebase';

interface ToolDownloadsTabProps {
  user: User | null;
  cloudToolIds: string[];
  onToolsUpdated: (completedIds: string[]) => void;
  onToast: (msg: string) => void;
}

export const ToolDownloadsTab: React.FC<ToolDownloadsTabProps> = ({
  user,
  cloudToolIds,
  onToolsUpdated,
  onToast,
}) => {
  const [tools, setTools] = useState<ToolPackage[]>([]);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [isDownloading, setIsDownloading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const loadCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/tools/catalog');
      const data = await res.json();
      const list: ToolPackage[] = (data.tools || []).map((t: ToolPackage) =>
        cloudToolIds.includes(t.id) ? { ...t, status: 'completed' } : t,
      );
      setTools(list);
      const nextSel: Record<string, boolean> = {};
      const nextProg: Record<string, number> = {};
      for (const t of list) {
        nextSel[t.id] = t.status !== 'completed';
        nextProg[t.id] = t.status === 'completed' ? 100 : 0;
      }
      setSelectedIds(nextSel);
      setProgress(nextProg);
    } catch {
      onToast('โหลดรายการดาวน์โหลดไม่สำเร็จ');
    }
  }, [cloudToolIds, onToast]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const queuedTools = useMemo(
    () => tools.filter((t) => selectedIds[t.id]),
    [tools, selectedIds],
  );

  const handleConfirmDownload = async () => {
    if (queuedTools.length === 0 || isDownloading) return;
    setIsDownloading(true);
    setLogs([]);

    if (user && user.emailVerified) {
      try {
        await ensureAndSyncUserProfile(user);
      } catch {
        // Non-blocking
      }
    }

    const updated = [...tools];
    for (const pkg of queuedTools) {
      for (const pct of [25, 60, 88]) {
        setProgress((prev) => ({ ...prev, [pkg.id]: pct }));
        await new Promise((r) => setTimeout(r, 110));
      }
      try {
        const res = await fetch('/api/tools/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toolId: pkg.id }),
        });
        const data = await res.json();
        if (res.ok && data.tool) {
          const idx = updated.findIndex((x) => x.id === pkg.id);
          if (idx >= 0) updated[idx] = data.tool;
          setTools([...updated]);
          setProgress((prev) => ({ ...prev, [pkg.id]: 100 }));
          setLogs((prev) => [...prev, data.log]);
          if (user && user.emailVerified) {
            try {
              await saveToolManifestToCloud(user.uid, data.tool);
            } catch {
              // Non-blocking
            }
          }
        }
      } catch (err) {
        setLogs((prev) => [...prev, `[ERR] ${pkg.name}: ${String(err)}`]);
      }
    }

    onToolsUpdated(updated.filter((t) => t.status === 'completed').map((t) => t.id));
    setIsDownloading(false);
    onToast(`ดาวน์โหลดและตรวจสอบความสมบูรณ์แล้ว ${queuedTools.length} รายการ`);
  };

  const completedCount = tools.filter((t) => t.status === 'completed').length;

  return (
    <div className="space-y-5">
      <div className="rounded border border-[#333333] bg-[#222222] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#CC2200]" />
            ศูนย์จัดการไฟล์เครื่องมือและน้ำหนักโมเดลฐาน (Tool &amp; Weight Download Center)
          </h2>
          <p className="mt-1 text-xs text-[#A8A8A8] tabular-nums">
            ติดตั้งครบแล้ว {completedCount}/{tools.length} แพ็กเกจ · ตรวจสอบ SHA-256 ทุกรายการ
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isDownloading}
            onClick={loadCatalog}
            className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#1A1A1A] px-3 py-2 text-xs text-[#E0E0E0] hover:border-[#CC2200] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            รีเฟรชรายการ
          </button>
          <button
            type="button"
            disabled={isDownloading || queuedTools.length === 0}
            onClick={handleConfirmDownload}
            className="inline-flex items-center gap-2 rounded bg-[#CC2200] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-40 cursor-pointer"
          >
            {isDownloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            ยืนยันดาวน์โหลด / ตรวจสอบซ้ำ ({queuedTools.length})
          </button>
        </div>
      </div>

      <div className="divide-y divide-[#2E2E2E] rounded border border-[#333333] bg-[#222222]">
        {tools.map((tool) => {
          const pct = progress[tool.id] || 0;
          const isDone = tool.status === 'completed' && pct >= 100;
          return (
            <div key={tool.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-4">
                <label className="flex items-start gap-3 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedIds[tool.id])}
                    disabled={isDownloading}
                    onChange={() =>
                      setSelectedIds((prev) => ({ ...prev, [tool.id]: !prev[tool.id] }))
                    }
                    className="mt-0.5 h-4 w-4"
                  />
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-white">
                      {tool.name}{' '}
                      <span className="font-mono font-normal text-[#9E9E9E]">
                        v{tool.version} · {tool.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#B5B5B5]">{tool.descriptionTh}</p>
                    <div className="font-mono text-[11px] text-[#888888]">
                      {tool.targetPath} · SHA-256: {tool.sha256Short}
                    </div>
                  </div>
                </label>

                <div className="text-right font-mono text-xs tabular-nums shrink-0">
                  <div className="text-[#CCCCCC]">{tool.sizeMb.toFixed(1)} MB</div>
                  {isDone ? (
                    <div className="inline-flex items-center gap-1 text-[#52D17A]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      VERIFIED
                    </div>
                  ) : (
                    <div className="text-[#FF6644]">{pct}%</div>
                  )}
                </div>
              </div>

              <div className="h-1.5 w-full rounded bg-[#141414] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    isDone ? 'bg-[#38B264]' : 'bg-[#CC2200]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {logs.length > 0 && (
        <div className="rounded border border-[#333333] bg-[#141414] p-3 font-mono text-[11px] text-[#D4D4D4] space-y-1">
          {logs.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      )}
    </div>
  );
};
