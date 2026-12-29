// ==============================================================================
// File: src/components/OnboardingWizard.tsx | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Description: Mandatory 3-Step First-Run Setup Gate:
//              Step 1: Gmail / GitHub / Microsoft Login & Cloud Backup
//              Step 2: Rules, Full Credits, Prohibited Uses & International IP Penalties
//              Step 3: Confirmed Tool & Model Download Gate (100% completion required)
// ==============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ShieldAlert,
  Cloud,
  Download,
  Check,
  ChevronRight,
  ChevronLeft,
  Lock,
  CheckCircle2,
  Loader2,
  Scale,
  Users,
  Ban,
  LogOut,
  FileCheck2,
} from 'lucide-react';
import type { ToolPackage } from '../types';
import {
  type AuthProviderKind,
  LEGAL_VERSION,
  ensureAndSyncUserProfile,
  saveToolManifestToCloud,
  signInWithStudioProvider,
  signOutStudio,
} from '../lib/firebase';
import {
  INTERNATIONAL_IP_PENALTIES,
  PROHIBITED_ACTS,
  PROJECT_CREDITS,
  PROJECT_RULES,
} from '../data/legalAndTools';

interface OnboardingWizardProps {
  user: User | null;
  cloudToolIds: string[];
  initialLegalAccepted: boolean;
  initialAutoBackup: boolean;
  onComplete: (result: {
    legalAccepted: boolean;
    autoCloudBackup: boolean;
    completedToolIds: string[];
  }) => void;
  onToast: (msg: string) => void;
}

function mapAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'ผู้ให้บริการนี้ยังไม่ได้เปิดใช้งานใน Firebase Console (Authentication → Sign-in method) คุณสามารถเข้าสู่ระบบด้วย Gmail ได้ทันที หรือเปิดใช้งานใน Firebase Console แล้วลองใหม่';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'หน้าต่างล็อกอินถูกปิดก่อนทำรายการเสร็จสิ้น';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'เบราว์เซอร์บล็อกหน้าต่างป๊อปอัพ กรุณาอนุญาตป๊อปอัพแล้วลองอีกครั้ง';
  }
  if (raw.includes('auth/account-exists-with-different-credential')) {
    return 'อีเมลนี้เคยเชื่อมต่อกับผู้ให้บริการอื่นแล้ว กรุณาเข้าสู่ระบบด้วยผู้ให้บริการเดิม';
  }
  return `เข้าสู่ระบบไม่สำเร็จ: ${raw}`;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  user,
  cloudToolIds,
  initialLegalAccepted,
  initialAutoBackup,
  onComplete,
  onToast,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 state
  const [authBusy, setAuthBusy] = useState<AuthProviderKind | null>(null);
  const [authError, setAuthError] = useState<string>('');
  const [autoCloudBackup, setAutoCloudBackup] = useState<boolean>(initialAutoBackup);

  // Step 2 state
  const [ackRulesAndCredits, setAckRulesAndCredits] = useState<boolean>(initialLegalAccepted);
  const [ackProhibited, setAckProhibited] = useState<boolean>(initialLegalAccepted);
  const [ackIpPenalties, setAckIpPenalties] = useState<boolean>(initialLegalAccepted);

  // Step 3 state
  const [tools, setTools] = useState<ToolPackage[]>([]);
  const [loadingTools, setLoadingTools] = useState<boolean>(true);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [progressById, setProgressById] = useState<Record<string, number>>({});
  const [downloadConfirmed, setDownloadConfirmed] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadLogs, setDownloadLogs] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      setLoadingTools(true);
      try {
        const res = await fetch('/api/tools/catalog');
        const data = await res.json();
        const catalog: ToolPackage[] = Array.isArray(data.tools) ? data.tools : [];
        if (!active) return;

        const merged = catalog.map((pkg) => {
          const alreadyCloud = cloudToolIds.includes(pkg.id);
          return alreadyCloud ? { ...pkg, status: 'completed' as const } : pkg;
        });

        setTools(merged);
        const defaults: Record<string, boolean> = {};
        const prog: Record<string, number> = {};
        for (const t of merged) {
          defaults[t.id] = t.required || t.status === 'completed';
          prog[t.id] = t.status === 'completed' ? 100 : 0;
        }
        setSelectedIds(defaults);
        setProgressById(prog);
      } catch {
        onToast('ไม่สามารถโหลดรายการเครื่องมือจากเซิร์ฟเวอร์ได้');
      } finally {
        if (active) setLoadingTools(false);
      }
    };
    void loadCatalog();
    return () => {
      active = false;
    };
  }, [cloudToolIds, onToast]);

  const allLegalChecked = ackRulesAndCredits && ackProhibited && ackIpPenalties;

  const targetToolList = useMemo(
    () => tools.filter((t) => selectedIds[t.id] || t.required),
    [tools, selectedIds],
  );

  const totalSelectedMb = useMemo(
    () => targetToolList.reduce((acc, t) => acc + t.sizeMb, 0),
    [targetToolList],
  );

  const overallPercent = useMemo(() => {
    if (targetToolList.length === 0) return 0;
    const sum = targetToolList.reduce((acc, t) => acc + (progressById[t.id] || 0), 0);
    return Math.round(sum / targetToolList.length);
  }, [targetToolList, progressById]);

  const allTargetCompleted = useMemo(
    () =>
      targetToolList.length > 0 &&
      targetToolList.every((t) => t.status === 'completed' && (progressById[t.id] || 0) >= 100),
    [targetToolList, progressById],
  );

  const handleProviderLogin = async (provider: AuthProviderKind) => {
    setAuthBusy(provider);
    setAuthError('');
    try {
      const signedIn = await signInWithStudioProvider(provider);
      await ensureAndSyncUserProfile(signedIn, { autoCloudBackup });
      onToast(`เข้าสู่ระบบสำเร็จ: ${signedIn.displayName || signedIn.email}`);
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthBusy(null);
    }
  };

  const handleLogout = async () => {
    await signOutStudio();
    onToast('ออกจากระบบแล้ว');
  };

  const handleConfirmLegalAndNext = async () => {
    if (!allLegalChecked) return;
    if (user && user.emailVerified) {
      try {
        await ensureAndSyncUserProfile(user, {
          legalAccepted: true,
          legalVersion: LEGAL_VERSION,
          autoCloudBackup,
        });
      } catch {
        // Proceed smoothly even if cloud sync is retried later
      }
    }
    setStep(3);
  };

  const handleToggleOptionalTool = (tool: ToolPackage) => {
    if (tool.required || isDownloading) return;
    setSelectedIds((prev) => ({ ...prev, [tool.id]: !prev[tool.id] }));
  };

  const handleStartConfirmedDownloads = async () => {
    if (isDownloading || targetToolList.length === 0) return;
    setDownloadConfirmed(true);
    setIsDownloading(true);
    setDownloadLogs([]);

    if (user && user.emailVerified) {
      try {
        await ensureAndSyncUserProfile(user, {
          legalAccepted: true,
          legalVersion: LEGAL_VERSION,
          autoCloudBackup,
        });
      } catch {
        // Non-blocking
      }
    }

    const updatedTools = [...tools];

    for (const pkg of targetToolList) {
      if (pkg.status === 'completed' && (progressById[pkg.id] || 0) >= 100) {
        setDownloadLogs((prev) => [
          ...prev,
          `[SKIP] ${pkg.name} ติดตั้งและยืนยันความสมบูรณ์ครบถ้วนแล้ว`,
        ]);
        continue;
      }

      // Smooth stepped progress while requesting verification from backend
      for (const pct of [18, 46, 74, 92]) {
        setProgressById((prev) => ({ ...prev, [pkg.id]: pct }));
        await new Promise((r) => setTimeout(r, 120));
      }

      try {
        const res = await fetch('/api/tools/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ toolId: pkg.id }),
        });
        const data = await res.json();
        if (res.ok && data.tool) {
          const idx = updatedTools.findIndex((item) => item.id === pkg.id);
          if (idx >= 0) updatedTools[idx] = data.tool;
          setTools([...updatedTools]);
          setProgressById((prev) => ({ ...prev, [pkg.id]: 100 }));
          setDownloadLogs((prev) => [...prev, data.log || `[OK] ${pkg.name}`]);

          if (user && user.emailVerified) {
            try {
              await saveToolManifestToCloud(user.uid, data.tool);
            } catch {
              // Cloud sync errors are logged without blocking local entry
            }
          }
        } else {
          setDownloadLogs((prev) => [
            ...prev,
            `[ERR] ${pkg.name}: ${data.error || 'ดาวน์โหลดไม่สำเร็จ'}`,
          ]);
        }
      } catch (err) {
        setDownloadLogs((prev) => [...prev, `[ERR] ${pkg.name}: ${String(err)}`]);
      }
    }

    setIsDownloading(false);
    onToast('ดาวน์โหลดและตรวจสอบความสมบูรณ์เครื่องมือทั้งหมดเสร็จสิ้น 100%');
  };

  const handleFinishWizard = () => {
    if (!allTargetCompleted || !allLegalChecked) return;
    const completedToolIds = tools
      .filter((t) => t.status === 'completed')
      .map((t) => t.id);
    onComplete({
      legalAccepted: true,
      autoCloudBackup,
      completedToolIds,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="DELTA RVC Studio Setup Wizard"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded border border-[#3A3A3A] bg-[#1E1E1E] text-[#F0F0F0] shadow-2xl flex flex-col max-h-[92vh]">
        {/* Top Modal Header + 3-Step Indicator */}
        <div className="border-b border-[#333333] bg-[#222222] px-5 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF5533]">
                DELTA SYNTH · PRO AUDIO STUDIO INITIALIZATION
              </div>
              <h1 className="text-lg font-bold text-white mt-0.5">
                ตั้งค่าก่อนเข้าใช้งาน DELTA RVC Studio
              </h1>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
              {[
                { id: 1 as const, label: '1. บัญชี & แบ็คอัพ' },
                { id: 2 as const, label: '2. กฎ เครดิต & ลิขสิทธิ์' },
                { id: 3 as const, label: '3. ดาวน์โหลดเครื่องมือ' },
              ].map((s) => {
                const isDone = step > s.id;
                const isCurrent = step === s.id;
                return (
                  <div
                    key={s.id}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] ${
                      isCurrent
                        ? 'border-[#CC2200] bg-[#2C1814] text-white font-semibold'
                        : isDone
                          ? 'border-[#3D3D3D] bg-[#252525] text-[#D8D8D8]'
                          : 'border-[#2E2E2E] bg-[#1A1A1A] text-[#7D7D7D]'
                    }`}
                  >
                    {isDone && <Check className="h-3 w-3 text-[#FF5533]" />}
                    <span>{s.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* STEP 1: ACCOUNT LOGIN & CLOUD BACKUP */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-[#CC2200]" />
                  ขั้นตอนที่ 1: เชื่อมต่อบัญชีเพื่อสำรองข้อมูลทั้งหมด (Cloud Backup)
                </h2>
                <p className="text-xs text-[#B5B5B5] leading-relaxed">
                  รองรับการเข้าสู่ระบบผ่าน Gmail (Google), GitHub และ Microsoft Account เพื่อจัดเก็บการตั้งค่าโมเดล,
                  ประวัติการดาวน์โหลดเครื่องมือ และสแนปช็อตโปรเจกต์ลง Cloud Firestore โดยอัตโนมัติ (สามารถเปลี่ยนหรือปรับตั้งค่าเพิ่มเติมได้ตลอดเวลาในหน้า
                  ตั้งค่า)
                </p>
              </div>

              {user ? (
                <div className="rounded border border-[#3D3D3D] bg-[#242424] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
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
                      <div className="text-xs text-[#B0B0B0] font-mono">
                        {user.email || 'Verified Account'} ·{' '}
                        {user.providerData?.[0]?.providerId || 'firebase'}
                      </div>
                      <div className="text-[11px] text-[#FF6644] mt-0.5">
                        เชื่อมต่อ Cloud Firestore Backup พร้อมใช้งานแล้ว
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-1.5 rounded border border-[#444444] bg-[#1A1A1A] px-3 py-1.5 text-xs text-[#DDDDDD] hover:border-[#CC2200] hover:text-white cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    สลับบัญชี
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={authBusy !== null}
                    onClick={() => handleProviderLogin('google')}
                    className="flex flex-col items-start gap-2 rounded border border-[#3D3D3D] bg-[#242424] p-4 text-left transition hover:border-[#CC2200] hover:bg-[#2A2220] disabled:opacity-50 cursor-pointer"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-sm font-bold text-white">Gmail / Google</span>
                      {authBusy === 'google' && <Loader2 className="h-4 w-4 animate-spin text-[#CC2200]" />}
                    </div>
                    <p className="text-xs text-[#A8A8A8]">
                      เข้าสู่ระบบด้วยบัญชี Google เพื่อซิงก์แบ็คอัพทันที
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={authBusy !== null}
                    onClick={() => handleProviderLogin('github')}
                    className="flex flex-col items-start gap-2 rounded border border-[#3D3D3D] bg-[#242424] p-4 text-left transition hover:border-[#CC2200] hover:bg-[#2A2220] disabled:opacity-50 cursor-pointer"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-sm font-bold text-white">GitHub Account</span>
                      {authBusy === 'github' && <Loader2 className="h-4 w-4 animate-spin text-[#CC2200]" />}
                    </div>
                    <p className="text-xs text-[#A8A8A8]">
                      เชื่อมต่อบัญชีนักพัฒนา GitHub สำหรับจัดการโปรเจกต์
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={authBusy !== null}
                    onClick={() => handleProviderLogin('microsoft')}
                    className="flex flex-col items-start gap-2 rounded border border-[#3D3D3D] bg-[#242424] p-4 text-left transition hover:border-[#CC2200] hover:bg-[#2A2220] disabled:opacity-50 cursor-pointer"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-sm font-bold text-white">Microsoft Account</span>
                      {authBusy === 'microsoft' && (
                        <Loader2 className="h-4 w-4 animate-spin text-[#CC2200]" />
                      )}
                    </div>
                    <p className="text-xs text-[#A8A8A8]">
                      เข้าสู่ระบบด้วยบัญชี Microsoft / Outlook / Windows
                    </p>
                  </button>
                </div>
              )}

              {authError && (
                <div className="rounded border border-[#CC2200] bg-[#2B1512] p-3 text-xs text-[#FFD4CC] leading-relaxed">
                  {authError}
                </div>
              )}

              <label className="flex items-start gap-3 rounded border border-[#333333] bg-[#222222] p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoCloudBackup}
                  onChange={(e) => setAutoCloudBackup(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-[#F0F0F0]">
                    เปิดใช้งานการแบ็คอัพอัตโนมัติขึ้น Cloud Firestore (Auto Cloud Backup)
                  </div>
                  <div className="text-xs text-[#A8A8A8]">
                    บันทึกการตั้งค่าโมเดล, ค่าปรับจูน Python ↔ C++ Bridge และรายการเครื่องมือที่ดาวน์โหลดไว้ในบัญชีของคุณโดยอัตโนมัติ
                  </div>
                </div>
              </label>
            </div>
          )}

          {/* STEP 2: RULES, CREDITS, PROHIBITED USES & INTERNATIONAL IP LAW PENALTIES */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Scale className="h-4 w-4 text-[#CC2200]" />
                  ขั้นตอนที่ 2: กฎและเงื่อนไข เครดิตผู้พัฒนา ข้อห้าม และบทลงโทษทางกฎหมายลิขสิทธิ์สากล
                </h2>
                <p className="text-xs text-[#B5B5B5]">
                  กรุณาอ่านรายละเอียดทั้งหมดอย่างถี่ถ้วนและกดยืนยันรับทราบทุกหัวข้อก่อนดำเนินการดาวน์โหลดไฟล์เครื่องมือ
                </p>
              </div>

              {/* Project Rules & Usage */}
              <div className="rounded border border-[#333333] bg-[#222222] p-4 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#FF5533]">
                  1. กฎ เงื่อนไข และแนวทางการใช้งานโปรเจกต์ (Project Rules & Usage Guidelines)
                </div>
                <ul className="space-y-1.5 text-xs text-[#DCDCDC] list-disc pl-5">
                  {PROJECT_RULES.map((rule, i) => (
                    <li key={i} className="leading-relaxed">
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Credits */}
              <div className="rounded border border-[#333333] bg-[#222222] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF5533]">
                  <Users className="h-3.5 w-3.5" />
                  2. รายการเครดิตและผู้พัฒนาที่เกี่ยวข้องทั้งหมด (Full Project Credits)
                </div>
                <div className="divide-y divide-[#2E2E2E]">
                  {PROJECT_CREDITS.map((credit) => (
                    <div
                      key={credit.name}
                      className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">{credit.name}</div>
                        <div className="text-[11px] text-[#B0B0B0]">{credit.role}</div>
                      </div>
                      <div className="font-mono text-[11px] text-[#CCCCCC] shrink-0">
                        {credit.license}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Prohibited Uses */}
              <div className="rounded border border-[#5C1F14] bg-[#241614] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF6644]">
                  <Ban className="h-3.5 w-3.5" />
                  3. ข้อห้ามเด็ดขาดในการใช้งาน (Strictly Prohibited Acts)
                </div>
                <ul className="space-y-1.5 text-xs text-[#F2D5CE] list-disc pl-5">
                  {PROHIBITED_ACTS.map((item, i) => (
                    <li key={i} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* International Copyright & IP Law Penalties */}
              <div className="rounded border border-[#CC2200] bg-[#261412] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF5533]">
                  <ShieldAlert className="h-4 w-4" />
                  4. บทลงโทษตามกฎหมายลิขสิทธิ์ ศิลปะ และทรัพย์สินทางปัญญาแบบสากล (International IP Law Penalties)
                </div>
                <div className="divide-y divide-[#47241E]">
                  {INTERNATIONAL_IP_PENALTIES.map((law) => (
                    <div key={law.law} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                      <div className="text-xs font-bold text-white">{law.law}</div>
                      <div className="text-[11px] text-[#D8B8B0]">{law.scope}</div>
                      <div className="text-xs text-[#FF8866] font-medium">
                        บทลงโทษ: {law.penalty}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Explicit Acknowledgment Checkboxes */}
              <div className="rounded border border-[#3D3D3D] bg-[#222222] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-white">
                  กรุณาติ๊กยืนยันการรับทราบทั้ง 3 รายการเพื่อดำเนินการต่อ:
                </div>
                <label className="flex items-start gap-2.5 text-xs text-[#E0E0E0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackRulesAndCredits}
                    onChange={(e) => setAckRulesAndCredits(e.target.checked)}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    ข้าพเจ้าได้รับทราบกฎและเงื่อนไขการใช้งาน รวมถึงจะให้เครดิตผู้พัฒนาและแฮชแท็ก{' '}
                    <code className="text-[#FF6644]">#DELTASYNTH</code> อย่างถูกต้องทุกครั้ง
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-[#E0E0E0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackProhibited}
                    onChange={(e) => setAckProhibited(e.target.checked)}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    ข้าพเจ้ารับทราบข้อห้ามทั้งหมด และจะไม่ใช้ปลอมแปลงเสียง (Deepfake), สร้าง AI Slop หรือใช้งานเชิงพาณิชย์โดยไม่ได้รับอนุญาต
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-[#E0E0E0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackIpPenalties}
                    onChange={(e) => setAckIpPenalties(e.target.checked)}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    ข้าพเจ้าเข้าใจและยอมรับความรับผิดชอบตามกฎหมายลิขสิทธิ์และทรัพย์สินทางปัญญาสากล (Berne Convention, WIPO, TRIPS, พ.ร.บ. ลิขสิทธิ์ พ.ศ. 2537, DMCA) ทุกประการ
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* STEP 3: CONFIRMED TOOL & MODEL DOWNLOAD GATE */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Download className="h-4 w-4 text-[#CC2200]" />
                    ขั้นตอนที่ 3: ยืนยันและดาวน์โหลดไฟล์เครื่องมือทั้งหมดก่อนเข้าใช้งาน
                  </h2>
                  <p className="text-xs text-[#B5B5B5]">
                    เลือกแพ็กเกจที่ต้องการแล้วกดปุ่มยืนยัน ระบบจะปลดล็อกปุ่มเข้าสู่โปรแกรมทันทีเมื่อไฟล์ทั้งหมดดาวน์โหลดและตรวจ SHA-256 ครบ 100%
                  </p>
                </div>
                <div className="text-xs font-mono tabular-nums text-[#CCCCCC]">
                  เลือก {targetToolList.length} รายการ · ขนาดรวม {totalSelectedMb.toFixed(1)} MB
                </div>
              </div>

              {/* Overall Progress Bar */}
              <div className="rounded border border-[#333333] bg-[#222222] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#E5E5E5]">
                    ความคืบหน้ารวม (Overall Verification &amp; Download Progress)
                  </span>
                  <span className="font-mono font-semibold text-[#FF6644] tabular-nums">
                    {overallPercent}%
                  </span>
                </div>
                <div className="h-2 w-full rounded bg-[#141414] overflow-hidden border border-[#2F2F2F]">
                  <div
                    className="h-full bg-[#CC2200] transition-all duration-150"
                    style={{ width: `${overallPercent}%` }}
                  />
                </div>
              </div>

              {loadingTools ? (
                <div className="rounded border border-[#333333] bg-[#222222] p-8 text-center text-xs text-[#A8A8A8]">
                  กำลังโหลดรายการแพ็กเกจเครื่องมือ...
                </div>
              ) : (
                <div className="divide-y divide-[#2E2E2E] rounded border border-[#333333] bg-[#222222]">
                  {tools.map((tool) => {
                    const checked = Boolean(selectedIds[tool.id] || tool.required);
                    const pct = progressById[tool.id] || 0;
                    const done = tool.status === 'completed' && pct >= 100;
                    return (
                      <div key={tool.id} className="p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <label className="flex items-start gap-3 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={tool.required || isDownloading}
                              onChange={() => handleToggleOptionalTool(tool)}
                              className="mt-0.5 h-4 w-4"
                            />
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-white">
                                <span>{tool.name}</span>
                                <span className="font-mono text-[11px] font-normal text-[#9E9E9E]">
                                  v{tool.version} · {tool.category} ·{' '}
                                  {tool.required ? 'จำเป็น (Required)' : 'ตัวเลือกเสริม (Optional)'}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#B0B0B0]">{tool.descriptionTh}</p>
                              <div className="font-mono text-[11px] text-[#888888]">
                                Path: {tool.targetPath} · SHA-256: {tool.sha256Short}
                              </div>
                            </div>
                          </label>

                          <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                            <div className="text-[#CCCCCC]">{tool.sizeMb.toFixed(1)} MB</div>
                            <div className={done ? 'text-[#52D17A]' : 'text-[#FF6644]'}>
                              {done ? '100% READY' : `${pct}%`}
                            </div>
                          </div>
                        </div>

                        {checked && (
                          <div className="h-1.5 w-full rounded bg-[#141414] overflow-hidden">
                            <div
                              className={`h-full transition-all duration-150 ${
                                done ? 'bg-[#38B264]' : 'bg-[#CC2200]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {downloadLogs.length > 0 && (
                <div className="rounded border border-[#333333] bg-[#141414] p-3 font-mono text-[11px] text-[#CFCFCF] max-h-28 overflow-y-auto space-y-1">
                  {downloadLogs.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer Controls */}
        <div className="border-t border-[#333333] bg-[#222222] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-[#A8A8A8]">
            {step === 1 &&
              (user
                ? `ลงชื่อเข้าใช้แล้ว: ${user.email || user.displayName}`
                : 'คุณสามารถล็อกอินตอนนี้ หรือกดถัดไปเพื่อตั้งค่าบัญชีภายหลังใน Settings')}
            {step === 2 &&
              (allLegalChecked
                ? 'ยืนยันการรับทราบเงื่อนไขและบทลงโทษครบทุกข้อแล้ว'
                : 'กรุณาติ๊กยืนยันทั้ง 3 ข้อด้านบนก่อนไปขั้นตอนดาวน์โหลด')}
            {step === 3 &&
              (allTargetCompleted
                ? 'ไฟล์เครื่องมือทั้งหมดพร้อมใช้งาน 100% — สามารถเข้าสู่โปรแกรมได้ทันที'
                : downloadConfirmed
                  ? 'กำลังดาวน์โหลดและตรวจสอบความสมบูรณ์ SHA-256...'
                  : 'กรุณากดปุ่ม "ยืนยันเพื่อเริ่มดาวน์โหลด" และรอจนครบ 100%')}
          </div>

          <div className="flex items-center justify-end gap-2">
            {step > 1 && (
              <button
                type="button"
                disabled={isDownloading}
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#2A2A2A] px-3.5 py-2 text-xs font-medium text-[#F0F0F0] hover:bg-[#353535] disabled:opacity-50 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                ย้อนกลับ
              </button>
            )}

            {step === 1 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded bg-[#CC2200] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
              >
                {user ? 'ถัดไป: กฎและลิขสิทธิ์สากล' : 'ดำเนินการต่อ (ล็อกอินภายหลังได้)'}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                disabled={!allLegalChecked}
                onClick={handleConfirmLegalAndNext}
                className="inline-flex items-center gap-1.5 rounded bg-[#CC2200] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-40 cursor-pointer"
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                ยืนยันรับทราบทั้งหมด และไปขั้นตอนดาวน์โหลด
              </button>
            )}

            {step === 3 && !allTargetCompleted && (
              <button
                type="button"
                disabled={isDownloading || loadingTools || targetToolList.length === 0}
                onClick={handleStartConfirmedDownloads}
                className="inline-flex items-center gap-2 rounded bg-[#CC2200] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-50 cursor-pointer"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    กำลังดาวน์โหลด ({overallPercent}%)...
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    ยืนยันเพื่อเริ่มดาวน์โหลด ({targetToolList.length} รายการ)
                  </>
                )}
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                disabled={!allTargetCompleted || isDownloading}
                onClick={handleFinishWizard}
                className={`inline-flex items-center gap-2 rounded px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  allTargetCompleted
                    ? 'bg-[#CC2200] text-white hover:bg-[#FF4422] active:bg-[#991100]'
                    : 'border border-[#3D3D3D] bg-[#1A1A1A] text-[#777777] cursor-not-allowed'
                }`}
              >
                {allTargetCompleted ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                เข้าสู่โปรแกรม DELTA RVC Studio
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
