export interface VoiceModel {
  name: string;
  sampleRate: '32k' | '40k' | '48k';
  version: 'v1' | 'v2';
  hasF0: boolean;
  info: string;
  speakers: number;
  createdAt: string;
}

export interface SystemInfo {
  appName: string;
  version: string;
  runtime: string;
  hardwareInfo: string;
  defaultBatchSize: number;
  cpuThreads: number;
  activeModel: string;
  models: VoiceModel[];
  indices: string[];
  uvr5Models: string[];
  experiments: string[];
}

export interface ExperimentInspection {
  isReady: boolean;
  detectedVersion: 'v1' | 'v2';
  commonCount: number;
  gtCount: number;
  featCount: number;
  f0Count: number;
  f0NsfCount: number;
  badge: string;
}

export interface OpenUtauProject {
  id: string;
  unifiedName: string;
  baseDir: string;
  languageMode: string;
  readme: string;
  characterYaml: string;
  characterTxt: string;
  otoIni: string;
  hasIcon: boolean;
  hasFullPortrait: boolean;
  createdAt: string;
}

export interface ToolPackage {
  id: string;
  name: string;
  category: 'Core Engine' | 'Pitch & Content' | 'Vocal Separation' | 'C++ VST Bridge';
  version: string;
  sizeMb: number;
  targetPath: string;
  descriptionTh: string;
  required: boolean;
  sha256Short: string;
  status: 'pending' | 'completed';
  downloadedAt: string | null;
}

export interface BridgeConfig {
  sampleRate: number;
  blockMs: number;
  crossfadeMs: number;
  extraMs: number;
  f0Method: 'rmvpe' | 'fcpe' | 'pm';
  pitch: number;
  formant: number;
  indexRate: number;
  rmsMix: number;
  threshold: number;
}

export interface BridgeMetrics {
  zc: number;
  blockFrames: number;
  blockFrames16k: number;
  solaBufferFrames: number;
  effectiveCrossfadeMs: number;
  latencyFrames: number;
  latencyMs: number;
}

export interface WorkspaceFileRole {
  role: string;
  filePath: string;
  category: string;
  exists: boolean;
}

export interface UserStudioProfile {
  uid: string;
  displayName: string;
  email: string;
  providerId: string;
  photoURL: string;
  legalAccepted: boolean;
  legalVersion: string;
  guidesCollapsed: boolean;
  autoCloudBackup: boolean;
  defaultF0Method: 'rmvpe' | 'fcpe' | 'harvest' | 'crepe' | 'pm';
  preferredLanguage: 'th-EN' | 'th' | 'en';
}

export interface StudioBackupSnapshot {
  id: string;
  ownerId: string;
  label: string;
  notes: string;
  activeModel: string;
  inferenceSettings: {
    pitch: number;
    f0Method: 'rmvpe' | 'fcpe' | 'harvest' | 'crepe' | 'pm';
    indexRate: number;
    protect: number;
    rmsMixRate: number;
    filterRadius: number;
  };
  bridgeSettings: {
    sampleRate: number;
    blockMs: number;
    crossfadeMs: number;
    extraMs: number;
    f0Method: 'rmvpe' | 'fcpe' | 'pm';
  };
  openUtauCount: number;
  experimentsCount: number;
  createdAtLabel: string;
}

export type StudioTabId =
  | 'inference'
  | 'uvr5'
  | 'training'
  | 'ckpt'
  | 'onnx'
  | 'openutau'
  | 'bridge'
  | 'downloads'
  | 'settings'
  | 'faq';
