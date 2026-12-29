// ==============================================================================
// File: src/App.tsx | Version: 2.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Original by Patiphat Wongyai (Delta) & RVC Project
// Description: DELTA RVC Studio Pro Audio Console Shell with 3-Step Onboarding
//              Wizard, Firebase Auth/Firestore Sync, Collapsible Guides,
//              Python <-> C++ Bridge Monitor, and DELTA SYNTH Red-Black Theme.
// ==============================================================================

import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Mic,
  Sliders,
  Cpu,
  Package,
  Share2,
  Music,
  Cable,
  Download,
  Settings,
  HelpCircle,
  BookOpen,
  EyeOff,
  Menu,
  X,
  Cloud,
  User as UserIcon,
  ShieldAlert,
  Users,
  Ban,
  Scale,
} from 'lucide-react';
import type {
  BridgeConfig,
  StudioBackupSnapshot,
  StudioTabId,
  SystemInfo,
  UserStudioProfile,
} from './types';
import {
  auth,
  ensureAndSyncUserProfile,
  fetchCloudToolIds,
} from './lib/firebase';
import { FAQ_ITEMS, THAI_RVC_KPIS } from './data/faq';
import {
  INTERNATIONAL_IP_PENALTIES,
  PROHIBITED_ACTS,
  PROJECT_CREDITS,
  PROJECT_RULES,
  TAB_GUIDES,
} from './data/legalAndTools';
import { InferenceTab } from './components/InferenceTab';
import { Uvr5Tab } from './components/Uvr5Tab';
import { TrainingTab } from './components/TrainingTab';
import { CkptTab, OnnxTab } from './components/CkptOnnxTabs';
import { OpenUtauTab } from './components/OpenUtauTab';
import { BridgeMonitorTab } from './components/BridgeMonitorTab';
import { ToolDownloadsTab } from './components/ToolDownloadsTab';
import { SettingsTab } from './components/SettingsTab';
import { CollapsibleGuide } from './components/CollapsibleGuide';
import { OnboardingWizard } from './components/OnboardingWizard';

interface NavItem {
  id: StudioTabId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'engine' | 'system';
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'inference',
    label: 'การอนุมานโมเดล',
    subtitle: 'Voice Inference & Smart Batch Resume',
    icon: Mic,
    group: 'engine',
  },
  {
    id: 'uvr5',
    label: 'แยกเสียง (UVR5)',
    subtitle: 'PyMSS BS-RoFormer & Vocal Separation',
    icon: Sliders,
    group: 'engine',
  },
  {
    id: 'training',
    label: 'ฝึกสอนโมเดล',
    subtitle: 'Zero-Defect RVC Training Pipeline',
    icon: Cpu,
    group: 'engine',
  },
  {
    id: 'ckpt',
    label: 'จัดการจุดตรวจสอบ',
    subtitle: 'CKPT Fusion, Info & Small Extract',
    icon: Package,
    group: 'engine',
  },
  {
    id: 'onnx',
    label: 'ส่งออก ONNX',
    subtitle: 'Cross-Platform Model Export',
    icon: Share2,
    group: 'engine',
  },
  {
    id: 'openutau',
    label: 'OpenUtau Studio',
    subtitle: 'Voicebank Package & oto.ini Generator',
    icon: Music,
    group: 'engine',
  },
  {
    id: 'bridge',
    label: 'Python ↔ C++ Bridge',
    subtitle: 'Realtime VST IPC & File Architecture',
    icon: Cable,
    group: 'system',
  },
  {
    id: 'downloads',
    label: 'ศูนย์ดาวน์โหลดเครื่องมือ',
    subtitle: 'Tool Weights & SHA-256 Verification',
    icon: Download,
    group: 'system',
  },
  {
    id: 'settings',
    label: 'ตั้งค่า & Cloud Backup',
    subtitle: 'Gmail, GitHub, Microsoft & Firestore',
    icon: Settings,
    group: 'system',
  },
  {
    id: 'faq',
    label: 'กฎ ลิขสิทธิ์ & FAQ',
    subtitle: 'Credits, IP Penalties, KPIs & Answers',
    icon: HelpCircle,
    group: 'system',
  },
];

const LS_WIZARD_DONE = 'delta_rvc_wizard_completed_v2';
const LS_GUIDES_COLLAPSED = 'delta_rvc_guides_collapsed_v2';
const LS_TOOLS_COMPLETED = 'delta_rvc_tools_completed_v2';

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTabId>('inference');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);
  const [activeModel, setActiveModel] = useState('DeltaTH_v2_40k.pth');
  const [bridgeConfig, setBridgeConfig] = useState<BridgeConfig>({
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

  // Auth & Cloud State
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserStudioProfile | null>(null);
  const [cloudToolIds, setCloudToolIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LS_TOOLS_COMPLETED);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Collapsible Guides State (persisted locally & synced to Firestore)
  const [guidesCollapsed, setGuidesCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_GUIDES_COLLAPSED) === 'true';
    } catch {
      return false;
    }
  });

  // First-Run 3-Step Onboarding Wizard Gate
  const [showWizard, setShowWizard] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_WIZARD_DONE) !== 'true';
    } catch {
      return true;
    }
  });

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Listen to Firebase Auth state & sync Firestore profile + tool manifest
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        return;
      }
      if (!nextUser.emailVerified) return;
      try {
        const synced = await ensureAndSyncUserProfile(nextUser);
        setProfile(synced);
        setGuidesCollapsed(synced.guidesCollapsed);
        localStorage.setItem(LS_GUIDES_COLLAPSED, String(synced.guidesCollapsed));

        const ids = await fetchCloudToolIds(nextUser.uid);
        if (ids.length > 0) {
          setCloudToolIds((prev) => {
            const merged = Array.from(new Set([...prev, ...ids]));
            localStorage.setItem(LS_TOOLS_COMPLETED, JSON.stringify(merged));
            return merged;
          });
        }
      } catch {
        // Non-blocking on initial boot
      }
    });
    return () => unsub();
  }, []);

  const loadSystemInfo = useCallback(async () => {
    try {
      const [infoRes, bridgeRes] = await Promise.all([
        fetch('/api/system/info'),
        fetch('/api/bridge/status'),
      ]);
      const data: SystemInfo = await infoRes.json();
      setSysInfo(data);
      setActiveModel(data.activeModel || data.models[0]?.name || '');
      if (bridgeRes.ok) {
        const bData = await bridgeRes.json();
        if (bData.config) setBridgeConfig(bData.config);
      }
    } catch {
      showToast('ไม่สามารถเชื่อมต่อ API เซิร์ฟเวอร์ได้');
    }
  }, [showToast]);

  useEffect(() => {
    void loadSystemInfo();
  }, [loadSystemInfo]);

  const handleToggleGuides = async (nextVal?: boolean) => {
    const resolved = typeof nextVal === 'boolean' ? nextVal : !guidesCollapsed;
    setGuidesCollapsed(resolved);
    try {
      localStorage.setItem(LS_GUIDES_COLLAPSED, String(resolved));
    } catch {
      // ignore storage errors
    }
    if (user && user.emailVerified) {
      try {
        const synced = await ensureAndSyncUserProfile(user, { guidesCollapsed: resolved });
        setProfile(synced);
      } catch {
        // ignore background sync error
      }
    }
  };

  const handleSelectModel = async (sid: string) => {
    setActiveModel(sid);
    try {
      const res = await fetch('/api/inference/select-model', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sid }),
      });
      const data = await res.json();
      showToast(sid ? `เลือกโมเดล: ${sid}` : 'ยกเลิกการโหลดโมเดลแล้ว');
      if (data.activeModel !== undefined) setActiveModel(data.activeModel);
    } catch {
      showToast('เลือกโมเดลไม่สำเร็จ');
    }
  };

  const handleRefresh = async () => {
    try {
      const res = await fetch('/api/inference/refresh', { method: 'POST' });
      const data = await res.json();
      setSysInfo((prev) => (prev ? { ...prev, models: data.models, indices: data.indices } : prev));
      showToast('รีเฟรชรายการโมเดลและไฟล์ดัชนีแล้ว');
    } catch {
      showToast('รีเฟรชข้อมูลไม่สำเร็จ');
    }
  };

  const handleClearVram = async () => {
    try {
      const res = await fetch('/api/inference/clear-vram', { method: 'POST' });
      const data = await res.json();
      setActiveModel(data.activeModel || '');
      showToast('คืนค่าพื้นที่ VRAM เรียบร้อยแล้ว');
    } catch {
      showToast('คืนค่า VRAM ไม่สำเร็จ');
    }
  };

  const handleRestoreBackup = async (snapshot: StudioBackupSnapshot) => {
    try {
      if (snapshot.activeModel) {
        await handleSelectModel(snapshot.activeModel);
      }
      if (snapshot.bridgeSettings) {
        const nextBridge: BridgeConfig = {
          ...bridgeConfig,
          ...snapshot.bridgeSettings,
        };
        const res = await fetch('/api/bridge/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextBridge),
        });
        if (res.ok) {
          setBridgeConfig(nextBridge);
        }
      }
      showToast(`กู้คืนสแนปช็อต "${snapshot.label}" สำเร็จแล้ว`);
    } catch {
      showToast('กู้คืนสแนปช็อตไม่สำเร็จ');
    }
  };

  const handleWizardComplete = (result: {
    legalAccepted: boolean;
    autoCloudBackup: boolean;
    completedToolIds: string[];
  }) => {
    const mergedTools = Array.from(new Set([...cloudToolIds, ...result.completedToolIds]));
    setCloudToolIds(mergedTools);
    try {
      localStorage.setItem(LS_WIZARD_DONE, 'true');
      localStorage.setItem(LS_TOOLS_COMPLETED, JSON.stringify(mergedTools));
    } catch {
      // ignore
    }
    setShowWizard(false);
    showToast('พร้อมใช้งาน DELTA RVC Studio เต็มรูปแบบแล้ว');
  };

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const hasGuideForTab = Boolean(TAB_GUIDES[activeTab]);

  const selectTab = (id: StudioTabId) => {
    setActiveTab(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#1A1A1A] text-[#F0F0F0] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
        />
      )}

      {/* Fixed 256px Pro Audio Studio Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 border-r border-[#333333] bg-[#161616] flex flex-col transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 border-b border-[#333333] px-4 flex items-center justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#CC2200]" />
              <span className="text-sm font-bold tracking-tight text-white truncate">
                DELTA RVC Studio
              </span>
            </div>
            <div className="text-[10px] font-mono text-[#8C8C8C] truncate">
              DELTA SYNTH · v{sysInfo?.version || '5.0-pro'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden rounded p-1 text-[#A8A8A8] hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div>
            <div className="px-2.5 mb-2 text-[10px] font-mono uppercase tracking-wider text-[#7A7A7A]">
              Studio Engine
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === 'engine').map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center gap-2.5 rounded px-2.5 py-2 text-left text-xs font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-[#261714] text-white border border-[#CC2200]/70'
                        : 'text-[#B5B5B5] border border-transparent hover:bg-[#222222] hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#FF4422]' : 'text-[#8C8C8C]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="px-2.5 mb-2 text-[10px] font-mono uppercase tracking-wider text-[#7A7A7A]">
              Bridge &amp; System
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === 'system').map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center gap-2.5 rounded px-2.5 py-2 text-left text-xs font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-[#261714] text-white border border-[#CC2200]/70'
                        : 'text-[#B5B5B5] border border-transparent hover:bg-[#222222] hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#FF4422]' : 'text-[#8C8C8C]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Sidebar Footer: Active Model & Credit */}
        <div className="border-t border-[#2E2E2E] p-3.5 space-y-1.5 text-[11px]">
          <div className="text-[#888888] font-mono uppercase text-[10px]">Active Voice Model</div>
          <div className="font-mono text-xs text-[#E5E5E5] truncate">
            {activeModel || 'No Model Loaded'}
          </div>
          <div className="text-[10px] text-[#777777] pt-1">
            Made &amp; Checked By DELTA SYNTH
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Bar (56px) */}
        <header className="sticky top-0 z-20 h-14 border-b border-[#333333] bg-[#1D1D1D] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded border border-[#3A3A3A] bg-[#242424] p-1.5 text-[#E0E0E0] hover:border-[#CC2200] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-white truncate">{activeNav.label}</h1>
              <p className="text-[11px] text-[#9A9A9A] truncate hidden sm:block">
                {activeNav.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasGuideForTab && (
              <button
                type="button"
                onClick={() => void handleToggleGuides()}
                className="inline-flex items-center gap-1.5 rounded border border-[#3D3D3D] bg-[#242424] px-2.5 py-1.5 text-xs font-medium text-[#DCDCDC] transition hover:border-[#CC2200] hover:text-white cursor-pointer"
                title={
                  guidesCollapsed
                    ? 'แสดงคำอธิบายการใช้งานของหน้านี้'
                    : 'พับเก็บคำอธิบายการใช้งานให้มิดชิด'
                }
              >
                {guidesCollapsed ? (
                  <>
                    <BookOpen className="h-3.5 w-3.5 text-[#FF5533]" />
                    <span className="hidden sm:inline">แสดงคำอธิบาย</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-[#A8A8A8]" />
                    <span className="hidden sm:inline">พับเก็บคำอธิบาย</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => selectTab('settings')}
              className="inline-flex items-center gap-2 rounded border border-[#3D3D3D] bg-[#242424] px-2.5 py-1.5 text-xs font-medium text-[#F0F0F0] transition hover:border-[#CC2200] cursor-pointer"
            >
              {user ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-[#52D17A]" />
                  <span className="max-w-[130px] truncate hidden sm:inline">
                    {user.displayName || user.email}
                  </span>
                </>
              ) : (
                <>
                  <UserIcon className="h-3.5 w-3.5 text-[#FF5533]" />
                  <span className="hidden sm:inline">ล็อกอิน / แบ็คอัพ</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Active Studio Workspace */}
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-5 lg:px-6">
          <CollapsibleGuide
            tabId={activeTab}
            isCollapsed={guidesCollapsed}
            onToggle={() => void handleToggleGuides()}
          />

          {activeTab === 'inference' && (
            <InferenceTab
              models={sysInfo?.models || []}
              indices={sysInfo?.indices || []}
              activeModel={activeModel}
              onSelectModel={handleSelectModel}
              onRefresh={handleRefresh}
              onClearVram={handleClearVram}
              onToast={showToast}
            />
          )}

          {activeTab === 'uvr5' && (
            <Uvr5Tab uvr5Models={sysInfo?.uvr5Models || ['HP2_all_vocals']} onToast={showToast} />
          )}

          {activeTab === 'training' && (
            <TrainingTab
              experiments={sysInfo?.experiments || ['DeltaTH', 'NameAI']}
              hardwareInfo={sysInfo?.hardwareInfo || 'Node.js Web Runtime'}
              defaultBatchSize={sysInfo?.defaultBatchSize || 4}
              cpuThreads={sysInfo?.cpuThreads || 4}
              onExperimentsChanged={loadSystemInfo}
              onToast={showToast}
            />
          )}

          {activeTab === 'ckpt' && <CkptTab onModelsChanged={loadSystemInfo} onToast={showToast} />}

          {activeTab === 'onnx' && <OnnxTab onToast={showToast} />}

          {activeTab === 'openutau' && <OpenUtauTab onToast={showToast} />}

          {activeTab === 'bridge' && (
            <BridgeMonitorTab
              onBridgeConfigSynced={setBridgeConfig}
              onToast={showToast}
            />
          )}

          {activeTab === 'downloads' && (
            <ToolDownloadsTab
              user={user}
              cloudToolIds={cloudToolIds}
              onToolsUpdated={(ids) => {
                setCloudToolIds(ids);
                try {
                  localStorage.setItem(LS_TOOLS_COMPLETED, JSON.stringify(ids));
                } catch {
                  // ignore
                }
              }}
              onToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              user={user}
              profile={profile}
              activeModel={activeModel}
              bridgeConfig={bridgeConfig}
              experimentsCount={sysInfo?.experiments.length || 0}
              guidesCollapsed={guidesCollapsed}
              onToggleGuidesCollapsed={(next) => void handleToggleGuides(next)}
              onProfileUpdated={setProfile}
              onRestoreBackup={handleRestoreBackup}
              onOpenWizard={() => setShowWizard(true)}
              onOpenLegalTab={() => selectTab('faq')}
              onToast={showToast}
            />
          )}

          {activeTab === 'faq' && (
            <div className="space-y-5">
              {/* Legal, Credits, Prohibited Uses & International IP Penalties */}
              <div className="rounded border border-[#333333] bg-[#222222] p-5 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-white border-b border-[#2E2E2E] pb-3">
                  <Scale className="h-4 w-4 text-[#CC2200]" />
                  กฎและเงื่อนไขการใช้งาน เครดิตผู้พัฒนา ข้อห้าม และบทลงโทษทางกฎหมายลิขสิทธิ์สากล
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#FF5533]">
                      กฎและเงื่อนไขโปรเจกต์
                    </h3>
                    <ul className="space-y-1.5 text-xs text-[#D8D8D8] list-disc pl-5">
                      {PROJECT_RULES.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#FF5533] flex items-center gap-1.5">
                      <Ban className="h-3.5 w-3.5" />
                      ข้อห้ามเด็ดขาด (Prohibited Acts)
                    </h3>
                    <ul className="space-y-1.5 text-xs text-[#F2D5CE] list-disc pl-5">
                      {PROHIBITED_ACTS.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="border-t border-[#2E2E2E] pt-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#FF5533] flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    บทลงโทษตามกฎหมายลิขสิทธิ์ ศิลปะ และทรัพย์สินทางปัญญาสากล
                  </h3>
                  <div className="divide-y divide-[#2E2E2E] rounded border border-[#5C1F14] bg-[#241412] px-4">
                    {INTERNATIONAL_IP_PENALTIES.map((item) => (
                      <div key={item.law} className="py-3 space-y-1">
                        <div className="text-xs font-bold text-white">{item.law}</div>
                        <div className="text-[11px] text-[#CFB6B0]">{item.scope}</div>
                        <div className="text-xs text-[#FF8866] font-medium">
                          บทลงโทษ: {item.penalty}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#2E2E2E] pt-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#FF5533] flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    รายการเครดิตและผู้พัฒนาทั้งหมด (Full Attributions)
                  </h3>
                  <div className="divide-y divide-[#2C2C2C]">
                    {PROJECT_CREDITS.map((c) => (
                      <div
                        key={c.name}
                        className="py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-white">{c.name}</div>
                          <div className="text-[11px] text-[#A8A8A8]">{c.role}</div>
                        </div>
                        <div className="font-mono text-[11px] text-[#CCCCCC]">{c.license}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Thai RVC KPIs */}
              <div className="rounded border border-[#333333] bg-[#222222] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">
                  ตัวชี้วัดคุณภาพ Tone-Preserving Thai RVC System (KPI)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#333333] text-[11px] text-[#9A9A9A]">
                        <th className="py-2 pr-4">ตัวชี้วัด (Metric)</th>
                        <th className="py-2">เกณฑ์เป้าหมาย (Target)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2C2C2C]">
                      {THAI_RVC_KPIS.map((row) => (
                        <tr key={row.metric}>
                          <td className="py-2 pr-4 text-[#E5E5E5]">{row.metric}</td>
                          <td className="py-2 font-mono text-[#FF6644] tabular-nums">
                            {row.target}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* FAQ */}
              <div className="space-y-2.5">
                {FAQ_ITEMS.map((item) => (
                  <div key={item.id} className="rounded border border-[#333333] bg-[#222222] p-4">
                    <h3 className="text-xs font-bold text-white">{item.question}</h3>
                    <p className="mt-1.5 text-xs text-[#CCCCCC] leading-relaxed">{item.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mandatory 3-Step First-Run Onboarding Wizard */}
      {showWizard && (
        <OnboardingWizard
          user={user}
          cloudToolIds={cloudToolIds}
          initialLegalAccepted={Boolean(profile?.legalAccepted)}
          initialAutoBackup={profile?.autoCloudBackup ?? true}
          onComplete={handleWizardComplete}
          onToast={showToast}
        />
      )}

      {/* DELTA SYNTH Toast Guideline: compact bottom-right, max 280x80px, radius 6px */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-4 z-[60] max-w-[280px] rounded-[6px] border border-[#CC2200] bg-[#222222] px-3.5 py-2.5 text-xs text-[#F0F0F0] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
