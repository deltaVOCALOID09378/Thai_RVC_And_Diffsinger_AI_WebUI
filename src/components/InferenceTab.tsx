import React, { useRef, useState } from 'react';
import { RefreshCw, Trash2, Play, Square, Upload, Volume2, Download } from 'lucide-react';
import type { VoiceModel } from '../types';

interface InferenceTabProps {
  models: VoiceModel[];
  indices: string[];
  activeModel: string;
  onSelectModel: (sid: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onClearVram: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const InferenceTab: React.FC<InferenceTabProps> = ({
  models,
  indices,
  activeModel,
  onSelectModel,
  onRefresh,
  onClearVram,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'single' | 'batch'>('single');
  const [speakerId, setSpeakerId] = useState(0);

  // Single inference state (defaults match Program.py)
  const [vcTransform0, setVcTransform0] = useState(0);
  const [inputAudio0, setInputAudio0] = useState('H:\\Export to UTAU\\Test.wav');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedAudioDataUrl, setUploadedAudioDataUrl] = useState('');
  const [fileIndex1, setFileIndex1] = useState('');
  const [fileIndex2, setFileIndex2] = useState(indices[0] || '');
  const [f0Method0, setF0Method0] = useState<'pm' | 'harvest' | 'crepe' | 'rmvpe'>('rmvpe');
  const [resampleSr0, setResampleSr0] = useState(0);
  const [rmsMixRate0, setRmsMixRate0] = useState(0.25);
  const [protect0, setProtect0] = useState(0.45);
  const [filterRadius0, setFilterRadius0] = useState(1);
  const [indexRate1, setIndexRate1] = useState(0.75);
  const [singleLog, setSingleLog] = useState('');
  const [outputAudioUrl, setOutputAudioUrl] = useState('');
  const [outputFileName, setOutputFileName] = useState('converted.wav');
  const [isSingleRunning, setIsSingleRunning] = useState(false);

  // Batch inference state (defaults match Program.py)
  const [vcTransform1, setVcTransform1] = useState(0);
  const [optInput, setOptInput] = useState('H:\\Render file to UTAU\\Singer\\TH');
  const [dirInput, setDirInput] = useState('H:\\Export to UTAU\\TH');
  const [fileIndex3, setFileIndex3] = useState('');
  const [fileIndex4, setFileIndex4] = useState(indices[0] || '');
  const [f0Method1, setF0Method1] = useState<'pm' | 'harvest' | 'crepe' | 'rmvpe'>('rmvpe');
  const [format1, setFormat1] = useState<'wav' | 'flac' | 'mp3' | 'm4a'>('wav');
  const [resampleSr1, setResampleSr1] = useState(0);
  const [rmsMixRate1, setRmsMixRate1] = useState(0.25);
  const [protect1, setProtect1] = useState(0.45);
  const [filterRadius1, setFilterRadius1] = useState(1);
  const [indexRate2, setIndexRate2] = useState(0.75);
  const [batchFiles, setBatchFiles] = useState<string[]>([]);
  const [batchLog, setBatchLog] = useState('');
  const [isBatchRunning, setIsBatchRunning] = useState(false);

  const singleFileInputRef = useRef<HTMLInputElement>(null);
  const batchFileInputRef = useRef<HTMLInputElement>(null);

  const selectedModelMeta = models.find((m) => m.name === activeModel);

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    setInputAudio0(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedAudioDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    onToast(`โหลดไฟล์เสียง: ${file.name}`);
  };

  const handleBatchFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const list = Array.from(files).map((f) => f.name);
    setBatchFiles(list);
    onToast(`เลือกไฟล์แบบชุดแล้ว ${list.length} ไฟล์`);
  };

  const handleSingleRender = async () => {
    setIsSingleRunning(true);
    try {
      const res = await fetch('/api/inference/single', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sid: activeModel,
          speakerId,
          inputAudio: inputAudio0,
          uploadedFileName,
          uploadedAudioDataUrl,
          vcTransform: vcTransform0,
          f0Method: f0Method0,
          fileIndex1,
          fileIndex2,
          indexRate: indexRate1,
          filterRadius: filterRadius0,
          resampleSr: resampleSr0,
          rmsMixRate: rmsMixRate0,
          protect: protect0,
        }),
      });
      const data = await res.json();
      setSingleLog(data.log || data.error || '');
      if (res.ok && data.audioDataUrl) {
        setOutputAudioUrl(data.audioDataUrl);
        setOutputFileName(data.outputFileName || 'converted.wav');
        onToast('ประมวลผลไฟล์เดี่ยวเสร็จสมบูรณ์ (Single Render Complete)');
      } else {
        onToast(data.error || 'เกิดข้อผิดพลาดในการประมวลผล');
      }
    } catch (err) {
      setSingleLog(`❌ [ERR] เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ: ${String(err)}`);
    } finally {
      setIsSingleRunning(false);
    }
  };

  const handleBatchRender = async () => {
    setIsBatchRunning(true);
    try {
      const res = await fetch('/api/inference/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sid: activeModel,
          dirInput,
          optInput,
          fileNames: batchFiles,
          vcTransform: vcTransform1,
          f0Method: f0Method1,
          fileIndex: fileIndex3,
          fileIndex2: fileIndex4,
          indexRate: indexRate2,
          filterRadius: filterRadius1,
          resampleSr: resampleSr1,
          rmsMixRate: rmsMixRate1,
          protect: protect1,
          format1,
        }),
      });
      const data = await res.json();
      setBatchLog(data.log || data.error || '');
      if (res.ok) {
        onToast(`เรนเดอร์แบบชุดสำเร็จ ${data.renderedCount} ไฟล์ (ข้ามเดิม ${data.alreadyDoneCount} ไฟล์)`);
      } else {
        onToast(data.error || 'เกิดข้อผิดพลาดในการเรนเดอร์แบบชุด');
      }
    } catch (err) {
      setBatchLog(`❌ [ERR] เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ: ${String(err)}`);
    } finally {
      setIsBatchRunning(false);
    }
  };

  const handleCancelBatch = async () => {
    const res = await fetch('/api/inference/cancel', { method: 'POST' });
    const data = await res.json();
    setBatchLog(data.log || '');
    setIsBatchRunning(false);
    onToast('ยกเลิกคำสั่งเรนเดอร์แล้ว (Render Cancelled)');
  };

  return (
    <div className="space-y-5">
      {/* Model Selector Header */}
      <div className="rounded border border-[#333333] bg-[#242424] p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 items-end">
          <div className="md:col-span-6">
            <label className="mb-1.5 block text-sm font-medium text-[#F0F0F0]">
              เลือกเสียงเป้าหมาย (Select Target Voice)
            </label>
            <select
              value={activeModel}
              onChange={(e) => onSelectModel(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
            >
              <option value="">-- ไม่เลือกโมเดล (Unload Model) --</option>
              {models.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name} ({m.version.toUpperCase()} / {m.sampleRate})
                </option>
              ))}
            </select>
            {selectedModelMeta && (
              <p className="mt-1 text-xs text-[#A8A8A8]">{selectedModelMeta.info}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-[#F0F0F0]">
              Speaker ID: {speakerId}
            </label>
            <input
              type="number"
              min={0}
              max={Math.max(0, (selectedModelMeta?.speakers || 1) - 1)}
              value={speakerId}
              onChange={(e) => setSpeakerId(Number(e.target.value) || 0)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4 flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded bg-[#CC2200] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              รีเฟรช (Refresh)
            </button>
            <button
              type="button"
              onClick={onClearVram}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded border border-[#444444] bg-[#2D2D2D] px-3 py-2 text-sm font-medium text-[#F0F0F0] transition hover:bg-[#3A3A3A] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Clear VRAM
            </button>
          </div>
        </div>
      </div>

      {/* Sub-tabs: Single vs Batch */}
      <div className="flex border-b border-[#333333] gap-2">
        <button
          type="button"
          onClick={() => setSubTab('single')}
          className={`px-4 py-2 text-sm font-semibold transition border-b-2 cursor-pointer ${
            subTab === 'single'
              ? 'border-[#CC2200] text-white bg-[#242424]'
              : 'border-transparent text-[#A8A8A8] hover:text-white'
          }`}
        >
          การประมวลผลไฟล์เดี่ยว (Single File Processing)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('batch')}
          className={`px-4 py-2 text-sm font-semibold transition border-b-2 cursor-pointer ${
            subTab === 'batch'
              ? 'border-[#CC2200] text-white bg-[#242424]'
              : 'border-transparent text-[#A8A8A8] hover:text-white'
          }`}
        >
          การประมวลผลแบบชุด (Batch Processing — Smart Resume)
        </button>
      </div>

      {subTab === 'single' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 rounded border border-[#333333] bg-[#242424] p-4">
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm text-[#F0F0F0]">
                  ปรับระดับเสียง (Pitch Shifting: Semitones, +12 Octave Up, -12 Down)
                </label>
                <input
                  type="number"
                  value={vcTransform0}
                  onChange={(e) => setVcTransform0(Number(e.target.value))}
                  className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm text-[#F0F0F0]">
                  เส้นทางไฟล์เสียงต้นฉบับ (Source Audio Path / Upload)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputAudio0}
                    onChange={(e) => setInputAudio0(e.target.value)}
                    placeholder="H:\Export to UTAU\Test.wav"
                    className="flex-1 rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
                  />
                  <input
                    ref={singleFileInputRef}
                    type="file"
                    accept="audio/*,.wav,.flac,.mp3,.ogg,.m4a"
                    onChange={handleAudioUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => singleFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded border border-[#444444] bg-[#2D2D2D] px-3 py-2 text-sm text-[#F0F0F0] hover:bg-[#3A3A3A] cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    เลือกไฟล์
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm text-[#F0F0F0]">
                  เส้นทางไฟล์ดัชนี (Feature Index Path — ปล่อยว่างเพื่อเลือกอัตโนมัติ)
                </label>
                <input
                  type="text"
                  value={fileIndex1}
                  onChange={(e) => setFileIndex1(e.target.value)}
                  placeholder="logs/DeltaTH/added_IVF512_Flat_nprobe_1_DeltaTH_v2.index"
                  className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm text-[#F0F0F0]">
                  เลือกไฟล์ดัชนีอัตโนมัติ (Auto-Select Index Path)
                </label>
                <select
                  value={fileIndex2}
                  onChange={(e) => setFileIndex2(e.target.value)}
                  className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
                >
                  <option value="">-- ไม่ใช้ไฟล์ดัชนี --</option>
                  {indices.map((idx) => (
                    <option key={idx} value={idx}>
                      {idx}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-[#F0F0F0]">
                  อัลกอริทึมวิเคราะห์ระดับเสียง (Pitch Extraction Algorithm)
                </label>
                <div className="flex flex-wrap gap-3">
                  {(['pm', 'harvest', 'crepe', 'rmvpe'] as const).map((method) => (
                    <label key={method} className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="f0method0"
                        checked={f0Method0 === method}
                        onChange={() => setF0Method0(method)}
                      />
                      <span className="uppercase">{method}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm">
                  <label>ปรับอัตราสุ่มตัวอย่างซ้ำ (Resampling Rate, 0 = Off)</label>
                  <span className="font-mono text-[#FF6644]">{resampleSr0}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48000}
                  step={1000}
                  value={resampleSr0}
                  onChange={(e) => setResampleSr0(Number(e.target.value))}
                  className="w-full mt-1"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm">
                  <label>ความเข้มข้นของการผสานระดับเสียง (Volume Envelope Mix Rate)</label>
                  <span className="font-mono text-[#FF6644]">{rmsMixRate0.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={rmsMixRate0}
                  onChange={(e) => setRmsMixRate0(Number(e.target.value))}
                  className="w-full mt-1"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm">
                  <label>การปกป้องพยัญชนะและเสียงหายใจ (Breath Protection, 0.5 = Off)</label>
                  <span className="font-mono text-[#FF6644]">{protect0.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.01}
                  value={protect0}
                  onChange={(e) => setProtect0(Number(e.target.value))}
                  className="w-full mt-1"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm">
                  <label>รัศมีตัวกรองเสียงรบกวน (Median Filter Radius)</label>
                  <span className="font-mono text-[#FF6644]">{filterRadius0}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={7}
                  step={1}
                  value={filterRadius0}
                  onChange={(e) => setFilterRadius0(Number(e.target.value))}
                  className="w-full mt-1"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm">
                  <label>สัดส่วนการใช้อิทธิพลดัชนี (Index Influence Ratio)</label>
                  <span className="font-mono text-[#FF6644]">{indexRate1.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={indexRate1}
                  onChange={(e) => setIndexRate1(Number(e.target.value))}
                  className="w-full mt-1"
                />
              </div>
            </div>
          </div>

          <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-4">
            <button
              type="button"
              onClick={handleSingleRender}
              disabled={isSingleRunning}
              className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#CC2200] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              {isSingleRunning ? 'กำลังประมวลผล... (Rendering...)' : 'เริ่มประมวลผล (Start Rendering)'}
            </button>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#F0F0F0]">
                  สถานะการดำเนินการ (Operation Log & Status)
                </label>
                <textarea
                  readOnly
                  rows={7}
                  value={singleLog}
                  placeholder="ผลการเรนเดอร์จะแสดงที่นี่..."
                  className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-3 font-mono text-xs text-[#E5E5E5]"
                />
              </div>

              <div className="flex flex-col justify-between rounded border border-[#3F3F3F] bg-[#1A1A1A] p-4">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#F0F0F0]">
                    <Volume2 className="h-4 w-4 text-[#CC2200]" />
                    ผลลัพธ์เสียงที่สมบูรณ์แบบ (Output Audio)
                  </div>
                  {outputAudioUrl ? (
                    <audio controls src={outputAudioUrl} className="w-full mt-2" />
                  ) : (
                    <div className="mt-4 rounded border border-dashed border-[#3F3F3F] p-6 text-center text-xs text-[#888888]">
                      ยังไม่มีผลลัพธ์เสียง กด "เริ่มประมวลผล (Start Rendering)" เพื่อสร้างเสียงตัวอย่าง
                    </div>
                  )}
                </div>
                {outputAudioUrl && (
                  <a
                    href={outputAudioUrl}
                    download={outputFileName}
                    className="mt-3 inline-flex items-center justify-center gap-2 rounded border border-[#444444] bg-[#2D2D2D] px-3 py-2 text-xs font-medium text-[#F0F0F0] hover:bg-[#3A3A3A]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    ดาวน์โหลด {outputFileName}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-4">
            <p className="text-xs text-[#CCCCCC]">
              นำเข้าโฟลเดอร์ไฟล์เสียง หรือ อัปโหลดแบบหลายไฟล์ พร้อมระบบ <strong>Smart Batch Resume</strong> ข้ามไฟล์ที่เสร็จแล้วอัตโนมัติ (ทดสอบกดรันซ้ำในโฟลเดอร์ปลายทางเดิมเพื่อดูการข้ามไฟล์ที่เสร็จแล้ว)
            </p>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm">ปรับระดับเสียง (Pitch Shifting)</label>
                  <input
                    type="number"
                    value={vcTransform1}
                    onChange={(e) => setVcTransform1(Number(e.target.value))}
                    className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm">เส้นทางโฟลเดอร์ต้นฉบับ (Source Directory Path)</label>
                  <input
                    type="text"
                    value={dirInput}
                    onChange={(e) => setDirInput(e.target.value)}
                    className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm">ไดเรกทอรีส่งออก (Output Directory)</label>
                  <input
                    type="text"
                    value={optInput}
                    onChange={(e) => setOptInput(e.target.value)}
                    className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm">เส้นทางไฟล์ดัชนี (Feature Index Path)</label>
                  <input
                    type="text"
                    value={fileIndex3}
                    onChange={(e) => setFileIndex3(e.target.value)}
                    placeholder="ปล่อยว่างเพื่อใช้ Auto-Select"
                    className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm">เลือกไฟล์ดัชนีอัตโนมัติ (Auto-Select Index)</label>
                  <select
                    value={fileIndex4}
                    onChange={(e) => setFileIndex4(e.target.value)}
                    className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
                  >
                    <option value="">-- ไม่ใช้ไฟล์ดัชนี --</option>
                    {indices.map((idx) => (
                      <option key={idx} value={idx}>
                        {idx}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-sm">Pitch Algorithm</label>
                    <div className="flex flex-wrap gap-2.5 text-xs">
                      {(['pm', 'harvest', 'crepe', 'rmvpe'] as const).map((m) => (
                        <label key={m} className="inline-flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio"
                            name="f0method1"
                            checked={f0Method1 === m}
                            onChange={() => setF0Method1(m)}
                          />
                          <span className="uppercase">{m}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm">รูปแบบไฟล์ปลายทาง (Format)</label>
                    <div className="flex flex-wrap gap-2.5 text-xs">
                      {(['wav', 'flac', 'mp3', 'm4a'] as const).map((fmt) => (
                        <label key={fmt} className="inline-flex items-center gap-1 cursor-pointer">
                          <input
                            type="radio"
                            name="format1"
                            checked={format1 === fmt}
                            onChange={() => setFormat1(fmt)}
                          />
                          <span className="uppercase">{fmt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm">
                    <label>Resampling Rate</label>
                    <span className="font-mono text-[#FF6644]">{resampleSr1}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48000}
                    step={1000}
                    value={resampleSr1}
                    onChange={(e) => setResampleSr1(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm">
                    <label>Volume Envelope Mix Rate</label>
                    <span className="font-mono text-[#FF6644]">{rmsMixRate1.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={rmsMixRate1}
                    onChange={(e) => setRmsMixRate1(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm">
                    <label>Breath Protection</label>
                    <span className="font-mono text-[#FF6644]">{protect1.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.5}
                    step={0.01}
                    value={protect1}
                    onChange={(e) => setProtect1(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm">
                    <label>Median Filter Radius</label>
                    <span className="font-mono text-[#FF6644]">{filterRadius1}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={7}
                    step={1}
                    value={filterRadius1}
                    onChange={(e) => setFilterRadius1(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-sm">
                    <label>Index Influence Ratio</label>
                    <span className="font-mono text-[#FF6644]">{indexRate2.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={indexRate2}
                    onChange={(e) => setIndexRate2(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="pt-2">
                  <input
                    ref={batchFileInputRef}
                    type="file"
                    multiple
                    accept="audio/*,.wav,.flac,.mp3,.ogg,.m4a"
                    onChange={handleBatchFilesChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => batchFileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded border border-dashed border-[#555555] bg-[#1A1A1A] px-3 py-2.5 text-xs text-[#CCCCCC] hover:border-[#CC2200] cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    {batchFiles.length > 0
                      ? `เลือกไฟล์แล้ว ${batchFiles.length} ไฟล์ (คลิกเพื่อเปลี่ยน)`
                      : 'หรือ อัปโหลดไฟล์เสียงหลายไฟล์ (Or Upload Multiple Files)'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handleBatchRender}
                disabled={isBatchRunning}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded bg-[#CC2200] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-50 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                ตรวจสอบสถานะ / เริ่มประมวลผลชุด (Check Status / Start Batch Render)
              </button>
              <button
                type="button"
                onClick={handleCancelBatch}
                className="inline-flex items-center justify-center gap-2 rounded border border-[#444444] bg-[#2D2D2D] px-4 py-2.5 text-sm font-medium text-[#F0F0F0] hover:bg-[#3A3A3A] cursor-pointer"
              >
                <Square className="h-4 w-4" />
                ยกเลิกคำสั่ง (Cancel Render)
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                ตรวจสอบการทำงานแบบเรียลไทม์ (Real-time Status Tracking)
              </label>
              <textarea
                readOnly
                rows={9}
                value={batchLog}
                placeholder="สถานะ Smart Batch Resume จะแสดงที่นี่..."
                className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-3 font-mono text-xs text-[#E5E5E5]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
