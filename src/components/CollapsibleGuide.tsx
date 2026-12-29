// ==============================================================================
// File: src/components/CollapsibleGuide.tsx | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Description: Completely hide-away instructional drawer for each Studio tab.
// ==============================================================================

import React from 'react';
import { BookOpen, EyeOff } from 'lucide-react';
import { TAB_GUIDES } from '../data/legalAndTools';

interface CollapsibleGuideProps {
  tabId: string;
  isCollapsed: boolean;
  onToggle: () => void;
}

export const CollapsibleGuide: React.FC<CollapsibleGuideProps> = ({
  tabId,
  isCollapsed,
  onToggle,
}) => {
  const guide = TAB_GUIDES[tabId];
  if (!guide || isCollapsed) {
    // When collapsed, completely disappears from the workspace canvas;
    // users reopen it from the compact top-bar guide button.
    return null;
  }

  return (
    <section
      aria-label={guide.title}
      className="mb-5 rounded border border-[#333333] bg-[#222222] p-4 transition-all duration-150"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#2E2E2E] pb-3">
        <div className="flex items-start gap-2.5">
          <BookOpen className="h-4 w-4 text-[#CC2200] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-[#F0F0F0]">{guide.title}</h2>
            <p className="mt-0.5 text-xs text-[#A8A8A8]">{guide.summary}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#3D3D3D] bg-[#1A1A1A] px-2.5 py-1.5 text-xs font-medium text-[#CCCCCC] transition hover:border-[#CC2200] hover:text-white cursor-pointer"
          title="พับเก็บข้อความอธิบายให้มิดชิด (สามารถเปิดดูใหม่ได้ที่แถบด้านบน)"
        >
          <EyeOff className="h-3.5 w-3.5" />
          พับเก็บให้มิดชิด
        </button>
      </div>

      <ol className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 text-xs text-[#D4D4D4] list-decimal pl-5">
        {guide.steps.map((step, idx) => (
          <li key={idx} className="leading-relaxed">
            {step}
          </li>
        ))}
      </ol>

      <div className="mt-3 border-t border-[#2E2E2E] pt-2.5 text-xs text-[#B0B0B0]">
        <span className="font-semibold text-[#FF5533]">คำแนะนำ DELTA SYNTH:</span> {guide.tip}
      </div>
    </section>
  );
};
