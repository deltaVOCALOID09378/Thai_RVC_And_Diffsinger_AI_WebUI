// ==============================================================================
// File: src/components/SettingsTab.tsx | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Description: Account Management (Gmail, GitHub, Microsoft), Firestore Cloud
//              Backup Snapshots, Local JSON Export, Preferences & Legal Review.
// ==============================================================================

import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  Download,
  LogOut,
  RotateCcw,
  Save,
  Trash2,
  Loader2,
  Scale,
  Sliders,
  Info,
} from 'lucide-react';
import type { BridgeConfig, StudioBackupSnapshot, UserStudioProfile } from '../types';
import {
  type AuthProviderKind,
  createCloudBackup,
  deleteCloudBackup,
  ensureAndSyncUserProfile,
  listCloudBackups,
  signInWithStudioProvider,
  signOutStudio,
} from '../lib/firebase';

interface SettingsTabProps {
  user: User | null;
  profile: UserStudioProfile | null;
  activeModel: string;
  bridgeConfig: BridgeConfig;
  experimentsCount: number;
  guidesCollapsed: boolean;
  onToggleGuidesCollapsed: (next: boolean) => void;
  onProfileUpdated: (next: UserStudioProfile) => void;
  onRestoreBackup: (snapshot: StudioBackupSnapshot) => Promise<void>;
  onOpenWizard: () => void;
  onOpenLegalTab: () => void;
  onToast: (msg: string) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  user,
  profile,
  activeModel,
  bridgeConfig,
  experimentsCount,
  guidesCollapsed,
  onToggleGuidesCollapsed,
  onProfileUpdated,
  onRestoreBackup,
  onOpenWizard,
  onOpenLegalTab,
  onToast,
}) => {
  const [authBusy, setAuthBusy] = useState<AuthProviderKind | null>(null);
  const [authError, setAuthError] = useState('');
  const [backups, setBackups] = useState<StudioBackupSnapshot[]>([]);
  const [loadingBackups, setLoadingBackups] = useState(false);
  const [savingBackup, setSavingBackup] = useState(false);
  const [backupLabel, setBackupLabel] = useState('Studio Snapshot');
  const [backupNotes, setBackupNotes] = useState('');
  const [showProviderHelp, setShowProviderHelp] = useState(false);

  const [autoCloudBackup, setAutoCloudBackup] = useState(profile?.autoCloudBackup ?? true);
  const [defaultF0Method, setDefaultF0Method] = useState<UserStudioProfile['defaultF0Method']>(
    profile?.defaultF0Method || 'rmvpe',
  );
  const [preferredLanguage, setPreferredLanguage] = useState<
    UserStudioProfile['preferredLanguage']
  >(profile?.preferredLanguage || 'th-EN');

  useEffect(() => {
    if (!profile) return;
    setAutoCloudBackup(profile.autoCloudBackup);
    setDefaultF0Method(profile.defaultF0Method);
    setPreferredLanguage(profile.preferredLanguage);
  }, [profile]);

  const refreshBackups = useCallback(async () => {
    if (!user || !user.emailVerified) {
      setBackups([]);
      return;
    }
    setLoadingBackups(true);
    try {
      const list = await listCloudBackups(user.uid);
      setBackups(list);
    } catch {
      onToast('โหลดรายการ Cloud Backup ไม่สำเร็จ');
    } finally {
      setLoadingBackups(false);
    }
  }, [user, onToast]);

  useEffect(() => {
    void refreshBackups();
  }, [refreshBackups]);

  const handleLogin = async (kind: AuthProviderKind) => {
    setAuthBusy(kind);
    setAuthError('');
    try {
      const signedIn = await signInWithStudioProvider(kind);
      const synced = await ensureAndSyncUserProfile(signedIn, {
        guidesCollapsed,
        autoCloudBackup,
        defaultF0Method,
        preferredLanguage,
      });
      onProfileUpdated(synced);
      onToast(`เชื่อมต่อบัญชีสำเร็จ: ${signedIn.displayName || signedIn.email}`);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('auth/operation-not-allowed')) {
        setAuthError(
          'ผู้ให้บริการนี้ยังไม่ได้เปิดใช้งานใน Firebase Console (Authentication → Sign-in method) กดดูคำแนะนำด้านล่างหรือเข้าสู่ระบบด้วย Gmail ได้ทันที',
        );
        setShowProviderHelp(true);
      } else if (raw.includes('auth/popup-closed-by-user')) {
        setAuthError('หน้าต่างล็อกอินถูกปิดก่อนเสร็จสิ้น');
      } else {
        setAuthError(`ล็อกอินไม่สำเร็จ: ${raw}`);
      }
    } finally {
      setAuthBusy(null);
    }
  };

  const handleSignOut = async () => {
    await signOutStudio();
    setBackups([]);
    onToast('ออกจากระบบเรียบร้อยแล้ว');
  };

  const handleSavePreferences = async () => {
    onToggleGuidesCollapsed(guidesCollapsed);
    if (user && user.emailVerified) {
      try {
        const synced = await ensureAndSyncUserProfile(user, {
          guidesCollapsed,
          autoCloudBackup,
          defaultF0Method,
          preferredLanguage,
        });
        onProfileUpdated(synced);
        onToast('บันทึกและซิงก์การตั้งค่าขึ้น Cloud Firestore เรียบร้อยแล้ว');
      } catch {
        onToast('บันทึกการตั้งค่าขึ้นคลาวด์ไม่สำเร็จ');
      }
    } else {
      onToast('บันทึกการตั้งค่าไว้ในเครื่องเรียบร้อยแล้ว');
    }
  };

  const handleCreateBackup = async () => {
    if (!user || !user.emailVerified) {
      onToast('กรุณาเข้าสู่ระบบก่อนสำรองข้อมูลขึ้น Cloud Firestore');
      return;
    }
    setSavingBackup(true);
    try {
      await ensureAndSyncUserProfile(user, { autoCloudBackup });
      const created = await createCloudBackup(user.uid, {
        label: backupLabel.trim() || `Snapshot ${new Date().toLocaleTimeString('th-TH')}`,
        notes: backupNotes.trim(),
        activeModel: activeModel || 'DeltaTH_v2_40k.pth',
        inferenceSettings: {
          pitch: 0,
          f0Method: defaultF0Method,
          indexRate: 0.75,
          protect: 0.45,
          rmsMixRate: 0.25,
          filterRadius: 1,
        },
        bridgeSettings: {
          sampleRate: bridgeConfig.sampleRate,
          blockMs: bridgeConfig.blockMs,
          crossfadeMs: bridgeConfig.crossfadeMs,
          extraMs: bridgeConfig.extraMs,
          f0Method: bridgeConfig.f0Method,
        },
        openUtauCount: 0,
        experimentsCount,
      });
      setBackups((prev) => [created, ...prev]);
      setBackupNotes('');
      onToast(`สำรองข้อมูล "${created.label}" ขึ้น Cloud Firestore แล้ว`);
    } catch {
      onToast('สร้าง Cloud Backup ไม่สำเร็จ');
    } finally {
      setSavingBackup(false);
    }
  };

  const handleDeleteBackup = async (backupId: string) => {
    if (!user) return;
    try {
      await deleteCloudBackup(user.uid, backupId);
      setBackups((prev) => prev.filter((b) => b.id !== backupId));
      onToast('ลบสแนปช็อตสำรองข้อมูลแล้ว');
    } catch {
      onToast('ลบสแนปช็อตไม่สำเร็จ');
    }
  };

  const handleExportLocalJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'DELTA RVC Studio',
      account: user?.email || 'local',
      activeModel,
      preferences: {
        guidesCollapsed,
        autoCloudBackup,
        defaultF0Method,
        preferredLanguage,
      },
      bridgeConfig,
      cloudSnapshots: backups,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `delta-rvc-backup-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onToast('ส่งออกไฟล์แบ็คอัพ JSON ลงเครื่องเรียบร้อยแล้ว');
  };

  return (
    <div className="space-y-5">
      {/* Account Connection Card */}
      <div className="rounded border border-[#333333] bg-[#222222] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#2E2E2E] pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Cloud className="h-4 w-4 text-[#CC2200]" />
            บัญชีผู้ใช้งานและการเชื่อมต่อ Cloud Backup (Gmail / GitHub / Microsoft)
          </div>
          <button
            type="button"
            onClick={() => setShowProviderHelp((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-[#B5B5B5] hover:text-white cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            วิธีเปิดใช้งาน GitHub / Microsoft ใน Firebase
          </button>
        </div>

        {showProviderHelp && (
          <div className="rounded border border-[#3D3D3D] bg-[#181818] p-3 text-xs text-[#CCCCCC] space-y-1">
            <div className="font-semibold text-white">
              หมายเหตุสำหรับ GitHub และ Microsoft OAuth:
            </div>
            <p>
              ระบบเปิดใช้งาน <strong>Gmail (Google Sign-In)</strong> พร้อมใช้ทันที ส่วน{' '}
              <strong>GitHub</strong> และ <strong>Microsoft Account</strong> จำเป็นต้องเปิดสวิตช์
              Provider และใส่ Client ID / Client Secret ใน Firebase Console → Authentication →
              Sign-in method ของโปรเจกต์ก่อน จึงจะล็อกอินได้
            </p>
          </div>
        )}

        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded border border-[#333333] bg-[#1A1A1A] p-4">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded border border-[#444444] object-cover"
                />
              ) : (
                <div className="h-11 w-11 rounded border border-[#444444] bg-[#2C1814] flex items-center justify-center font-bold text-[#FF5533]">
                  {(user.displayName || user.email || 'D').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <div className="text-sm font-semibold text-white">
                  {user.displayName || 'DELTA Creator'}
                </div>
                <div className="text-xs font-mono text-[#A8A8A8]">
                  {user.email} · {user.providerData?.[0]?.providerId || 'firebase'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#262626] px-3 py-2 text-xs font-medium text-[#F0F0F0] hover:border-[#CC2200] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              ออกจากระบบ
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                { id: 'google', label: 'เชื่อมต่อด้วย Gmail / Google' },
                { id: 'github', label: 'เชื่อมต่อด้วย GitHub' },
                { id: 'microsoft', label: 'เชื่อมต่อด้วย Microsoft Account' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={authBusy !== null}
                onClick={() => handleLogin(btn.id)}
                className="inline-flex items-center justify-center gap-2 rounded border border-[#444444] bg-[#1A1A1A] px-3 py-2.5 text-xs font-semibold text-white transition hover:border-[#CC2200] hover:bg-[#2A201E] disabled:opacity-50 cursor-pointer"
              >
                {authBusy === btn.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#CC2200]" />}
                {btn.label}
              </button>
            ))}
          </div>
        )}

        {authError && (
          <div className="rounded border border-[#CC2200] bg-[#2B1512] p-3 text-xs text-[#FFD4CC]">
            {authError}
          </div>
        )}
      </div>

      {/* Studio Preferences */}
      <div className="rounded border border-[#333333] bg-[#222222] p-4 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#2E2E2E] pb-3 text-sm font-semibold text-white">
          <Sliders className="h-4 w-4 text-[#CC2200]" />
          ตั้งค่าการทำงานและหน้าต่างคำอธิบาย (Studio Preferences)
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex items-start gap-3 rounded border border-[#333333] bg-[#1A1A1A] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={guidesCollapsed}
              onChange={(e) => onToggleGuidesCollapsed(e.target.checked)}
              className="mt-0.5 h-4 w-4"
            />
            <div>
              <div className="text-xs font-semibold text-white">
                พับเก็บกล่องคำอธิบายการใช้งานทั้งหมดให้มิดชิด
              </div>
              <div className="text-[11px] text-[#9E9E9E]">
                ซ่อนแถบคำอธิบายทุกแท็บเพื่อให้พื้นที่ทำงานโล่งสะอาด (เปิดดูได้เสมอจากปุ่มมุมขวาบน)
              </div>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded border border-[#333333] bg-[#1A1A1A] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={autoCloudBackup}
              onChange={(e) => setAutoCloudBackup(e.target.checked)}
              className="mt-0.5 h-4 w-4"
            />
            <div>
              <div className="text-xs font-semibold text-white">
                ซิงก์และแบ็คอัพข้อมูลขึ้น Cloud Firestore อัตโนมัติ
              </div>
              <div className="text-[11px] text-[#9E9E9E]">
                เก็บบันทึกสถานะเครื่องมือและการตั้งค่าหลักลงบัญชีของคุณโดยอัตโนมัติ
              </div>
            </div>
          </label>

          <div>
            <label className="mb-1 block text-xs text-[#CCCCCC]">
              อัลกอริทึม Pitch เริ่มต้น (Default F0 Method)
            </label>
            <select
              value={defaultF0Method}
              onChange={(e) =>
                setDefaultF0Method(e.target.value as UserStudioProfile['defaultF0Method'])
              }
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-xs font-mono text-white"
            >
              <option value="rmvpe">RMVPE (แนะนำสำหรับภาษาไทย)</option>
              <option value="fcpe">FCPE (ความหน่วงต่ำ)</option>
              <option value="harvest">HARVEST</option>
              <option value="crepe">CREPE</option>
              <option value="pm">PM</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#CCCCCC]">
              ภาษาอินเทอร์เฟซ (Interface Language)
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) =>
                setPreferredLanguage(e.target.value as UserStudioProfile['preferredLanguage'])
              }
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-xs text-white"
            >
              <option value="th-EN">ไทย / English (Bilingual DELTA Standard)</option>
              <option value="th">ภาษาไทยเป็นหลัก (Thai)</option>
              <option value="en">English Primary</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenLegalTab}
              className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#1A1A1A] px-3 py-2 text-xs text-[#E0E0E0] hover:border-[#CC2200] cursor-pointer"
            >
              <Scale className="h-3.5 w-3.5" />
              ดูกฎ เครดิต และกฎหมายลิขสิทธิ์สากล
            </button>
            <button
              type="button"
              onClick={onOpenWizard}
              className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#1A1A1A] px-3 py-2 text-xs text-[#E0E0E0] hover:border-[#CC2200] cursor-pointer"
            >
              เปิด Wizard ตั้งค่าเริ่มต้นอีกครั้ง
            </button>
          </div>

          <button
            type="button"
            onClick={handleSavePreferences}
            className="inline-flex items-center gap-2 rounded bg-[#CC2200] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            บันทึกการตั้งค่า
          </button>
        </div>
      </div>

      {/* Cloud Backup Snapshots + Local JSON Export */}
      <div className="rounded border border-[#333333] bg-[#222222] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#2E2E2E] pb-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              สแนปช็อตสำรองข้อมูลการทำงานทั้งหมด (Cloud Firestore &amp; Local Backup)
            </h3>
            <p className="text-xs text-[#A8A8A8]">
              สำรองค่าโมเดลที่ใช้งาน, พารามิเตอร์ Inference และค่าปรับจูน Python ↔ C++ Bridge
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportLocalJson}
            className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#1A1A1A] px-3 py-2 text-xs text-[#E0E0E0] hover:border-[#CC2200] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            ส่งออก JSON สำรองลงเครื่อง
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-end">
          <div className="md:col-span-4">
            <label className="mb-1 block text-xs text-[#CCCCCC]">ชื่อสแนปช็อต (Backup Label)</label>
            <input
              type="text"
              value={backupLabel}
              onChange={(e) => setBackupLabel(e.target.value)}
              placeholder="เช่น Thai Vocal Mastering v2"
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-xs text-white focus:border-[#CC2200] focus:outline-none"
            />
          </div>
          <div className="md:col-span-5">
            <label className="mb-1 block text-xs text-[#CCCCCC]">บันทึกเพิ่มเติม (Notes)</label>
            <input
              type="text"
              value={backupNotes}
              onChange={(e) => setBackupNotes(e.target.value)}
              placeholder="บันทึกหมายเหตุการปรับจูนเสียง..."
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-xs text-white focus:border-[#CC2200] focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="button"
              disabled={savingBackup || !user}
              onClick={handleCreateBackup}
              className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#CC2200] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-40 cursor-pointer"
            >
              {savingBackup ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Cloud className="h-3.5 w-3.5" />
              )}
              สำรองข้อมูลทันที
            </button>
          </div>
        </div>

        {!user ? (
          <div className="rounded border border-dashed border-[#3D3D3D] bg-[#1A1A1A] p-5 text-center text-xs text-[#9A9A9A]">
            เข้าสู่ระบบด้วย Gmail, GitHub หรือ Microsoft ด้านบนเพื่อดูและจัดการรายการสแนปช็อตบน Cloud Firestore
          </div>
        ) : loadingBackups ? (
          <div className="p-4 text-center text-xs text-[#9A9A9A]">กำลังโหลดรายการสำรองข้อมูล...</div>
        ) : backups.length === 0 ? (
          <div className="rounded border border-dashed border-[#3D3D3D] bg-[#1A1A1A] p-5 text-center text-xs text-[#9A9A9A]">
            ยังไม่มีสแนปช็อตบนคลาวด์ กด &quot;สำรองข้อมูลทันที&quot; เพื่อสร้างชุดแรก
          </div>
        ) : (
          <div className="divide-y divide-[#2C2C2C] rounded border border-[#333333] bg-[#1A1A1A]">
            {backups.map((b) => (
              <div
                key={b.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-white">
                    {b.label}{' '}
                    <span className="font-mono font-normal text-[#9A9A9A]">
                      · {b.createdAtLabel}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#B5B5B5] tabular-nums">
                    Model: {b.activeModel || 'None'} · Bridge: {b.bridgeSettings.sampleRate} Hz /{' '}
                    {b.bridgeSettings.blockMs} ms ({b.bridgeSettings.f0Method.toUpperCase()})
                  </div>
                  {b.notes && <div className="text-[11px] text-[#9E9E9E]">{b.notes}</div>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestoreBackup(b)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#262626] px-2.5 py-1.5 text-xs font-medium text-white hover:border-[#CC2200] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    กู้คืน
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBackup(b.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#3D3D3D] bg-[#1E1E1E] px-2.5 py-1.5 text-xs text-[#CCCCCC] hover:border-[#CC2200] hover:text-[#FF6644] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    ลบ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
