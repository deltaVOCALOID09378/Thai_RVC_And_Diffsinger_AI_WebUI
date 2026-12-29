import React, { useState } from 'react';
import { Layers, FileEdit, PackageOpen, Share2 } from 'lucide-react';

interface CkptTabProps {
  onModelsChanged: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const CkptTab: React.FC<CkptTabProps> = ({ onModelsChanged, onToast }) => {
  // Merge state
  const [ckptA, setCkptA] = useState('assets/weights/DeltaTH_v2_40k.pth');
  const [ckptB, setCkptB] = useState('assets/weights/ThaiStandard_v2_48k.pth');
  const [alphaA, setAlphaA] = useState(0.5);
  const [srMerge, setSrMerge] = useState<'40k' | '48k'>('40k');
  const [ifF0Merge, setIfF0Merge] = useState<'Yes' | 'No'>('Yes');
  const [mergeInfo, setMergeInfo] = useState('');
  const [mergeSaveName, setMergeSaveName] = useState('DeltaTH_Merged');
  const [mergeVer, setMergeVer] = useState<'v1' | 'v2'>('v2');
  const [mergeLog, setMergeLog] = useState('');

  // Modify state
  const [modPath, setModPath] = useState('assets/weights/DeltaTH_v2_40k.pth');
  const [modInfo, setModInfo] = useState('Updated Thai Tone-Preserving RVC Metadata');
  const [modSaveName, setModSaveName] = useState('');
  const [modLog, setModLog] = useState('');

  // Extract state
  const [extPath, setExtPath] = useState('logs/DeltaTH/G_23333.pth');
  const [extSaveName, setExtSaveName] = useState('Model_Deploy.pth');
  const [extSr, setExtSr] = useState<'32k' | '40k' | '48k'>('40k');
  const [extF0, setExtF0] = useState<'1' | '0'>('1');
  const [extVer, setExtVer] = useState<'v1' | 'v2'>('v2');
  const [extLog, setExtLog] = useState('');

  const handleMerge = async () => {
    const res = await fetch('/api/ckpt/merge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ckptA,
        ckptB,
        alphaA,
        sr: srMerge,
        ifF0: ifF0Merge,
        info: mergeInfo,
        saveName: mergeSaveName,
        version: mergeVer,
      }),
    });
    const data = await res.json();
    setMergeLog(data.log || data.error || '');
    if (res.ok) {
      await onModelsChanged();
      onToast('ผสานโมเดลเสร็จสมบูรณ์ (Model Merged)');
    }
  };

  const handleModify = async () => {
    const res = await fetch('/api/ckpt/modify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ckptPath: modPath, info: modInfo, newName: modSaveName }),
    });
    const data = await res.json();
    setModLog(data.log || data.error || '');
    if (res.ok) {
      await onModelsChanged();
      onToast('บันทึกข้อมูลโมเดลเรียบร้อยแล้ว');
    }
  };

  const handleExtract = async () => {
    const res = await fetch('/api/ckpt/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ckptPath: extPath, saveName: extSaveName, sr: extSr, ifF0: extF0, version: extVer }),
    });
    const data = await res.json();
    setExtLog(data.log || data.error || '');
    if (res.ok) {
      await onModelsChanged();
      onToast('ดึงโมเดลย่อยเสร็จสมบูรณ์');
    }
  };

  return (
    <div className="space-y-5">
      {/* Merge Models */}
      <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-4">
        <h4 className="flex items-center gap-2 text-sm font-bold text-white">
          <Layers className="h-4 w-4 text-[#CC2200]" />
          การผสานโมเดล (Model Fusion / Merging)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label className="mb-1 block text-xs text-[#CCCCCC]">เส้นทางโมเดล A (Model A Path)</label>
            <input
              type="text"
              value={ckptA}
              onChange={(e) => setCkptA(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-5">
            <label className="mb-1 block text-xs text-[#CCCCCC]">เส้นทางโมเดล B (Model B Path)</label>
            <input
              type="text"
              value={ckptB}
              onChange={(e) => setCkptB(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <div className="flex justify-between text-xs">
              <label>Weight A</label>
              <span className="font-mono text-[#FF6644]">{alphaA.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={alphaA}
              onChange={(e) => setAlphaA(Number(e.target.value))}
              className="w-full mt-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs text-[#CCCCCC] mb-1">Sample Rate</label>
            <div className="flex gap-3 text-sm">
              {(['40k', '48k'] as const).map((r) => (
                <label key={r} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" name="srMerge" checked={srMerge === r} onChange={() => setSrMerge(r)} />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC] mb-1">Pitch Guidance?</label>
            <div className="flex gap-3 text-sm">
              {(['Yes', 'No'] as const).map((v) => (
                <label key={v} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" name="ifF0Merge" checked={ifF0Merge === v} onChange={() => setIfF0Merge(v)} />
                  <span>{v}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC] mb-1">Version</label>
            <div className="flex gap-3 text-sm">
              {(['v1', 'v2'] as const).map((v) => (
                <label key={v} className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" name="mergeVer" checked={mergeVer === v} onChange={() => setMergeVer(v)} />
                  <span>{v}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC] mb-1">ชื่อบันทึกไฟล์ (Save Name)</label>
            <input
              type="text"
              value={mergeSaveName}
              onChange={(e) => setMergeSaveName(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#CCCCCC] mb-1">ข้อมูลโมเดล (Model Info)</label>
            <input
              type="text"
              value={mergeInfo}
              onChange={(e) => setMergeInfo(e.target.value)}
              placeholder="Optional note"
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-2.5 py-1.5 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <button
            type="button"
            onClick={handleMerge}
            className="rounded bg-[#CC2200] px-4 py-2 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
          >
            ผสานโมเดล (Merge Models)
          </button>
          <input
            readOnly
            value={mergeLog}
            placeholder="สถานะการผสานโมเดล..."
            className="flex-1 w-full rounded border border-[#3F3F3F] bg-[#141414] px-3 py-2 font-mono text-xs text-[#E5E5E5]"
          />
        </div>
      </div>

      {/* Modify Model Info */}
      <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-3">
        <h4 className="flex items-center gap-2 text-sm font-bold text-white">
          <FileEdit className="h-4 w-4 text-[#CC2200]" />
          แก้ไขข้อมูลโมเดล (Modify Model Information)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label className="mb-1 block text-xs text-[#CCCCCC]">เส้นทางไฟล์โมเดล (Model Path)</label>
            <input
              type="text"
              value={modPath}
              onChange={(e) => setModPath(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-4">
            <label className="mb-1 block text-xs text-[#CCCCCC]">ข้อมูลที่ต้องการปรับปรุง (Info to modify)</label>
            <input
              type="text"
              value={modInfo}
              onChange={(e) => setModInfo(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-xs text-[#CCCCCC]">ชื่อไฟล์ใหม่ (New File Name)</label>
            <input
              type="text"
              value={modSaveName}
              onChange={(e) => setModSaveName(e.target.value)}
              placeholder="ปล่อยว่างเพื่อใช้ชื่อเดิม"
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <button
            type="button"
            onClick={handleModify}
            className="rounded bg-[#CC2200] px-4 py-2 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
          >
            บันทึกการแก้ไข (Modify &amp; Save)
          </button>
          <input
            readOnly
            value={modLog}
            placeholder="สถานะ..."
            className="flex-1 w-full rounded border border-[#3F3F3F] bg-[#141414] px-3 py-2 font-mono text-xs text-[#E5E5E5]"
          />
        </div>
      </div>

      {/* Extract Small Model */}
      <div className="rounded border border-[#333333] bg-[#242424] p-4 space-y-3">
        <h4 className="flex items-center gap-2 text-sm font-bold text-white">
          <PackageOpen className="h-4 w-4 text-[#CC2200]" />
          การดึงโมเดลย่อยเพื่อนำไปใช้งาน (Extract Small Model)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="mb-1 block text-xs text-[#CCCCCC]">เส้นทางโมเดลหลัก (Large Model Path)</label>
            <input
              type="text"
              value={extPath}
              onChange={(e) => setExtPath(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-xs text-[#CCCCCC]">ชื่อบันทึกไฟล์ (Save Name)</label>
            <input
              type="text"
              value={extSaveName}
              onChange={(e) => setExtSaveName(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-[#CCCCCC]">Sample Rate</label>
            <select
              value={extSr}
              onChange={(e) => setExtSr(e.target.value as '32k' | '40k' | '48k')}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-2 py-2 text-sm"
            >
              <option value="32k">32k</option>
              <option value="40k">40k</option>
              <option value="48k">48k</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="mb-1 block text-xs text-[#CCCCCC]">F0</label>
            <select
              value={extF0}
              onChange={(e) => setExtF0(e.target.value as '1' | '0')}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-2 py-2 text-sm"
            >
              <option value="1">1</option>
              <option value="0">0</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-[#CCCCCC]">Version</label>
            <select
              value={extVer}
              onChange={(e) => setExtVer(e.target.value as 'v1' | 'v2')}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-2 py-2 text-sm"
            >
              <option value="v1">v1</option>
              <option value="v2">v2</option>
            </select>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <button
            type="button"
            onClick={handleExtract}
            className="rounded bg-[#CC2200] px-4 py-2 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
          >
            ดึงโมเดล (Extract)
          </button>
          <input
            readOnly
            value={extLog}
            placeholder="สถานะ..."
            className="flex-1 w-full rounded border border-[#3F3F3F] bg-[#141414] px-3 py-2 font-mono text-xs text-[#E5E5E5]"
          />
        </div>
      </div>
    </div>
  );
};

interface OnnxTabProps {
  onToast: (msg: string) => void;
}

export const OnnxTab: React.FC<OnnxTabProps> = ({ onToast }) => {
  const [ckptDir, setCkptDir] = useState('assets/weights/DeltaTH_v2_40k.pth');
  const [onnxDir, setOnnxDir] = useState('assets/onnx_exports');
  const [status, setStatus] = useState('');

  const handleExport = async () => {
    const res = await fetch('/api/onnx/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ckptDir, onnxDir }),
    });
    const data = await res.json();
    setStatus(data.status || data.error || '');
    onToast(res.ok ? 'ส่งออก ONNX เสร็จสมบูรณ์' : data.error || 'ส่งออกไม่สำเร็จ');
  };

  return (
    <div className="rounded border border-[#333333] bg-[#242424] p-5 space-y-4">
      <h3 className="flex items-center gap-2 text-base font-bold text-white">
        <Share2 className="h-4 w-4 text-[#CC2200]" />
        ส่งออกโมเดล ONNX (ONNX Export)
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="mb-1.5 block text-sm">เส้นทางโมเดล RVC (RVC Model Path)</label>
          <input
            type="text"
            value={ckptDir}
            onChange={(e) => setCkptDir(e.target.value)}
            className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm">เส้นทางส่งออก ONNX (ONNX Output Path)</label>
          <input
            type="text"
            value={onnxDir}
            onChange={(e) => setOnnxDir(e.target.value)}
            className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleExport}
        className="rounded bg-[#CC2200] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
      >
        ส่งออกโมเดล (Export ONNX Model)
      </button>

      {status && (
        <div className="rounded border border-[#3F3F3F] bg-[#141414] p-3 font-mono text-xs text-[#E5E5E5]">
          {status}
        </div>
      )}
    </div>
  );
};
