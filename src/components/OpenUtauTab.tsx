import React, { useEffect, useState } from 'react';
import { Save, Download, Image as ImageIcon } from 'lucide-react';
import type { OpenUtauProject } from '../types';

interface OpenUtauTabProps {
  onToast: (msg: string) => void;
}

export const OpenUtauTab: React.FC<OpenUtauTabProps> = ({ onToast }) => {
  const [singerName, setSingerName] = useState('Singer');
  const [langMode, setLangMode] = useState('2. TH');
  const [baseOutDir, setBaseOutDir] = useState('H:\\Render file to UTAU');
  const [iconPreview, setIconPreview] = useState('');
  const [fullPreview, setFullPreview] = useState('');

  const [readmeTxt, setReadmeTxt] = useState('');
  const [charYaml, setCharYaml] = useState('');
  const [charTxt, setCharTxt] = useState('');
  const [projStatus, setProjStatus] = useState('');
  const [savedProjects, setSavedProjects] = useState<OpenUtauProject[]>([]);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const res = await fetch('/api/openutau/templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ singerName, langMode }),
        });
        const data = await res.json();
        setReadmeTxt(data.readme || '');
        setCharYaml(data.characterYaml || '');
        setCharTxt(data.characterTxt || '');
      } catch {
        // ignore transient network error
      }
    };
    loadTemplates();
  }, [singerName, langMode]);

  useEffect(() => {
    fetch('/api/openutau/projects')
      .then((r) => r.json())
      .then((d) => setSavedProjects(d.projects || []))
      .catch(() => {});
  }, []);

  const handleImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<string>>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProject = async () => {
    const res = await fetch('/api/openutau/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseDir: baseOutDir,
        singerName,
        langMode,
        readme: readmeTxt,
        characterYaml: charYaml,
        characterTxt: charTxt,
        hasIcon: Boolean(iconPreview),
        hasFullPortrait: Boolean(fullPreview),
      }),
    });
    const data = await res.json();
    setProjStatus(`${data.status}\n${data.log}`);
    if (res.ok && data.project) {
      setSavedProjects((prev) => [data.project, ...prev]);
      onToast(`สร้างโปรเจกต์ OpenUtau ${data.project.unifiedName} สำเร็จ`);
    }
  };

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="rounded border border-[#333333] bg-[#242424] p-5 space-y-5">
        <h3 className="text-base font-bold text-white">
          กระบวนการที่ 1: จัดการรายละเอียดของตัวละคร OpenUtau (Character Setup) 🟢
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3">
            <label className="mb-1 block text-sm">ชื่อนักร้อง / ตัวละคร (Character Name)</label>
            <input
              type="text"
              value={singerName}
              onChange={(e) => setSingerName(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-sm">ภาษาและรูปแบบคลังเสียง (Format)</label>
            <select
              value={langMode}
              onChange={(e) => setLangMode(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            >
              <option value="1. EN">1. EN (English Arpasing)</option>
              <option value="2. TH">2. TH (Thai VCCV)</option>
              <option value="3. JP">3. JP (JPN VCV)</option>
            </select>
          </div>
          <div className="md:col-span-6">
            <label className="mb-1 block text-sm">โฟลเดอร์สำหรับส่งออก (Root Export Directory)</label>
            <input
              type="text"
              value={baseOutDir}
              onChange={(e) => setBaseOutDir(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#1A1A1A] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded border border-[#3F3F3F] bg-[#1A1A1A] p-3">
            <label className="mb-2 flex items-center gap-2 text-xs font-medium text-[#CCCCCC]">
              <ImageIcon className="h-4 w-4 text-[#CC2200]" />
              ไอคอนตัวละคร (Picture/Icon.png)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleImagePick(e, setIconPreview)}
              className="block w-full text-xs text-[#AAAAAA] file:mr-3 file:rounded file:border-0 file:bg-[#2D2D2D] file:px-3 file:py-1.5 file:text-xs file:text-white"
            />
            {iconPreview && (
              <img src={iconPreview} alt="Icon preview" className="mt-3 h-24 w-24 rounded object-cover border border-[#333333]" />
            )}
          </div>

          <div className="rounded border border-[#3F3F3F] bg-[#1A1A1A] p-3">
            <label className="mb-2 flex items-center gap-2 text-xs font-medium text-[#CCCCCC]">
              <ImageIcon className="h-4 w-4 text-[#CC2200]" />
              ภาพตัวละครเต็มตัว (Picture/Full.png)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleImagePick(e, setFullPreview)}
              className="block w-full text-xs text-[#AAAAAA] file:mr-3 file:rounded file:border-0 file:bg-[#2D2D2D] file:px-3 file:py-1.5 file:text-xs file:text-white"
            />
            {fullPreview && (
              <img src={fullPreview} alt="Full portrait preview" className="mt-3 h-24 w-24 rounded object-cover border border-[#333333]" />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-[#CCCCCC]">เนื้อหา readme.txt</label>
              <button
                type="button"
                onClick={() => downloadTextFile('readme.txt', readmeTxt)}
                className="inline-flex items-center gap-1 text-xs text-[#FF6644] hover:underline cursor-pointer"
              >
                <Download className="h-3 w-3" /> ดาวน์โหลด
              </button>
            </div>
            <textarea
              rows={8}
              value={readmeTxt}
              onChange={(e) => setReadmeTxt(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-2.5 font-mono text-xs text-[#E5E5E5]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-[#CCCCCC]">เนื้อหา character.yaml</label>
              <button
                type="button"
                onClick={() => downloadTextFile('character.yaml', charYaml)}
                className="inline-flex items-center gap-1 text-xs text-[#FF6644] hover:underline cursor-pointer"
              >
                <Download className="h-3 w-3" /> ดาวน์โหลด
              </button>
            </div>
            <textarea
              rows={8}
              value={charYaml}
              onChange={(e) => setCharYaml(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-2.5 font-mono text-xs text-[#E5E5E5]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-[#CCCCCC]">เนื้อหา character.txt</label>
              <button
                type="button"
                onClick={() => downloadTextFile('character.txt', charTxt)}
                className="inline-flex items-center gap-1 text-xs text-[#FF6644] hover:underline cursor-pointer"
              >
                <Download className="h-3 w-3" /> ดาวน์โหลด
              </button>
            </div>
            <textarea
              rows={8}
              value={charTxt}
              onChange={(e) => setCharTxt(e.target.value)}
              className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-2.5 font-mono text-xs text-[#E5E5E5]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveProject}
          className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#CC2200] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
        >
          <Save className="h-4 w-4" />
          บันทึกและสร้างโฟลเดอร์โปรเจกต์ (Initialize Project)
        </button>

        {projStatus && (
          <textarea
            readOnly
            rows={3}
            value={projStatus}
            className="w-full rounded border border-[#3F3F3F] bg-[#141414] p-2.5 font-mono text-xs text-emerald-300"
          />
        )}
      </div>

      {savedProjects.length > 0 && (
        <div className="rounded border border-[#333333] bg-[#242424] p-4">
          <h4 className="mb-3 text-sm font-bold text-white">โปรเจกต์ที่สร้างในเซสชันนี้ (Initialized Projects)</h4>
          <div className="space-y-2">
            {savedProjects.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#333333] bg-[#1A1A1A] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{p.unifiedName}</span>
                  <span className="ml-2 text-[#AAAAAA]">
                    ({p.languageMode}) → {p.baseDir}/{p.unifiedName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => downloadTextFile(`${p.unifiedName}_oto.ini`, p.otoIni)}
                  className="inline-flex items-center gap-1 rounded border border-[#444444] bg-[#2D2D2D] px-2.5 py-1 text-xs hover:bg-[#3A3A3A] cursor-pointer"
                >
                  <Download className="h-3 w-3" /> oto.ini
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
