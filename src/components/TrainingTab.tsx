import React, { useEffect, useState } from 'react';
import { RefreshCw, Zap, Cpu, Database } from 'lucide-react';
import type { ExperimentInspection } from '../types';

interface TrainingTabProps {
  experiments: string[];
  hardwareInfo: string;
  defaultBatchSize: number;
  cpuThreads: number;
  onExperimentsChanged: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const TrainingTab: React.FC<TrainingTabProps> = ({
  experiments,
  hardwareInfo,
  defaultBatchSize,
  cpuThreads,
  onExperimentsChanged,
  onToast,
}) => {
  const [selectedExp, setSelectedExp] = useState(experiments[0] || 'DeltaTH');
  const [expName, setExpName] = useState(experiments[0] || 'NameAI');
  const [inspection, setInspection] = useState<ExperimentInspection | null>(null);

  const [sr2, setSr2] = useState<'32k' | '40k' | '48k'>('40k');
  const [ifF0, setIfF0] = useState(true);
  const [version, setVersion] = useState<'v1' | 'v2'>('v2');
  const [nThreads, setNThreads] = useState(Math.max(1, cpuThreads));

  // Step 1
  const [trainsetDir, setTrainsetDir] = useState('H:\\Data\\Thai_Singer_Dataset');
  const [spkId, setSpkId] = useState(0);
  const [info1, setInfo1] = useState('');

  // Step 2
  const [gpus, setGpus] = useState('0');
  const [f0Method, setF0Method] = useState<'pm' | 'harvest' | 'dio' | 'rmvpe' | 'rmvpe_gpu'>('rmvpe');
  const [gpusRmvpe, setGpusRmvpe] = useState('0-0');
  const [info2, setInfo2] = useState('');

  // Step 3
  const [saveEpoch, setSaveEpoch] = useState(40);
  const [totalEpoch, setTotalEpoch] = useState(200);
  const [batchSize, setBatchSize] = useState(defaultBatchSize);
  const [saveLatest, setSaveLatest] = useState<'Yes' | 'No'>('Yes');
  const [cacheGpu, setCacheGpu] = useState<'Yes' | 'No'>('Yes');
  const [saveEveryWeights, setSaveEveryWeights] = useState<'Yes' | 'No'>('Yes');
  const [pretrainedG, setPretrainedG] = useState('assets/pretrained_v2/f0G40k.pth');
  const [pretrainedD, setPretrainedD] = useState('assets/pretrained_v2/f0D40k.pth');
  const [info3, setInfo3] = useState('');
  const [busyAction, setBusyAction] = useState('');

  // Dynamically sync pretrained G/D paths just like Program.py change_sr2 / change_version19 / change_f0
  useEffect(() => {
    const pathStr = version === 'v1' ? '' : '_v2';
    const f0Str = ifF0 ? 'f0' : '';
    const effectiveSr = version === 'v1' && sr2 === '32k' ? '40k' : sr2;
    if (effectiveSr !== sr2) setSr2(effectiveSr);
    setPretrainedG(`assets/pretrained${pathStr}/${f0Str}G${effectiveSr}.pth`);
    setPretrainedD(`assets/pretrained${pathStr}/${f0Str}D${effectiveSr}.pth`);
  }, [sr2, ifF0, version]);

  const inspectExp = async (name: string) => {
    if (!name) return;
    try {
      const res = await fetch(`/api/training/experiments/${encodeURIComponent(name)}/inspect`);
      const data: ExperimentInspection = await res.json();
      setInspection(data);
      if (data.isReady) {
        setVersion(data.detectedVersion);
      }
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    if (selectedExp) {
      setExpName(selectedExp);
      inspectExp(selectedExp);
    }
  }, [selectedExp]);

  const runPreprocess = async () => {
    setBusyAction('preprocess');
    try {
      const res = await fetch('/api/training/preprocess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expName, trainsetDir, sr: sr2, nThreads }),
      });
      const data = await res.json();
      setInfo1(data.log || data.error || '');
      if (data.inspection) setInspection(data.inspection);
      await onExperimentsChanged();
      onToast(res.ok ? 'ประมวลผลชุดข้อมูลเสร็จสมบูรณ์ (Step 1)' : data.error || 'เกิดข้อผิดพลาด');
    } finally {
      setBusyAction('');
    }
  };

  const runExtract = async () => {
    setBusyAction('extract');
    try {
      const res = await fetch('/api/training/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expName, f0Method, ifF0, version }),
      });
      const data = await res.json();
      setInfo2(data.log || data.error || '');
      if (data.inspection) setInspection(data.inspection);
      onToast(res.ok ? 'สกัด F0 และ HuBERT Features สำเร็จ (Step 2)' : data.error || 'เกิดข้อผิดพลาด');
    } finally {
      setBusyAction('');
    }
  };

  const runTrain = async () => {
    setBusyAction('train');
    try {
      const res = await fetch('/api/training/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expName, sr: sr2, ifF0, version, totalEpoch, batchSize }),
      });
      const data = await res.json();
      setInfo3(data.log || data.error || '');
      await onExperimentsChanged();
      onToast(res.ok ? `ฝึกสอนโมเดล ${expName} สำเร็จ` : 'ฝึกสอนไม่สำเร็จ — ตรวจสอบ Dataset Audit');
    } finally {
      setBusyAction('');
    }
  };

  const runIndex = async () => {
    setBusyAction('index');
    try {
      const res = await fetch('/api/training/index', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expName, version }),
      });
      const data = await res.json();
      setInfo3(data.log || data.error || '');
      await onExperimentsChanged();
      onToast(res.ok ? 'สร้างดัชนี FAISS เสร็จสมบูรณ์' : 'ระงับการสร้างดัชนีเพื่อป้องกัน Phantom Index');
    } finally {
      setBusyAction('');
    }
  };

  const runOneClick = async () => {
    setBusyAction('oneclick');
    try {
      const res = await fetch('/api/training/one-click', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expName, trainsetDir, sr: sr2, ifF0, version, totalEpoch, f0Method }),
      });
      const data = await res.json();
      setInfo3(data.log || data.error || '');
      if (data.inspection) setInspection(data.inspection);
      await onExperimentsChanged();
      onToast(res.ok ? 'ฝึกสอนครบวงจร (One-Click Training) เสร็จสมบูรณ์' : 'ระงับ One-Click Training ตาม Failure Gate');
    } finally {
      setBusyAction('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-4">
        <h3 className="text-base font-bold text-white">
          ⚙️ ระบบฝึกสอนโมเดล RVC อัจฉริยะ (DELTA Zero-Defect Training Pipeline)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-8">
            <label className="mb-1 block text-sm">
              เลือกชุดการทดลองที่มีอยู่เดิมใน logs/ (Select Existing Experiment)
            </label>
            <select
              value={selectedExp}
              onChange={(e) => setSelectedExp(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            >
              {experiments.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <button
              type="button"
              onClick={async () => {
                await onExperimentsChanged();
                await inspectExp(expName);
                onToast('สแกนโฟลเดอร์ logs/ เรียบร้อยแล้ว');
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded border border-[#444444] bg-[#2D2D2D] px-3 py-2 text-sm hover:bg-[#3A3A3A] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              สแกนโฟลเดอร์ logs/ (Scan Experiments)
            </button>
          </div>
        </div>

        {/* Dataset Readiness Audit Card */}
        <div
          className={`rounded border p-3 text-xs whitespace-pre-line font-mono ${
            inspection?.isReady
              ? 'border-emerald-700/60 bg-emerald-950/30 text-emerald-200'
              : 'border-amber-700/60 bg-amber-950/30 text-amber-200'
          }`}
        >
          {inspection?.badge || '📊 เลือกรหัสการทดลองเพื่อตรวจสอบความพร้อมของข้อมูล'}
        </div>

        {/* Experiment Parameters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-1">
          <div>
            <label className="mb-1 block text-xs text-[#CCCCCC]">ชื่อการทดลอง (Experiment Name)</label>
            <input
              type="text"
              value={expName}
              onChange={(e) => setExpName(e.target.value)}
              onBlur={() => inspectExp(expName)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#CCCCCC]">Target Sample Rate</label>
            <div className="flex gap-3 pt-1.5 text-sm">
              {(version === 'v1' ? (['40k', '48k'] as const) : (['32k', '40k', '48k'] as const)).map((r) => (
                <label key={r} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" name="sr2" checked={sr2 === r} onChange={() => setSr2(r)} />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#CCCCCC]">Pitch Guidance (F0)?</label>
            <div className="flex gap-3 pt-1.5 text-sm">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="radio" name="if_f0" checked={ifF0} onChange={() => setIfF0(true)} />
                <span>True</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="radio" name="if_f0" checked={!ifF0} onChange={() => setIfF0(false)} />
                <span>False</span>
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#CCCCCC]">Model Version</label>
            <div className="flex gap-3 pt-1.5 text-sm">
              {(['v1', 'v2'] as const).map((v) => (
                <label key={v} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" name="ver19" checked={version === v} onChange={() => setVersion(v)} />
                  <span>{v}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#CCCCCC]">
              <label>CPU Threads</label>
              <span className="font-mono text-[#FF6644]">{nThreads}</span>
            </div>
            <input
              type="range"
              min={1}
              max={16}
              value={nThreads}
              onChange={(e) => setNThreads(Number(e.target.value))}
              className="w-full mt-2"
            />
          </div>
        </div>
      </div>

      {/* Step 1 */}
      <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-3">
        <h4 className="text-sm font-bold text-white">
          ขั้นตอนที่ 1: ประมวลผลและหั่นชุดข้อมูลเสียง (Step 1: Preprocess Dataset)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-7">
            <label className="mb-1 block text-xs text-[#CCCCCC]">โฟลเดอร์ชุดข้อมูลเสียงต้นฉบับ (Dataset Audio Directory)</label>
            <input
              type="text"
              value={trainsetDir}
              onChange={(e) => setTrainsetDir(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-[#CCCCCC]">Speaker ID: {spkId}</label>
            <input
              type="range"
              min={0}
              max={4}
              value={spkId}
              onChange={(e) => setSpkId(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="button"
              onClick={runPreprocess}
              disabled={busyAction !== ''}
              className="w-full rounded bg-[#CC2200] px-3 py-2 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-50 cursor-pointer"
            >
              ประมวลผลข้อมูล (Process Data)
            </button>
          </div>
        </div>
        {info1 && (
          <textarea
            readOnly
            rows={4}
            value={info1}
            className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-2.5 font-mono text-xs text-[#E5E5E5]"
          />
        )}
      </div>

      {/* Step 2 */}
      <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-3">
        <h4 className="text-sm font-bold text-white">
          ขั้นตอนที่ 2: สกัดระดับเสียงและคุณลักษณะเสียง (Step 2: Extract F0 &amp; HuBERT Features)
        </h4>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-4 space-y-2">
            <div>
              <label className="mb-1 block text-xs text-[#CCCCCC]">หมายเลข GPU (GPU IDs)</label>
              <input
                type="text"
                value={gpus}
                onChange={(e) => setGpus(e.target.value)}
                className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-1.5 text-sm"
              />
            </div>
            <div className="rounded border border-[#333333] bg-[#1A1A1A] p-2 text-xs text-[#BBBBBB]">
              {hardwareInfo}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2">
            <label className="block text-xs text-[#CCCCCC]">อัลกอริทึมสกัดระดับเสียง (Pitch Extraction Algorithm)</label>
            <div className="flex flex-wrap gap-3 text-xs">
              {(['pm', 'harvest', 'dio', 'rmvpe', 'rmvpe_gpu'] as const).map((m) => (
                <label key={m} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" name="f0method8" checked={f0Method === m} onChange={() => setF0Method(m)} />
                  <span>{m}</span>
                </label>
              ))}
            </div>
            {f0Method === 'rmvpe_gpu' && (
              <input
                type="text"
                value={gpusRmvpe}
                onChange={(e) => setGpusRmvpe(e.target.value)}
                placeholder="GPUs for RMVPE (e.g. 0-0)"
                className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-1.5 text-xs"
              />
            )}
          </div>

          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={runExtract}
              disabled={busyAction !== ''}
              className="w-full rounded bg-[#CC2200] px-3 py-2 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-50 cursor-pointer"
            >
              สกัดคุณลักษณะเสียง (Extract Features)
            </button>
          </div>
        </div>
        {info2 && (
          <textarea
            readOnly
            rows={4}
            value={info2}
            className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-2.5 font-mono text-xs text-[#E5E5E5]"
          />
        )}
      </div>

      {/* Step 3 */}
      <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-4">
        <h4 className="text-sm font-bold text-white">
          ขั้นตอนที่ 3: ฝึกสอนโมเดลและสร้างดัชนี (Step 3: Model Training &amp; Feature Indexing)
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <div className="flex justify-between text-xs">
              <label>Save Freq</label>
              <span className="font-mono text-[#FF6644]">{saveEpoch}</span>
            </div>
            <input type="range" min={1} max={50} value={saveEpoch} onChange={(e) => setSaveEpoch(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs">
              <label>Total Epochs</label>
              <span className="font-mono text-[#FF6644]">{totalEpoch}</span>
            </div>
            <input type="range" min={2} max={1000} value={totalEpoch} onChange={(e) => setTotalEpoch(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs">
              <label>Batch Size</label>
              <span className="font-mono text-[#FF6644]">{batchSize}</span>
            </div>
            <input type="range" min={1} max={40} value={batchSize} onChange={(e) => setBatchSize(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Save only latest?</label>
            <div className="flex gap-3 pt-1 text-xs">
              {(['Yes', 'No'] as const).map((v) => (
                <label key={v} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" name="saveLatest" checked={saveLatest === v} onChange={() => setSaveLatest(v)} />
                  <span>{v}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Cache to VRAM?</label>
            <div className="flex gap-3 pt-1 text-xs">
              {(['Yes', 'No'] as const).map((v) => (
                <label key={v} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" name="cacheGpu" checked={cacheGpu === v} onChange={() => setCacheGpu(v)} />
                  <span>{v}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC]">Save weights?</label>
            <div className="flex gap-3 pt-1 text-xs">
              {(['Yes', 'No'] as const).map((v) => (
                <label key={v} className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="saveEveryWeights"
                    checked={saveEveryWeights === v}
                    onChange={() => setSaveEveryWeights(v)}
                  />
                  <span>{v}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-[#CCCCCC]">โมเดลพื้นฐาน G (Pretrained G)</label>
            <input
              type="text"
              value={pretrainedG}
              onChange={(e) => setPretrainedG(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-1.5 text-xs font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#CCCCCC]">โมเดลพื้นฐาน D (Pretrained D)</label>
            <input
              type="text"
              value={pretrainedD}
              onChange={(e) => setPretrainedD(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-1.5 text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={runTrain}
            disabled={busyAction !== ''}
            className="inline-flex items-center justify-center gap-2 rounded border border-[#444444] bg-[#2D2D2D] px-3 py-2.5 text-sm font-medium text-[#F0F0F0] hover:bg-[#3A3A3A] disabled:opacity-50 cursor-pointer"
          >
            <Cpu className="h-4 w-4" />
            เริ่มฝึกสอนโมเดล (Train Model Only)
          </button>
          <button
            type="button"
            onClick={runIndex}
            disabled={busyAction !== ''}
            className="inline-flex items-center justify-center gap-2 rounded border border-[#444444] bg-[#2D2D2D] px-3 py-2.5 text-sm font-medium text-[#F0F0F0] hover:bg-[#3A3A3A] disabled:opacity-50 cursor-pointer"
          >
            <Database className="h-4 w-4" />
            สร้างดัชนีคุณลักษณะ (Build Feature Index Only)
          </button>
          <button
            type="button"
            onClick={runOneClick}
            disabled={busyAction !== ''}
            className="inline-flex items-center justify-center gap-2 rounded bg-[#CC2200] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-50 cursor-pointer"
          >
            <Zap className="h-4 w-4" />
            ฝึกสอนอัตโนมัติครบวงจร (One-Click Training)
          </button>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">สถานะการทำงาน (Operation Log)</label>
          <textarea
            readOnly
            rows={8}
            value={info3}
            placeholder="บันทึกการฝึกสอนโมเดลและการสร้างดัชนี FAISS จะแสดงที่นี่..."
            className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-3 font-mono text-xs text-[#E5E5E5]"
          />
        </div>
      </div>
    </div>
  );
};
