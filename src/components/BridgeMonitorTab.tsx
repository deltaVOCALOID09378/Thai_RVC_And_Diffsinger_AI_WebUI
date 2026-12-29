// ==============================================================================
// File: src/components/BridgeMonitorTab.tsx | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Description: Python <-> C++ Realtime VST IPC Bridge Monitor & Single-Purpose
//              Workspace Architecture Inspector.
// ==============================================================================

import React, { useCallback, useEffect, useState } from 'react';
import { Cable, Play, RefreshCw, CheckCircle2, XCircle, FolderTree, SlidersHorizontal } from 'lucide-react';
import type { BridgeConfig, BridgeMetrics, WorkspaceFileRole } from '../types';

interface BridgeStatusResponse {
  protocol: {
    version?: number;
    magicHex?: string;
    headerBytes?: number;
    maxFrames?: number;
    offsets?: Record<string, number>;
    statusCodes?: Record<string, number>;
  };
  config: BridgeConfig;
  metrics: BridgeMetrics;
  bridgeFiles: WorkspaceFileRole[];
  contractAligned: boolean;
}

interface ArchitectureResponse {
  singlePurposeFiles: WorkspaceFileRole[];
  removedDuplicates: string[];
}

interface BridgeMonitorTabProps {
  onBridgeConfigSynced?: (cfg: BridgeConfig) => void;
  onToast: (msg: string) => void;
}

export const BridgeMonitorTab: React.FC<BridgeMonitorTabProps> = ({
  onBridgeConfigSynced,
  onToast,
}) => {
  const [status, setStatus] = useState<BridgeStatusResponse | null>(null);
  const [arch, setArch] = useState<ArchitectureResponse | null>(null);
  const [cfg, setCfg] = useState<BridgeConfig>({
    sampleRate: 48000,
    blockMs: 130,
    crossfadeMs: 80,
    extraMs: 2000,
    f0Method: 'rmvpe',
    pitch: 0,
    formant: 0,
    indexRate: 0.75,
    rmsMix: 0.5,
    threshold: -60,
  });
  const [handshakeLog, setHandshakeLog] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const loadAll = useCallback(async () => {
    try {
      const [bridgeRes, archRes] = await Promise.all([
        fetch('/api/bridge/status'),
        fetch('/api/system/architecture'),
      ]);
      const bridgeData: BridgeStatusResponse = await bridgeRes.json();
      const archData: ArchitectureResponse = await archRes.json();
      setStatus(bridgeData);
      setCfg(bridgeData.config);
      setArch(archData);
      onBridgeConfigSynced?.(bridgeData.config);
    } catch {
      onToast('ไม่สามารถโหลดสถานะ Python ↔ C++ Bridge ได้');
    }
  }, [onBridgeConfigSynced, onToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleApplyConfig = async (next: BridgeConfig) => {
    setCfg(next);
    try {
      const res = await fetch('/api/bridge/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      const data = await res.json();
      if (res.ok && data.metrics) {
        setStatus((prev) =>
          prev ? { ...prev, config: data.config, metrics: data.metrics } : prev,
        );
        onBridgeConfigSynced?.(data.config);
      }
    } catch {
      onToast('บันทึกค่า Bridge ไม่สำเร็จ');
    }
  };

  const handleRunHandshake = async () => {
    setIsBusy(true);
    try {
      const res = await fetch('/api/bridge/handshake', { method: 'POST' });
      const data = await res.json();
      setHandshakeLog(data.log || '');
      onToast(
        data.ok
          ? 'Python ↔ C++ Handshake สมบูรณ์ 100% (0x50564352)'
          : 'ตรวจพบไฟล์สะพานเชื่อมไม่ครบถ้วน',
      );
    } catch (err) {
      setHandshakeLog(`[ERR] Handshake failed: ${String(err)}`);
    } finally {
      setIsBusy(false);
    }
  };

  const metrics = status?.metrics;

  return (
    <div className="space-y-5">
      {/* Top 4 Hardware / IPC Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-[#333333] bg-[#222222] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#9A9A9A]">
            IPC Shared Memory Magic
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
            {status?.protocol.magicHex || '0x50564352'}
          </div>
          <div className="mt-1 text-[11px] text-[#B0B0B0]">
            Header {status?.protocol.headerBytes || 4096} B · v{status?.protocol.version || 1}
          </div>
        </div>

        <div className="rounded border border-[#333333] bg-[#222222] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#9A9A9A]">
            Block Geometry
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
            {metrics ? `${metrics.blockFrames} fr` : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[#B0B0B0] tabular-nums">
            {cfg.sampleRate.toLocaleString()} Hz · ZC {metrics?.zc ?? '—'}
          </div>
        </div>

        <div className="rounded border border-[#333333] bg-[#222222] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#9A9A9A]">
            SOLA Effective Crossfade
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
            {metrics ? `${metrics.effectiveCrossfadeMs} ms` : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[#B0B0B0] tabular-nums">
            Buffer {metrics?.solaBufferFrames ?? '—'} frames
          </div>
        </div>

        <div className="rounded border border-[#333333] bg-[#222222] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#9A9A9A]">
            Estimated Bridge Latency
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-[#FF6644] tabular-nums">
            {metrics ? `${metrics.latencyMs} ms` : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[#B0B0B0] tabular-nums">
            {metrics?.latencyFrames ?? '—'} frames · {status?.contractAligned ? 'SYNCED' : 'CHECK'}
          </div>
        </div>
      </div>

      {/* Interactive Geometry Config + Handshake */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded border border-[#333333] bg-[#222222] p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[#2E2E2E] pb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <SlidersHorizontal className="h-4 w-4 text-[#CC2200]" />
              ปรับแต่งสัญญาประสานงาน Python ↔ C++ Realtime VST
            </div>
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#1A1A1A] px-2.5 py-1 text-xs text-[#D4D4D4] hover:border-[#CC2200] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              รีเฟรช
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#CCCCCC]">
                Sample Rate (Hz)
              </label>
              <select
                value={cfg.sampleRate}
                onChange={(e) =>
                  handleApplyConfig({ ...cfg, sampleRate: Number(e.target.value) })
                }
                className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-xs font-mono text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
              >
                <option value={32000}>32,000 Hz</option>
                <option value={40000}>40,000 Hz</option>
                <option value={44100}>44,100 Hz</option>
                <option value={48000}>48,000 Hz (Studio Default)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#CCCCCC]">
                Realtime F0 Algorithm
              </label>
              <select
                value={cfg.f0Method}
                onChange={(e) =>
                  handleApplyConfig({
                    ...cfg,
                    f0Method: e.target.value as BridgeConfig['f0Method'],
                  })
                }
                className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-xs font-mono text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
              >
                <option value="rmvpe">RMVPE (Thai Tone Accurate)</option>
                <option value="fcpe">FCPE (Ultra Low-Latency)</option>
                <option value="pm">PM (Lightweight CPU)</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label className="text-[#CCCCCC]">Block Time (ms)</label>
                <span className="font-mono text-[#FF6644] tabular-nums">{cfg.blockMs} ms</span>
              </div>
              <input
                type="range"
                min={30}
                max={400}
                step={10}
                value={cfg.blockMs}
                onChange={(e) =>
                  handleApplyConfig({ ...cfg, blockMs: Number(e.target.value) })
                }
                className="w-full mt-1.5"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label className="text-[#CCCCCC]">SOLA Crossfade (ms)</label>
                <span className="font-mono text-[#FF6644] tabular-nums">{cfg.crossfadeMs} ms</span>
              </div>
              <input
                type="range"
                min={10}
                max={200}
                step={5}
                value={cfg.crossfadeMs}
                onChange={(e) =>
                  handleApplyConfig({ ...cfg, crossfadeMs: Number(e.target.value) })
                }
                className="w-full mt-1.5"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label className="text-[#CCCCCC]">Extra Context Window (ms)</label>
                <span className="font-mono text-[#FF6644] tabular-nums">{cfg.extraMs} ms</span>
              </div>
              <input
                type="range"
                min={500}
                max={4000}
                step={100}
                value={cfg.extraMs}
                onChange={(e) =>
                  handleApplyConfig({ ...cfg, extraMs: Number(e.target.value) })
                }
                className="w-full mt-1.5"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label className="text-[#CCCCCC]">Index Rate</label>
                <span className="font-mono text-[#FF6644] tabular-nums">
                  {cfg.indexRate.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={cfg.indexRate}
                onChange={(e) =>
                  handleApplyConfig({ ...cfg, indexRate: Number(e.target.value) })
                }
                className="w-full mt-1.5"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleRunHandshake}
              className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#CC2200] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              ทดสอบ Handshake Python ↔ C++ (Verify Shared Memory &amp; Relative Paths)
            </button>

            <textarea
              readOnly
              rows={7}
              value={handshakeLog}
              placeholder="กดปุ่มทดสอบ Handshake เพื่อตรวจสอบความสอดคล้องของ C++ WorkerClient และ Python rvc_worker.py..."
              className="w-full rounded border border-[#333333] bg-[#141414] p-3 font-mono text-[11px] text-[#E0E0E0]"
            />
          </div>
        </div>

        {/* Shared IPC Offsets Table */}
        <div className="lg:col-span-5 rounded border border-[#333333] bg-[#222222] p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-[#2E2E2E] pb-3 text-sm font-semibold text-white">
            <Cable className="h-4 w-4 text-[#CC2200]" />
            Byte Offset Contract (ipc_protocol.json ↔ IpcProtocol.hpp)
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#333333] text-[11px] text-[#9A9A9A]">
                  <th className="py-1.5 pr-3">Field</th>
                  <th className="py-1.5 text-right">Byte Offset</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2C2C2C] font-mono tabular-nums">
                {Object.entries(status?.protocol.offsets || {}).map(([field, offset]) => (
                  <tr key={field}>
                    <td className="py-1.5 pr-3 text-[#DCDCDC]">{field}</td>
                    <td className="py-1.5 text-right text-[#FF6644]">+{offset} B</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Deduplicated Single-Purpose Architecture Audit */}
      <div className="rounded border border-[#333333] bg-[#222222] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#2E2E2E] pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <FolderTree className="h-4 w-4 text-[#CC2200]" />
            แผนผังไฟล์เฉพาะทาง (1 File = 1 Exclusive Role · Zero Duplicates)
          </div>
          <div className="text-xs font-mono text-[#A8A8A8] tabular-nums">
            Verified: {arch?.singlePurposeFiles.filter((f) => f.exists).length ?? 0}/
            {arch?.singlePurposeFiles.length ?? 0} · Removed Duplicates:{' '}
            {arch?.removedDuplicates.length ?? 0}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#333333] text-[11px] text-[#9A9A9A]">
                <th className="py-2 pr-3">หน้าที่หลัก (Exclusive Role)</th>
                <th className="py-2 pr-3">ตำแหน่งไฟล์จริง (Exact Path)</th>
                <th className="py-2 pr-3">หมวดหมู่</th>
                <th className="py-2 text-right">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B2B2B]">
              {(arch?.singlePurposeFiles || []).map((row) => (
                <tr key={row.filePath}>
                  <td className="py-2 pr-3 text-[#EAEAEA] font-medium">{row.role}</td>
                  <td className="py-2 pr-3 font-mono text-[#FF7755]">{row.filePath}</td>
                  <td className="py-2 pr-3 text-[#B0B0B0]">{row.category}</td>
                  <td className="py-2 text-right">
                    {row.exists ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#52D17A]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        VERIFIED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FF5533]">
                        <XCircle className="h-3.5 w-3.5" />
                        MISSING
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {arch && arch.removedDuplicates.length > 0 && (
          <div className="border-t border-[#2E2E2E] pt-3 text-xs text-[#A8A8A8]">
            <span className="font-semibold text-[#E5E5E5]">ไฟล์ซ้ำซ้อนที่ลบออกถาวรแล้ว: </span>
            <span className="font-mono">{arch.removedDuplicates.join(' · ')}</span>
          </div>
        )}
      </div>
    </div>
  );
};
