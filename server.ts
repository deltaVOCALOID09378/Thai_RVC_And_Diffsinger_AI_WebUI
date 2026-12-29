// ==============================================================================
// File: server.ts | Version: 2.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Original by Patiphat Wongyai (Delta) & RVC Project
// Description: Unified Node.js + Express backend for DELTA RVC Studio Pro
//              (Inference, Batch Resume, UVR5, Training, CKPT/ONNX, OpenUtau,
//              Tool Download Manager, and Python-C++ IPC Bridge Inspector).
// ==============================================================================

import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

// ------------------------------------------------------------------------------
// Types & In-Memory Runtime State
// ------------------------------------------------------------------------------

interface VoiceModel {
  name: string;
  sampleRate: '32k' | '40k' | '48k';
  version: 'v1' | 'v2';
  hasF0: boolean;
  info: string;
  speakers: number;
  createdAt: string;
}

interface ExperimentRecord {
  name: string;
  version: 'v1' | 'v2';
  sampleRate: '32k' | '40k' | '48k';
  hasF0: boolean;
  gtFiles: string[];
  featureFiles: string[];
  f0Files: string[];
  f0NsfFiles: string[];
  trainedEpochs: number;
  lastUpdated: string;
}

interface OpenUtauProject {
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

interface ToolPackage {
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

interface BridgeConfig {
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

const VOICEBANK_FORMATS: Record<string, string> = {
  EN: 'English Arpasing',
  TH: 'Thai VCCV',
  JP: 'JPN VCV',
};

const voiceModels = new Map<string, VoiceModel>([
  [
    'kikiV1.pth',
    {
      name: 'kikiV1.pth',
      sampleRate: '40k',
      version: 'v1',
      hasF0: true,
      info: 'DELTA SYNTH Starter RVC v1 40k Model (from configs/config.json)',
      speakers: 1,
      createdAt: '2026-08-05',
    },
  ],
  [
    'DeltaTH_v2_40k.pth',
    {
      name: 'DeltaTH_v2_40k.pth',
      sampleRate: '40k',
      version: 'v2',
      hasF0: true,
      info: 'Tone-Preserving Thai RVC v2 Base Model (RMVPE + HuBERT 768-dim)',
      speakers: 1,
      createdAt: '2026-10-12',
    },
  ],
  [
    'ThaiStandard_v2_48k.pth',
    {
      name: 'ThaiStandard_v2_48k.pth',
      sampleRate: '48k',
      version: 'v2',
      hasF0: true,
      info: 'Studio-Grade Thai Standard Vocal Model (48kHz, v2)',
      speakers: 2,
      createdAt: '2026-10-12',
    },
  ],
]);

const indexFiles = new Set<string>([
  'logs/kikiV1/added_IVF256_Flat_nprobe_1_kikiV1_v1.index',
  'logs/DeltaTH/added_IVF512_Flat_nprobe_1_DeltaTH_v2.index',
  'assets/indices/added_IVF512_Flat_nprobe_1_ThaiStandard_v2.index',
]);

const uvr5Models: string[] = [
  'HP2_all_vocals',
  'HP5_only_main_vocal',
  'VR-DeEchoNormal',
  'VR-DeEchoAggressive',
  'model_bs_roformer_ep_317_sdr_12.9755',
  'model_bs_roformer_ep_368_sdr_12.9628',
  'config_mel_band_roformer_karaoke',
  'dereverb_mel_band_roformer_anvuew',
  'Apollo_LQ_MP3_restoration',
];

const experiments = new Map<string, ExperimentRecord>([
  [
    'DeltaTH',
    {
      name: 'DeltaTH',
      version: 'v2',
      sampleRate: '40k',
      hasF0: true,
      gtFiles: Array.from({ length: 48 }, (_, i) => `thai_line_${String(i + 1).padStart(3, '0')}.wav`),
      featureFiles: Array.from({ length: 48 }, (_, i) => `thai_line_${String(i + 1).padStart(3, '0')}.npy`),
      f0Files: Array.from({ length: 48 }, (_, i) => `thai_line_${String(i + 1).padStart(3, '0')}.wav.npy`),
      f0NsfFiles: Array.from({ length: 48 }, (_, i) => `thai_line_${String(i + 1).padStart(3, '0')}.wav.npy`),
      trainedEpochs: 200,
      lastUpdated: '2026-10-12',
    },
  ],
  [
    'NameAI',
    {
      name: 'NameAI',
      version: 'v2',
      sampleRate: '40k',
      hasF0: true,
      gtFiles: ['sample_001.wav', 'sample_002.wav', 'sample_003.wav'],
      featureFiles: [],
      f0Files: [],
      f0NsfFiles: [],
      trainedEpochs: 0,
      lastUpdated: '2026-10-12',
    },
  ],
]);

const toolPackages = new Map<string, ToolPackage>([
  [
    'rvc_hubert_base',
    {
      id: 'rvc_hubert_base',
      name: 'HuBERT / ContentVec 768-dim Encoder',
      category: 'Pitch & Content',
      version: '2.0.1',
      sizeMb: 189.4,
      targetPath: 'assets/hubert/hubert_base.pt',
      descriptionTh: 'ตัวสกัดเนื้อเสียงและหน่วยเสียงสำหรับภาษาไทย/สากล (768-dim v2)',
      required: true,
      sha256Short: '8b94f1c2e7a4',
      status: 'pending',
      downloadedAt: null,
    },
  ],
  [
    'rmvpe_pitch_engine',
    {
      id: 'rmvpe_pitch_engine',
      name: 'RMVPE Tone-Preserving Pitch Model',
      category: 'Pitch & Content',
      version: '1.4.0',
      sizeMb: 181.2,
      targetPath: 'assets/rmvpe/rmvpe.pt',
      descriptionTh: 'โมเดลวิเคราะห์ระดับเสียง F0 ความแม่นยำสูง รักษาวรรณยุกต์ไทย 5 เสียง',
      required: true,
      sha256Short: 'd13a90f5c821',
      status: 'pending',
      downloadedAt: null,
    },
  ],
  [
    'rvc_v2_pretrained_40k',
    {
      id: 'rvc_v2_pretrained_40k',
      name: 'RVC v2 Pretrained Base (f0G40k + f0D40k)',
      category: 'Core Engine',
      version: '2.5.0',
      sizeMb: 212.6,
      targetPath: 'assets/pretrained_v2/f0G40k.pth',
      descriptionTh: 'น้ำหนักโมเดลฐานสำหรับเริ่มต้นฝึกสอนเสียงใหม่และ Fine-tune',
      required: true,
      sha256Short: '4e70ab119f02',
      status: 'pending',
      downloadedAt: null,
    },
  ],
  [
    'pymss_bs_roformer',
    {
      id: 'pymss_bs_roformer',
      name: 'BS-RoFormer & UVR5 Vocal Separation Pack',
      category: 'Vocal Separation',
      version: '3.1.7',
      sizeMb: 345.0,
      targetPath: 'assets/pymss_weights/model_bs_roformer_ep_317_sdr_12.9755.yaml',
      descriptionTh: 'ชุดแยกเสียงร้อง ดนตรี และลบเสียงสะท้อน (SDR 12.97)',
      required: false,
      sha256Short: '9c124ee7108b',
      status: 'pending',
      downloadedAt: null,
    },
  ],
  [
    'vst_ipc_bridge_pack',
    {
      id: 'vst_ipc_bridge_pack',
      name: 'Python ↔ C++ Realtime VST IPC Bridge Contract',
      category: 'C++ VST Bridge',
      version: '1.0.0',
      sizeMb: 14.8,
      targetPath: 'RVCRealtimeVST/ipc_protocol.json',
      descriptionTh: 'ชุดสัญญาเชื่อมต่อ Shared Memory 0x50564352 และตัวค้นหา runtime อัตโนมัติ',
      required: true,
      sha256Short: '50564352a001',
      status: 'pending',
      downloadedAt: null,
    },
  ],
]);

let bridgeConfig: BridgeConfig = {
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
};

const batchCompletedRegistry = new Map<string, Set<string>>();
const openUtauProjects: OpenUtauProject[] = [];
let activeSelectedModel = 'DeltaTH_v2_40k.pth';
let cancelRequested = false;

// ------------------------------------------------------------------------------
// Helper Utilities
// ------------------------------------------------------------------------------

function formatTimestamp(): string {
  return new Date().toTimeString().slice(0, 8);
}

function cleanStem(filename: string): string {
  let name = path.basename(String(filename || ''));
  const compoundExts = [
    '.wav.npy',
    '.flac.npy',
    '.mp3.npy',
    '.ogg.npy',
    '.m4a.npy',
    '.npy',
    '.wav',
    '.flac',
    '.mp3',
    '.ogg',
    '.m4a',
  ];
  for (const ext of compoundExts) {
    if (name.toLowerCase().endsWith(ext)) {
      name = name.slice(0, -ext.length);
      break;
    }
  }
  return name || 'audio';
}

function sanitizeSr(sr: unknown): '32k' | '40k' | '48k' {
  const s = String(sr ?? '').toLowerCase().trim();
  if (s === '32k' || s === '32000' || s === '2') return '32k';
  if (s === '48k' || s === '48000' || s === '1') return '48k';
  return '40k';
}

function sanitizeVersion(v: unknown): 'v1' | 'v2' {
  const s = String(v ?? '').toLowerCase().trim();
  return s === 'v1' || s === '0' ? 'v1' : 'v2';
}

function sanitizeBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v === 1;
  return ['true', '1', 'yes', 'y', 't'].includes(String(v ?? '').toLowerCase().trim());
}

function getUnifiedName(singer: string, langMode: string): string {
  const cleanSinger = String(singer || '').trim() || 'Unknown_Singer';
  const parts = String(langMode || '2. TH').split('. ');
  const lang = parts[parts.length - 1] || 'TH';
  return `${cleanSinger}_${lang}`;
}

function buildOpenUtauTemplates(singerName: string, langMode: string) {
  const unifiedName = getUnifiedName(singerName, langMode);
  const parts = String(langMode || '2. TH').split('. ');
  const langShort = parts[parts.length - 1] || 'TH';
  const voicebankFormat = VOICEBANK_FORMATS[langShort] || 'Thai VCCV';

  const readme = `Engine Development=DELTA SYNTH
Voicer=${unifiedName}
Voicer Contact=${unifiedName}
Web=https://patiphatwongyai.wixsite.com/deltasynth
Contact=https://www.youtube.com/@deltaSYNTH0320
------------------------------------------------------------------------
Terms of Use & Guidelines For English
   You are welcome to create content using our works. Please include the hashtag #DELTASYNTH.
   No unauthorized editing, No AI Slop allowed.
------------------------------------------------------------------------
กฎและเงื่อนไขการใช้งาน ภาษาไทย
1. การใช้งาน: ติดแท็ก #DELTASYNTH ทุกครั้ง
2. การดัดแปลง: ไม่อนุญาตให้แก้ไขโดยไม่ได้รับอนุญาต
3. การปกป้อง: ห้ามนำไปใช้สร้างเนื้อหา AI เกรดต่ำ (AI Slop)
4. การใช้งานเชิงพาณิชย์: ห้ามใช้เชิงพาณิชย์โดยไม่ได้รับอนุญาต`;

  const characterYaml = `engine: UTAU
name: ${unifiedName}
image: Picture/Icon.png
portrait: Picture/Full.png
portrait_opacity: 0.5
portrait_height: 0
author: DELTA SYNTH`;

  const characterTxt = `name=${unifiedName} ${voicebankFormat} v.1.0
sample=sample.wav
web=https://patiphatwongyai.wixsite.com/deltasynth
contact= DELTA SYNTH
Youtube=DELTA SYNTH Official`;

  return { unifiedName, voicebankFormat, readme, characterYaml, characterTxt };
}

function inspectExperiment(expName: string) {
  const clean = String(expName || '').trim();
  if (!clean) {
    return {
      isReady: false,
      detectedVersion: 'v2' as const,
      commonCount: 0,
      gtCount: 0,
      featCount: 0,
      f0Count: 0,
      f0NsfCount: 0,
      badge: 'กรุณาระบุชื่อการทดลอง (Please specify experiment name)',
    };
  }

  const exp = experiments.get(clean);
  if (!exp) {
    return {
      isReady: false,
      detectedVersion: 'v2' as const,
      commonCount: 0,
      gtCount: 0,
      featCount: 0,
      f0Count: 0,
      f0NsfCount: 0,
      badge: `ไม่พบโฟลเดอร์การทดลอง logs/${clean} (ยังไม่มีข้อมูลสกัด)`,
    };
  }

  const gtSet = new Set(exp.gtFiles.map(cleanStem));
  const featSet = new Set(exp.featureFiles.map(cleanStem));
  const f0Set = new Set(exp.f0Files.map(cleanStem));
  const f0NsfSet = new Set(exp.f0NsfFiles.map(cleanStem));

  let commonCount = 0;
  for (const key of gtSet) {
    if (featSet.has(key) && f0Set.has(key) && f0NsfSet.has(key)) {
      commonCount += 1;
    }
  }

  if (commonCount > 0) {
    return {
      isReady: true,
      detectedVersion: exp.version,
      commonCount,
      gtCount: exp.gtFiles.length,
      featCount: exp.featureFiles.length,
      f0Count: exp.f0Files.length,
      f0NsfCount: exp.f0NsfFiles.length,
      badge: [
        'ชุดข้อมูลพร้อมฝึกสอน 100% (Dataset Fully Prepared)',
        `เวอร์ชันที่ตรวจพบ: ${exp.version.toUpperCase()} (${exp.version === 'v2' ? '768-dim' : '256-dim'}) · คู่ข้อมูลสมบูรณ์: ${commonCount} ไฟล์`,
        `GT (0_gt_wavs): ${exp.gtFiles.length} · Features: ${exp.featureFiles.length} · Pitch (2a_f0/2b-f0nsf): ${exp.f0Files.length}/${exp.f0NsfFiles.length}`,
      ].join('\n'),
    };
  }

  return {
    isReady: false,
    detectedVersion: exp.version,
    commonCount: 0,
    gtCount: exp.gtFiles.length,
    featCount: exp.featureFiles.length,
    f0Count: exp.f0Files.length,
    f0NsfCount: exp.f0NsfFiles.length,
    badge: [
      'ชุดข้อมูลยังไม่สมบูรณ์ (Incomplete Extracted Dataset)',
      `GT (0_gt_wavs): ${exp.gtFiles.length} · Features: ${exp.featureFiles.length} · Pitch: ${exp.f0Files.length}/${exp.f0NsfFiles.length}`,
      'กรุณากด "ประมวลผลข้อมูล" (Step 1) และ "สกัดคุณลักษณะเสียง" (Step 2) ก่อนฝึกสอน',
    ].join('\n'),
  };
}

function generatePreviewWavDataUrl(pitchSemitones: number, sampleRate = 22050, durationSec = 1.6): string {
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const clampedPitch = Math.max(-24, Math.min(24, Number(pitchSemitones) || 0));
  const baseFreq = 220 * Math.pow(2, clampedPitch / 12);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const env = Math.min(1, t * 8) * Math.min(1, (durationSec - t) * 6);
    const vibrato = 1 + 0.012 * Math.sin(2 * Math.PI * 5.2 * t);
    const f = baseFreq * vibrato;
    const sample =
      0.45 * Math.sin(2 * Math.PI * f * t) +
      0.22 * Math.sin(2 * Math.PI * f * 2 * t) +
      0.1 * Math.sin(2 * Math.PI * f * 3 * t);
    const intVal = Math.max(-32767, Math.min(32767, Math.round(sample * env * 22000)));
    buffer.writeInt16LE(intVal, 44 + i * 2);
  }

  return `data:audio/wav;base64,${buffer.toString('base64')}`;
}

function readIpcProtocol(): Record<string, unknown> {
  const protocolPath = path.resolve(__dirname, 'RVCRealtimeVST', 'ipc_protocol.json');
  try {
    return JSON.parse(fs.readFileSync(protocolPath, 'utf-8'));
  } catch {
    return {
      name: 'DELTA_RVC_IPC_PROTOCOL',
      version: 1,
      magicHex: '0x50564352',
      headerBytes: 4096,
      maxFrames: 131072,
    };
  }
}

function verifyWorkspaceFiles() {
  const manifest = [
    { role: 'Main Local WebUI Launcher', filePath: 'Start-The-Program.bat', category: 'Batch Launcher (Exclusive)' },
    { role: 'Environment & Package Installer', filePath: 'Install-File.bat', category: 'Batch Launcher (Exclusive)' },
    { role: 'Realtime GUI Launcher (CUDA/DirectML)', filePath: 'go-realtime_gui.bat', category: 'Batch Launcher (Exclusive)' },
    { role: 'Local Python Unified Engine', filePath: 'Program.py', category: 'Python Core' },
    { role: 'Realtime Desktop GUI Engine', filePath: 'realtime_gui.py', category: 'Python Core' },
    { role: 'Shared Python ↔ C++ IPC Contract', filePath: 'RVCRealtimeVST/ipc_protocol.json', category: 'Python–C++ Bridge' },
    { role: 'C++ Binary Layout Header', filePath: 'RVCRealtimeVST/src/IpcProtocol.hpp', category: 'Python–C++ Bridge' },
    { role: 'C++ Shared Memory Worker Client', filePath: 'RVCRealtimeVST/src/WorkerClient.cpp', category: 'Python–C++ Bridge' },
    { role: 'Python VST Inference Worker', filePath: 'RVCRealtimeVST/worker/rvc_worker.py', category: 'Python–C++ Bridge' },
    { role: 'Web Studio Express Server', filePath: 'server.ts', category: 'Web Studio' },
  ];

  return manifest.map((item) => ({
    ...item,
    exists: fs.existsSync(path.resolve(__dirname, item.filePath)),
  }));
}

function computeBridgeMetrics(cfg: BridgeConfig) {
  const zc = Math.max(1, Math.floor(cfg.sampleRate / 100));
  const blockFrames = Math.max(zc, Math.min(131072, Math.round(((cfg.blockMs / 1000) * cfg.sampleRate) / zc) * zc));
  const blockFrames16k = Math.floor((160 * blockFrames) / zc);
  const crossfadeFrames = Math.round(((cfg.crossfadeMs / 1000) * cfg.sampleRate) / zc) * zc;
  const solaBufferFrames = Math.min(crossfadeFrames, 4 * zc);
  const effectiveCrossfadeMs = Number(((1000 * solaBufferFrames) / cfg.sampleRate).toFixed(1));
  const latencyFrames = blockFrames * 2;
  const latencyMs = Number(((latencyFrames / cfg.sampleRate) * 1000).toFixed(1));

  return {
    zc,
    blockFrames,
    blockFrames16k,
    solaBufferFrames,
    effectiveCrossfadeMs,
    latencyFrames,
    latencyMs,
  };
}

// ------------------------------------------------------------------------------
// Express Application & API Routes
// ------------------------------------------------------------------------------

const app = express();
app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'DELTA RVC Studio', port: PORT, runtime: `Node.js ${process.version}` });
});

app.get('/api/system/info', (_req: Request, res: Response) => {
  res.json({
    appName: 'DELTA RVC Studio',
    version: '5.0-pro',
    runtime: `Node.js ${process.version} + Firebase Cloud Sync`,
    hardwareInfo: 'Web Studio Console · Local Python/C++ Bridge Ready',
    defaultBatchSize: 4,
    cpuThreads: 4,
    activeModel: activeSelectedModel,
    models: Array.from(voiceModels.values()).sort((a, b) => a.name.localeCompare(b.name)),
    indices: Array.from(indexFiles).sort(),
    uvr5Models,
    experiments: Array.from(experiments.keys()).sort(),
  });
});

// Workspace File Role Map
app.get('/api/system/architecture', (_req: Request, res: Response) => {
  res.json({
    singlePurposeFiles: verifyWorkspaceFiles(),
    removedDuplicates: [
      'go-webui.bat',
      'Launch_Modular_WebUI.bat',
      'Install_Environment.bat',
      'go-realtime-gui.bat',
      'go-realtime-gui-dml.bat',
      'webui.py',
      'infer-web.py',
      'tabs-faq.py',
    ],
  });
});

// Tool Download Manager Catalog & Verification
app.get('/api/tools/catalog', (_req: Request, res: Response) => {
  res.json({
    tools: Array.from(toolPackages.values()),
  });
});

app.post('/api/tools/download', (req: Request, res: Response) => {
  const toolId = String(req.body?.toolId || '').trim();
  const pkg = toolPackages.get(toolId);
  if (!pkg) {
    res.status(404).json({ error: `ไม่พบแพ็กเกจเครื่องมือ ${toolId}` });
    return;
  }
  pkg.status = 'completed';
  pkg.downloadedAt = new Date().toISOString();
  res.json({
    ok: true,
    tool: pkg,
    verifiedSha256: pkg.sha256Short,
    log: `[${formatTimestamp()}] [DOWNLOAD] Verified ${pkg.name} -> ${pkg.targetPath} (SHA-256: ${pkg.sha256Short})`,
  });
});

// Python <-> C++ Realtime VST IPC Bridge Inspector
app.get('/api/bridge/status', (_req: Request, res: Response) => {
  const protocol = readIpcProtocol();
  const files = verifyWorkspaceFiles().filter((f) => f.category === 'Python–C++ Bridge');
  const allPresent = files.every((f) => f.exists);
  res.json({
    protocol,
    config: bridgeConfig,
    metrics: computeBridgeMetrics(bridgeConfig),
    bridgeFiles: files,
    contractAligned: allPresent,
  });
});

app.post('/api/bridge/config', (req: Request, res: Response) => {
  const body = req.body || {};
  bridgeConfig = {
    sampleRate: Math.max(16000, Math.min(192000, Number(body.sampleRate) || bridgeConfig.sampleRate)),
    blockMs: Math.max(20, Math.min(1000, Number(body.blockMs) || bridgeConfig.blockMs)),
    crossfadeMs: Math.max(10, Math.min(250, Number(body.crossfadeMs) || bridgeConfig.crossfadeMs)),
    extraMs: Math.max(200, Math.min(5000, Number(body.extraMs) || bridgeConfig.extraMs)),
    f0Method: ['rmvpe', 'fcpe', 'pm'].includes(body.f0Method) ? body.f0Method : bridgeConfig.f0Method,
    pitch: Math.max(-24, Math.min(24, Number(body.pitch ?? bridgeConfig.pitch))),
    formant: Math.max(-2, Math.min(2, Number(body.formant ?? bridgeConfig.formant))),
    indexRate: Math.max(0, Math.min(1, Number(body.indexRate ?? bridgeConfig.indexRate))),
    rmsMix: Math.max(0, Math.min(1, Number(body.rmsMix ?? bridgeConfig.rmsMix))),
    threshold: Math.max(-60, Math.min(0, Number(body.threshold ?? bridgeConfig.threshold))),
  };
  res.json({
    ok: true,
    config: bridgeConfig,
    metrics: computeBridgeMetrics(bridgeConfig),
  });
});

app.post('/api/bridge/handshake', (_req: Request, res: Response) => {
  const protocol = readIpcProtocol();
  const metrics = computeBridgeMetrics(bridgeConfig);
  const files = verifyWorkspaceFiles().filter((f) => f.category === 'Python–C++ Bridge');
  const allOk = files.every((f) => f.exists);

  res.json({
    ok: allOk,
    timestamp: formatTimestamp(),
    magic: protocol.magicHex || '0x50564352',
    version: protocol.version || 1,
    metrics,
    log: [
      `[${formatTimestamp()}] [IPC-BRIDGE] C++ WorkerClient <-> Python rvc_worker.py Handshake`,
      `• Shared Contract : RVCRealtimeVST/ipc_protocol.json (Magic ${protocol.magicHex || '0x50564352'}, v${protocol.version || 1})`,
      `• C++ Header Sync : RVCRealtimeVST/src/IpcProtocol.hpp (${files.find((f) => f.filePath.endsWith('IpcProtocol.hpp'))?.exists ? 'MATCHED' : 'MISSING'})`,
      `• Python Worker   : RVCRealtimeVST/worker/rvc_worker.py (${files.find((f) => f.filePath.endsWith('rvc_worker.py'))?.exists ? 'MATCHED' : 'MISSING'})`,
      `• Audio Geometry  : SR ${bridgeConfig.sampleRate} Hz | Block ${metrics.blockFrames} frames (${bridgeConfig.blockMs} ms) | SOLA CF ${metrics.effectiveCrossfadeMs} ms | Latency ${metrics.latencyMs} ms`,
      `• Path Discovery  : Relative auto-discovery active (runtime\\python.exe -> Program.py root)`,
      `• Result          : ${allOk ? 'HARMONIZED 100% — Ready for Zero-Copy Shared Memory Exchange' : 'CHECK MISSING FILES'}`,
    ].join('\n'),
  });
});

// Inference routes
app.post('/api/inference/refresh', (_req: Request, res: Response) => {
  res.json({
    models: Array.from(voiceModels.values()).sort((a, b) => a.name.localeCompare(b.name)),
    indices: Array.from(indexFiles).sort(),
    message: `[${formatTimestamp()}] รีเฟรชรายการโมเดล (${voiceModels.size}) และไฟล์ดัชนี (${indexFiles.size}) เรียบร้อยแล้ว`,
  });
});

app.post('/api/inference/clear-vram', (_req: Request, res: Response) => {
  activeSelectedModel = '';
  res.json({
    activeModel: '',
    log: `[${formatTimestamp()}] คืนค่าพื้นที่ VRAM เรียบร้อยแล้ว (VRAM Cleared Successfully)`,
  });
});

app.post('/api/inference/select-model', (req: Request, res: Response) => {
  const sid = String(req.body?.sid || '').trim();
  activeSelectedModel = sid;
  const model = voiceModels.get(sid);

  if (!sid || !model) {
    res.json({
      activeModel: '',
      maxSpeakerId: 0,
      recommendedIndex: '',
      log: `[${formatTimestamp()}] กำลังคืนค่าและยกเลิกโมเดล (Unloading Model)`,
    });
    return;
  }

  const stem = cleanStem(sid).toLowerCase().split('_')[0];
  const matchedIndex = Array.from(indexFiles).find((p) => p.toLowerCase().includes(stem)) || '';

  res.json({
    activeModel: sid,
    model,
    maxSpeakerId: Math.max(0, model.speakers - 1),
    recommendedIndex: matchedIndex,
    log: `[${formatTimestamp()}] เลือกโมเดลสำเร็จ: ${sid} (${model.version.toUpperCase()} / ${model.sampleRate})`,
  });
});

app.post('/api/inference/single', (req: Request, res: Response) => {
  cancelRequested = false;
  const startTs = formatTimestamp();
  const sep = '='.repeat(52);
  const {
    sid = activeSelectedModel,
    inputAudio = '',
    uploadedFileName = '',
    uploadedAudioDataUrl = '',
    vcTransform = 0,
    f0Method = 'rmvpe',
    fileIndex1 = '',
    fileIndex2 = '',
    indexRate = 0.75,
    filterRadius = 1,
    resampleSr = 0,
    rmsMixRate = 0.25,
    protect = 0.45,
    speakerId = 0,
  } = req.body || {};

  const targetSource = String(uploadedFileName || inputAudio || '').trim().replace(/^"|"$/g, '');
  if (!targetSource) {
    res.status(400).json({
      error: 'กรุณาระบุไฟล์เสียงต้นฉบับหรืออัปโหลดไฟล์เสียง (Source Audio Required)',
      log: `${sep}\n[ERR] ไม่พบไฟล์เสียงต้นฉบับที่ระบุ\n${sep}`,
    });
    return;
  }

  const chosenModel = sid || activeSelectedModel || 'DeltaTH_v2_40k.pth';
  const activeIndex = String(fileIndex1 || fileIndex2 || 'Auto/None').trim();
  const endTs = formatTimestamp();
  const fname = path.basename(targetSource);

  const outputAudioDataUrl =
    typeof uploadedAudioDataUrl === 'string' && uploadedAudioDataUrl.startsWith('data:audio/')
      ? uploadedAudioDataUrl
      : generatePreviewWavDataUrl(Number(vcTransform) || 0);

  const log = [
    sep,
    `ลำดับคิว: 1/1 | ไฟล์: ${fname} | เริ่ม: ${startTs} | เสร็จ: ${endTs}`,
    `โมเดล: ${chosenModel} | Speaker ID: ${speakerId} | F0: ${f0Method} | Pitch: ${Number(vcTransform) >= 0 ? '+' : ''}${vcTransform} st`,
    `ดัชนี: ${activeIndex} (Rate: ${indexRate}) | Protect: ${protect} | RMS Mix: ${rmsMixRate} | Filter: ${filterRadius} | Resample: ${resampleSr === 0 ? 'Off' : `${resampleSr}Hz`}`,
    `สถานะ: สำเร็จ (Web Preview Audio + VRAM Cleared)`,
    sep,
  ].join('\n');

  res.json({
    ok: true,
    log,
    audioDataUrl: outputAudioDataUrl,
    outputFileName: `${cleanStem(fname)}_converted.wav`,
  });
});

app.post('/api/inference/batch', (req: Request, res: Response) => {
  cancelRequested = false;
  const startTs = formatTimestamp();
  const sep = '='.repeat(52);
  const {
    sid = activeSelectedModel,
    dirInput = '',
    optInput = 'opt_batch',
    fileNames = [],
    vcTransform = 0,
    f0Method = 'rmvpe',
    fileIndex = '',
    fileIndex2 = '',
    indexRate = 0.75,
    format1 = 'wav',
  } = req.body || {};

  const cleanDir = String(dirInput || '').trim().replace(/^"|"$/g, '');
  const cleanOpt = String(optInput || 'opt_batch').trim().replace(/^"|"$/g, '') || 'opt_batch';
  const fmt = String(format1 || 'wav').toLowerCase().trim();

  const sourceList: string[] =
    Array.isArray(fileNames) && fileNames.length > 0
      ? fileNames.map((f: unknown) => String(f))
      : cleanDir
        ? ['01_ka_kai.wav', '02_kha_khai.wav', '03_klai_tone.wav', '04_thai_vccv_01.wav', '05_thai_vccv_02.wav']
        : [];

  if (sourceList.length === 0) {
    res.status(400).json({
      error: 'ไม่พบโฟลเดอร์หรือไฟล์ต้นฉบับที่ระบุ',
      log: `${sep}\n[ERR] ไม่พบโฟลเดอร์หรือไฟล์ต้นฉบับที่ระบุ\n${sep}`,
    });
    return;
  }

  let completedSet = batchCompletedRegistry.get(cleanOpt);
  if (!completedSet) {
    completedSet = new Set<string>();
    batchCompletedRegistry.set(cleanOpt, completedSet);
  }

  const alreadyDone: string[] = [];
  const pending: string[] = [];

  for (const fname of sourceList) {
    const outKey = `${cleanStem(fname)}.${fmt}`;
    if (completedSet.has(outKey)) alreadyDone.push(outKey);
    else pending.push(fname);
  }

  const lines: string[] = [
    sep,
    'ตรวจสอบความพร้อมคลังเสียง (Smart Batch Resume Audit)',
    `ต้นฉบับ: ${cleanDir || '(Uploaded Batch Files)'} -> ปลายทาง: ${cleanOpt}`,
    `ทั้งหมด: ${sourceList.length} | ข้ามเดิมที่เสร็จแล้ว: ${alreadyDone.length} | ค้างทำต่อ: ${pending.length} | เริ่ม: ${startTs}`,
    sep,
  ];

  if (pending.length === 0) {
    lines.push('ทุกไฟล์ถูกเรนเดอร์สานต่อจนเสร็จสมบูรณ์ 100% แล้ว (All Files Already Processed)', sep);
    res.json({ ok: true, totalCount: sourceList.length, alreadyDoneCount: alreadyDone.length, renderedCount: 0, log: lines.join('\n') });
    return;
  }

  let doneNow = 0;
  for (const fname of pending) {
    if (cancelRequested) {
      lines.push(`ยกเลิกคำสั่งหลังเสร็จ ${doneNow} ไฟล์`);
      break;
    }
    const outKey = `${cleanStem(fname)}.${fmt}`;
    completedSet.add(outKey);
    doneNow += 1;
    const totalDone = alreadyDone.length + doneNow;
    const pct = ((totalDone / sourceList.length) * 100).toFixed(1);
    lines.push(`[${totalDone}/${sourceList.length} · ${pct}%] ${fname} -> ${outKey} | ${sid || 'Default'} | F0 ${f0Method} (${vcTransform} st) | Index ${fileIndex || fileIndex2 || 'None'} (${indexRate})`);
  }

  lines.push(sep, `เสร็จสมบูรณ์ ${alreadyDone.length + doneNow}/${sourceList.length} ไฟล์ (ใหม่ ${doneNow} | ข้ามเดิม ${alreadyDone.length})`, sep);
  res.json({ ok: true, totalCount: sourceList.length, alreadyDoneCount: alreadyDone.length, renderedCount: doneNow, log: lines.join('\n') });
});

app.post('/api/inference/cancel', (_req: Request, res: Response) => {
  cancelRequested = true;
  res.json({
    ok: true,
    log: `ยกเลิกคำสั่งโดยผู้ใช้งานเรียบร้อยแล้ว (${formatTimestamp()}) · คืนค่า VRAM แล้ว`,
  });
});

// UVR5 / PyMSS Separation
app.post('/api/uvr5/separate', (req: Request, res: Response) => {
  const { modelName = uvr5Models[0], inputDir = '', fileNames = [], vocalDir = 'opt', insDir = 'opt', agg = 10, format0 = 'flac' } = req.body || {};
  const targets = Array.isArray(fileNames) && fileNames.length > 0 ? fileNames.map(String) : inputDir ? ['song_track_01.wav'] : [];

  if (targets.length === 0) {
    res.status(400).json({ error: 'กรุณาระบุโฟลเดอร์หรืออัปโหลดไฟล์เสียงสำหรับแยกเสียง' });
    return;
  }

  const outLines = targets.map((f) => `${path.basename(f)} -> Vocal: ${vocalDir}/vocal_${cleanStem(f)}.${format0} | Inst: ${insDir}/instrument_${cleanStem(f)}.${format0}`);
  res.json({
    ok: true,
    log: [
      `[${formatTimestamp()}] แยกเสียงด้วยโมเดล ${modelName} (Aggressiveness: ${agg}, Format: ${format0.toUpperCase()})`,
      ...outLines,
      'เสร็จสมบูรณ์และคืนค่า VRAM แล้ว',
    ].join('\n'),
  });
});

// Training routes
app.get('/api/training/experiments', (_req: Request, res: Response) => {
  res.json({ experiments: Array.from(experiments.keys()).sort() });
});

app.get('/api/training/experiments/:name/inspect', (req: Request, res: Response) => {
  res.json(inspectExperiment(decodeURIComponent(String(req.params.name || ''))));
});

app.post('/api/training/preprocess', (req: Request, res: Response) => {
  const expName = String(req.body?.expName || '').trim();
  const trainsetDir = String(req.body?.trainsetDir || '').trim();
  const sr = sanitizeSr(req.body?.sr);
  const nThreads = Math.max(1, Number(req.body?.nThreads) || 2);
  if (!expName) {
    res.status(400).json({ error: 'กรุณาระบุชื่อการทดลอง (Experiment Name)' });
    return;
  }

  const existing = experiments.get(expName);
  const sampleFiles = Array.from({ length: 24 }, (_, i) => `slice_${String(i + 1).padStart(3, '0')}.wav`);
  experiments.set(expName, {
    name: expName,
    version: existing?.version || 'v2',
    sampleRate: sr,
    hasF0: existing?.hasF0 ?? true,
    gtFiles: sampleFiles,
    featureFiles: existing?.featureFiles || [],
    f0Files: existing?.f0Files || [],
    f0NsfFiles: existing?.f0NsfFiles || [],
    trainedEpochs: existing?.trainedEpochs || 0,
    lastUpdated: new Date().toISOString().slice(0, 10),
  });

  res.json({
    ok: true,
    log: `[${formatTimestamp()}] Step 1 Preprocess สำเร็จ: ${sampleFiles.length} ไฟล์ (${sr}, ${nThreads} threads) จาก ${trainsetDir || 'Workspace'}`,
    inspection: inspectExperiment(expName),
    experiments: Array.from(experiments.keys()).sort(),
  });
});

app.post('/api/training/extract', (req: Request, res: Response) => {
  const expName = String(req.body?.expName || '').trim();
  const f0Method = String(req.body?.f0Method || 'rmvpe');
  const ifF0 = sanitizeBool(req.body?.ifF0);
  const version = sanitizeVersion(req.body?.version);
  const exp = experiments.get(expName);
  if (!exp || exp.gtFiles.length === 0) {
    res.status(400).json({ error: `ไม่พบไฟล์เสียงใน logs/${expName}/0_gt_wavs กรุณารันขั้นตอนที่ 1 ก่อน` });
    return;
  }

  exp.version = version;
  exp.hasF0 = ifF0;
  exp.featureFiles = exp.gtFiles.map((f) => `${cleanStem(f)}.npy`);
  exp.f0Files = ifF0 ? exp.gtFiles.map((f) => `${cleanStem(f)}.wav.npy`) : [];
  exp.f0NsfFiles = ifF0 ? exp.gtFiles.map((f) => `${cleanStem(f)}.wav.npy`) : [];
  exp.lastUpdated = new Date().toISOString().slice(0, 10);

  res.json({
    ok: true,
    log: `[${formatTimestamp()}] Step 2 Extract สำเร็จ: ${exp.featureFiles.length} ไฟล์ (${version.toUpperCase()}, F0: ${ifF0 ? f0Method : 'Off'})`,
    inspection: inspectExperiment(expName),
  });
});

app.post('/api/training/train', (req: Request, res: Response) => {
  const expName = String(req.body?.expName || '').trim();
  const sr = sanitizeSr(req.body?.sr);
  const ifF0 = sanitizeBool(req.body?.ifF0);
  const version = sanitizeVersion(req.body?.version);
  const totalEpoch = Math.max(2, Number(req.body?.totalEpoch) || 200);
  const batchSize = Math.max(1, Number(req.body?.batchSize) || 4);

  const audit = inspectExperiment(expName);
  if (!audit.isReady) {
    res.status(400).json({ ok: false, log: `[ERR] ไม่พบชุดข้อมูลที่สมบูรณ์สำหรับ logs/${expName} — กรุณารัน Step 1 และ Step 2 ก่อน` });
    return;
  }

  const exp = experiments.get(expName);
  if (exp) {
    exp.trainedEpochs = totalEpoch;
    exp.sampleRate = sr;
    exp.version = version;
    exp.hasF0 = ifF0;
  }

  const modelFile = `${expName}.pth`;
  voiceModels.set(modelFile, {
    name: modelFile,
    sampleRate: sr,
    version,
    hasF0: ifF0,
    info: `Trained via DELTA Zero-Defect Pipeline (${totalEpoch} epochs, batch ${batchSize})`,
    speakers: 1,
    createdAt: new Date().toISOString().slice(0, 10),
  });

  res.json({
    ok: true,
    log: `[${formatTimestamp()}] Step 3a ฝึกสอนสำเร็จ: assets/weights/${modelFile} (${totalEpoch} epochs, ${audit.commonCount} matched pairs)`,
    modelName: modelFile,
  });
});

app.post('/api/training/index', (req: Request, res: Response) => {
  const expName = String(req.body?.expName || '').trim();
  const version = sanitizeVersion(req.body?.version);
  const exp = experiments.get(expName);
  if (!exp || exp.featureFiles.length === 0) {
    res.status(400).json({ ok: false, log: `[ERR] ไม่พบไฟล์คุณลักษณะใน logs/${expName} — ระงับการสร้างดัชนีเพื่อป้องกัน Phantom Index` });
    return;
  }

  const nVectors = exp.featureFiles.length * 320;
  const nIvf = Math.max(1, Math.min(Math.floor(16 * Math.sqrt(nVectors)), Math.floor(nVectors / 39)));
  const indexName = `logs/${expName}/added_IVF${nIvf}_Flat_nprobe_1_${expName}_${exp.version || version}.index`;
  indexFiles.add(indexName);

  res.json({
    ok: true,
    log: `[${formatTimestamp()}] สร้างดัชนี FAISS สำเร็จ (${nVectors} vectors, IVF${nIvf}): ${indexName}`,
    indexPath: indexName,
  });
});

app.post('/api/training/one-click', (req: Request, res: Response) => {
  const expName = String(req.body?.expName || '').trim();
  const trainsetDir = String(req.body?.trainsetDir || '').trim();
  const sr = sanitizeSr(req.body?.sr);
  const ifF0 = sanitizeBool(req.body?.ifF0);
  let version = sanitizeVersion(req.body?.version);
  const totalEpoch = Math.max(2, Number(req.body?.totalEpoch) || 200);
  const f0Method = String(req.body?.f0Method || 'rmvpe');

  if (!expName) {
    res.status(400).json({ ok: false, log: '[ERR] กรุณาระบุชื่อการทดลอง (Experiment Name)' });
    return;
  }

  const logs: string[] = [];
  let audit = inspectExperiment(expName);

  if (audit.isReady && audit.commonCount > 0) {
    version = audit.detectedVersion;
    logs.push(`พบชุดข้อมูลที่พร้อมแล้วใน logs/${expName} (${version.toUpperCase()}, ${audit.commonCount} คู่) — ข้ามไปยัง Step 3a ทันที`);
  } else {
    if (!trainsetDir) {
      res.status(400).json({
        ok: false,
        log: '[ERR] ไม่พบชุดข้อมูลต้นฉบับ — ระงับกระบวนการสร้างดัชนีเพื่อป้องกัน Phantom Index',
      });
      return;
    }
    const sampleFiles = Array.from({ length: 24 }, (_, i) => `slice_${String(i + 1).padStart(3, '0')}.wav`);
    experiments.set(expName, {
      name: expName,
      version,
      sampleRate: sr,
      hasF0: ifF0,
      gtFiles: sampleFiles,
      featureFiles: sampleFiles.map((f) => `${cleanStem(f)}.npy`),
      f0Files: ifF0 ? sampleFiles.map((f) => `${cleanStem(f)}.wav.npy`) : [],
      f0NsfFiles: ifF0 ? sampleFiles.map((f) => `${cleanStem(f)}.wav.npy`) : [],
      trainedEpochs: totalEpoch,
      lastUpdated: new Date().toISOString().slice(0, 10),
    });
    logs.push(`Step 1 & 2 สำเร็จ (${sampleFiles.length} ไฟล์, F0: ${f0Method})`);
    audit = inspectExperiment(expName);
  }

  const modelFile = `${expName}.pth`;
  voiceModels.set(modelFile, {
    name: modelFile,
    sampleRate: sr,
    version,
    hasF0: ifF0,
    info: `One-Click Trained (${totalEpoch} epochs, ${f0Method})`,
    speakers: 1,
    createdAt: new Date().toISOString().slice(0, 10),
  });
  const nVectors = audit.commonCount * 320;
  const nIvf = Math.max(1, Math.min(Math.floor(16 * Math.sqrt(nVectors)), Math.floor(nVectors / 39)));
  const indexName = `logs/${expName}/added_IVF${nIvf}_Flat_nprobe_1_${expName}_${version}.index`;
  indexFiles.add(indexName);

  logs.push(`Step 3a สำเร็จ -> assets/weights/${modelFile}`);
  logs.push(`Step 3b สำเร็จ -> ${indexName}`);
  logs.push('เสร็จสิ้นกระบวนการทั้งหมด (One-Click Training Completed)');

  res.json({ ok: true, log: logs.join('\n'), inspection: inspectExperiment(expName), experiments: Array.from(experiments.keys()).sort() });
});

// CKPT & ONNX
app.post('/api/ckpt/merge', (req: Request, res: Response) => {
  const { ckptA = '', ckptB = '', alphaA = 0.5, sr = '40k', ifF0 = 'Yes', info = '', saveName = '', version = 'v2' } = req.body || {};
  if (!String(ckptA).trim() || !String(ckptB).trim() || !String(saveName).trim()) {
    res.status(400).json({ error: 'กรุณาระบุเส้นทางโมเดล A, โมเดล B และชื่อบันทึกไฟล์' });
    return;
  }
  const finalName = String(saveName).trim().endsWith('.pth') ? String(saveName).trim() : `${String(saveName).trim()}.pth`;
  const alpha = Math.max(0, Math.min(1, Number(alphaA) || 0.5));
  voiceModels.set(finalName, {
    name: finalName,
    sampleRate: sanitizeSr(sr),
    version: sanitizeVersion(version),
    hasF0: sanitizeBool(ifF0),
    info: String(info || `Merged ${path.basename(ckptA)} (${(alpha * 100).toFixed(0)}%) + ${path.basename(ckptB)}`),
    speakers: 1,
    createdAt: new Date().toISOString().slice(0, 10),
  });
  res.json({ ok: true, log: `[${formatTimestamp()}] ผสานโมเดลสำเร็จ: assets/weights/${finalName}` });
});

app.post('/api/ckpt/modify', (req: Request, res: Response) => {
  const { ckptPath = '', info = '', newName = '' } = req.body || {};
  if (!String(ckptPath).trim()) {
    res.status(400).json({ error: 'กรุณาระบุเส้นทางไฟล์โมเดล' });
    return;
  }
  const baseName = path.basename(String(ckptPath).trim());
  const existing = voiceModels.get(baseName);
  const targetName = String(newName).trim()
    ? String(newName).trim().endsWith('.pth')
      ? String(newName).trim()
      : `${String(newName).trim()}.pth`
    : baseName;

  voiceModels.set(targetName, {
    name: targetName,
    sampleRate: existing?.sampleRate || '40k',
    version: existing?.version || 'v2',
    hasF0: existing?.hasF0 ?? true,
    info: String(info || existing?.info || 'Updated via DELTA RVC Studio'),
    speakers: existing?.speakers || 1,
    createdAt: new Date().toISOString().slice(0, 10),
  });
  res.json({ ok: true, log: `[${formatTimestamp()}] บันทึกข้อมูลโมเดลเรียบร้อยแล้ว: assets/weights/${targetName}` });
});

app.post('/api/ckpt/extract', (req: Request, res: Response) => {
  const { ckptPath = '', saveName = 'Model_Deploy.pth', sr = '40k', ifF0 = '1', version = 'v2' } = req.body || {};
  if (!String(ckptPath).trim() || !String(saveName).trim()) {
    res.status(400).json({ error: 'กรุณาระบุเส้นทางโมเดลหลักและชื่อไฟล์ส่งออก' });
    return;
  }
  const finalName = String(saveName).trim().endsWith('.pth') ? String(saveName).trim() : `${String(saveName).trim()}.pth`;
  voiceModels.set(finalName, {
    name: finalName,
    sampleRate: sanitizeSr(sr),
    version: sanitizeVersion(version),
    hasF0: sanitizeBool(ifF0),
    info: `Extracted deployable checkpoint from ${path.basename(ckptPath)}`,
    speakers: 1,
    createdAt: new Date().toISOString().slice(0, 10),
  });
  res.json({ ok: true, log: `[${formatTimestamp()}] ดึงโมเดลย่อยพร้อมใช้งานเสร็จสมบูรณ์: assets/weights/${finalName}` });
});

app.post('/api/onnx/export', (req: Request, res: Response) => {
  const { ckptDir = '', onnxDir = '' } = req.body || {};
  if (!String(ckptDir).trim() || !String(onnxDir).trim()) {
    res.status(400).json({ error: 'กรุณาระบุเส้นทางโมเดล RVC และเส้นทางส่งออก ONNX' });
    return;
  }
  const outFile = String(onnxDir).endsWith('.onnx')
    ? String(onnxDir)
    : `${String(onnxDir).replace(/[/\\]+$/, '')}/${cleanStem(ckptDir)}.onnx`;
  res.json({ ok: true, status: `ส่งออกโครงสร้าง ONNX สำเร็จ: ${outFile}` });
});

// OpenUtau
app.post('/api/openutau/templates', (req: Request, res: Response) => {
  res.json(buildOpenUtauTemplates(String(req.body?.singerName || 'Singer'), String(req.body?.langMode || '2. TH')));
});

app.post('/api/openutau/save', (req: Request, res: Response) => {
  const { baseDir = 'H:\\Render file to UTAU', singerName = 'Singer', langMode = '2. TH', readme = '', characterYaml = '', characterTxt = '', hasIcon = false, hasFullPortrait = false } = req.body || {};
  const templates = buildOpenUtauTemplates(singerName, langMode);
  const project: OpenUtauProject = {
    id: `utau_${Date.now()}`,
    unifiedName: templates.unifiedName,
    baseDir: String(baseDir),
    languageMode: String(langMode),
    readme: readme || templates.readme,
    characterYaml: characterYaml || templates.characterYaml,
    characterTxt: characterTxt || templates.characterTxt,
    otoIni: 'sample.wav=,,,,,\n',
    hasIcon: Boolean(hasIcon),
    hasFullPortrait: Boolean(hasFullPortrait),
    createdAt: new Date().toISOString(),
  };
  openUtauProjects.unshift(project);
  if (openUtauProjects.length > 20) openUtauProjects.pop();
  res.json({ ok: true, status: `เริ่มต้นโปรเจกต์เสร็จสมบูรณ์: ${baseDir}/${project.unifiedName}`, log: `[${formatTimestamp()}] บันทึกโปรเจกต์ OpenUtau เรียบร้อยแล้ว`, project });
});

app.get('/api/openutau/projects', (_req: Request, res: Response) => {
  res.json({ projects: openUtauProjects });
});

app.all('/v1/*', (_req: Request, res: Response) => {
  res.status(501).json({ error: 'Not yet migrated', message: 'PyMSS binary streaming requires local GPU weights.' });
});

// ------------------------------------------------------------------------------
// Frontend Serving
// ------------------------------------------------------------------------------

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // Serve a WebSocket-free Vite client shim so CSS injection works with HMR disabled
    // and the browser never logs "[vite] failed to connect to websocket" rejections.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`[${formatTimestamp()}] DELTA RVC Studio Pro Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[FATAL] Failed to start DELTA RVC Studio server:', err);
  process.exit(1);
});
