// ==============================================================================
// File: src/components/ErrorBoundary.tsx | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Description: Application Error Boundary with structured FirestoreErrorInfo support.
// ==============================================================================

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { FirestoreErrorInfo } from '../lib/firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  firestoreInfo: FirestoreErrorInfo | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      firestoreInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let parsed: FirestoreErrorInfo | null = null;
    try {
      const candidate = JSON.parse(error.message);
      if (candidate && typeof candidate === 'object' && 'operationType' in candidate) {
        parsed = candidate as FirestoreErrorInfo;
      }
    } catch {
      parsed = null;
    }

    return {
      hasError: true,
      message: parsed ? parsed.error : error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิดในระบบ',
      firestoreInfo: parsed,
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '', firestoreInfo: null });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#1A1A1A] text-[#F0F0F0] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded border border-[#333333] bg-[#222222] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#CC2200] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">
                ระบบตรวจพบข้อผิดพลาด (DELTA Studio Error Recovery)
              </h2>
              <p className="text-xs text-[#B0B0B0] leading-relaxed">
                {this.state.firestoreInfo
                  ? 'ไม่สามารถเข้าถึงหรือซิงก์ข้อมูล Cloud Firestore ได้ กรุณาตรวจสอบสถานะการยืนยันบัญชีและสิทธิ์ใน Security Rules'
                  : 'เกิดข้อผิดพลาดระหว่างการแสดงผล คุณสามารถรีเซ็ตหน้าจอเพื่อทำงานต่อได้ทันที'}
              </p>
            </div>
          </div>

          <div className="rounded border border-[#333333] bg-[#161616] p-3 font-mono text-xs text-[#D4D4D4] break-words">
            <div>{this.state.message}</div>
            {this.state.firestoreInfo && (
              <div className="mt-2 pt-2 border-t border-[#2A2A2A] text-[#9A9A9A]">
                Operation: {this.state.firestoreInfo.operationType} · Path:{' '}
                {this.state.firestoreInfo.path || 'unknown'}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 rounded bg-[#CC2200] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#FF4422] active:bg-[#991100] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ลองใหม่อีกครั้ง (Recover Studio)
            </button>
          </div>
        </div>
      </div>
    );
  }
}
