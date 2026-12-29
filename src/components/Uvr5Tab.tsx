import React, { useRef, useState } from 'react';
import { Sliders, Upload, Play } from 'lucide-react';

interface Uvr5TabProps {
  uvr5Models: string[];
  onToast: (msg: string) => void;
}

export const Uvr5Tab: React.FC<Uvr5TabProps> = ({ uvr5Models, onToast }) => {
  const [inputDir, setInputDir] = useState('C:\\Users\\Desktop\\todo-songs');
  const [selectedModel, setSelectedModel] = useState(uvr5Models[0] || 'HP2_all_vocals');
  const [vocalDir, setVocalDir] = useState('opt');
  const [insDir, setInsDir] = useState('opt');
  const [agg, setAgg] = useState(10);
  const [format0, setFormat0] = useState<'wav' | 'flac' | 'mp3' | 'm4a'>('flac');
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [log, setLog] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSeparate = async () => {
    setIsRunning(true);
    try {
      const res = await fetch('/api/uvr5/separate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelName: selectedModel,
          inputDir,
          fileNames,
          vocalDir,
          insDir,
          agg,
          format0,
        }),
      });
      const data = await res.json();
      setLog(data.log || data.error || '');
      onToast(res.ok ? 'แยกเสียง UVR5 / PyMSS เสร็จสมบูรณ์' : data.error || 'แยกเสียงไม่สำเร็จ');
    } catch (err) {
      setLog(`❌ [ERR] ${String(err)}`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="rounded border border-[#333333] bg-[#242424] p-5 space-y-5">
      <div className="flex items-center gap-2 text-sm text-[#CCCCCC]">
        <Sliders className="h-4 w-4 text-[#CC2200]" />
        <span>
          ระบบแยกเสียงร้องและเสียงดนตรี พร้อมเครื่องมือลบเสียงสะท้อน (Vocal/Instrument separation using UVR5 &amp; PyMSS RoFormer)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              โฟลเดอร์เสียงต้นฉบับ (Input Audio Directory)
            </label>
            <input
              type="text"
              value={inputDir}
              onChange={(e) => setInputDir(e.target.value)}
              placeholder="C:\Users\Desktop\todo-songs"
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              หรือ อัปโหลดไฟล์เสียง (Or Upload Audio Files)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="audio/*,.wav,.flac,.mp3,.ogg,.m4a"
              onChange={(e) => {
                const list = Array.from(e.target.files || []).map((f) => f.name);
                setFileNames(list);
                if (list.length > 0) onToast(`เลือกไฟล์แยกเสียง ${list.length} ไฟล์`);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded border border-dashed border-[#555555] bg-[#1A1A1A] px-4 py-8 text-center text-sm text-[#BBBBBB] hover:border-[#CC2200] cursor-pointer"
            >
              <Upload className="mx-auto mb-2 h-5 w-5 text-[#CC2200]" />
              {fileNames.length > 0
                ? `เลือกแล้ว ${fileNames.length} ไฟล์: ${fileNames.join(', ')}`
                : 'คลิกเพื่อเลือกไฟล์เสียง (.wav, .flac, .mp3, .m4a)'}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              เลือกโมเดล (Select Model — UVR5 / BS-RoFormer / Mel-Band RoFormer)
            </label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm text-[#F0F0F0] focus:border-[#CC2200] focus:outline-none"
            >
              {uvr5Models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-sm">
              <label>ความดุดันในการสกัดเสียง (Aggressiveness)</label>
              <span className="font-mono text-[#FF6644]">{agg}</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={agg}
              onChange={(e) => setAgg(Number(e.target.value))}
              className="w-full mt-1"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm">โฟลเดอร์สำหรับเสียงหลัก (Output Vocal Directory)</label>
              <input
                type="text"
                value={vocalDir}
                onChange={(e) => setVocalDir(e.target.value)}
                className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm">โฟลเดอร์สำหรับเสียงดนตรี (Output Instrument Directory)</label>
              <input
                type="text"
                value={insDir}
                onChange={(e) => setInsDir(e.target.value)}
                className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm">รูปแบบไฟล์ (Export Format)</label>
            <div className="flex gap-4 text-sm">
              {(['wav', 'flac', 'mp3', 'm4a'] as const).map((fmt) => (
                <label key={fmt} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="uvr_format"
                    checked={format0 === fmt}
                    onChange={() => setFormat0(fmt)}
                  />
                  <span className="uppercase">{fmt}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSeparate}
        disabled={isRunning}
        className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#CC2200] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] disabled:opacity-50 cursor-pointer"
      >
        <Play className="h-4 w-4" />
        {isRunning ? 'กำลังแยกเสียง...' : 'เริ่มการแยกเสียง (Start Separation)'}
      </button>

      <div>
        <label className="mb-1.5 block text-sm font-medium">สถานะการทำงาน (Operation Log)</label>
        <textarea
          readOnly
          rows={7}
          value={log}
          placeholder="บันทึกผลการแยกเสียงจะแสดงที่นี่..."
          className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-3 font-mono text-xs text-[#E5E5E5]"
        />
      </div>
    </div>
  );
};
