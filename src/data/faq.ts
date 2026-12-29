export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const THAI_RVC_KPIS = [
  { metric: 'ความถูกต้องของวรรณยุกต์ (Tone Accuracy)', target: '≥ 95%' },
  { metric: 'คะแนนความเป็นธรรมชาติ (MOS - Naturalness)', target: '≥ 4.0 / 5.0' },
  { metric: 'ความคล้ายอัตลักษณ์เสียง (Speaker Similarity)', target: '≥ 85% (Cosine Similarity)' },
  { metric: 'Real-time Factor (RTF) ตอน Inference', target: '≤ 0.3 (เร็วกว่าเสียงจริง 3 เท่า)' },
  { metric: 'Word Error Rate หลังแปลงเสียง (ASR Cross-Check)', target: 'เพิ่มขึ้นไม่เกิน 5%' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'q1',
    question: 'Q1: FFmpeg error / UTF-8 error ระหว่างประมวลผลเสียง',
    answer:
      'มักเกิดจากเส้นทางไฟล์ (Audio Path) ที่มีช่องว่างหรืออักขระพิเศษ เช่น วงเล็บ () หรืออักขระที่ไม่รองรับใน filelist.txt แนะนำให้จัดเก็บไฟล์เสียงในโฟลเดอร์ที่เป็นภาษาอังกฤษและไม่มีช่องว่าง',
  },
  {
    id: 'q2',
    question: 'Q2: ไม่พบไฟล์ดัชนี (.index) หลังการกด One-Click Training',
    answer:
      'ระบบ DELTA Zero-Defect Training Pipeline มีระบบตรวจสอบความล้มเหลว (Strict Failure Gate) เพื่อป้องกันการสร้างดัชนีหลอก (Phantom Index) หากโมเดลฝึกไม่สำเร็จ ให้ตรวจสอบสถานะใน Operation Log แล้วกด "สร้างดัชนีคุณลักษณะ (Build Feature Index Only)" ซ้ำหลังจาก Step 3a เสร็จสมบูรณ์',
  },
  {
    id: 'q3',
    question: 'Q3: ไม่พบโมเดลใหม่ในหน้า Inference หลังฝึกสอนเสร็จ',
    answer:
      'กดปุ่ม "รีเฟรชข้อมูลเสียงและดัชนี (Refresh Voice & Index Data)" ในแท็บการอนุมานโมเดล โมเดลสำหรับใช้งานจริงต้องอยู่ใน assets/weights/ ไม่ใช่ไฟล์ checkpoint ขนาดใหญ่ใน logs/',
  },
  {
    id: 'q4',
    question: 'Q4: การแชร์โมเดลและการดึงโมเดลย่อย (Extract Small Model)',
    answer:
      'ไฟล์ใน logs/experiment_name/ เป็น checkpoint สำหรับฝึกต่อ หากต้องการแชร์หรือนำไปแปลงเสียง ให้ใช้แท็บ "การจัดการจุดตรวจสอบ (CKPT Processing) → ดึงโมเดลย่อย" เพื่อสร้างไฟล์ .pth ขนาดเล็ก (~55-60MB) พร้อมแชร์คู่กับไฟล์ added_*.index',
  },
  {
    id: 'q5',
    question: 'Q5: ควรตั้งค่า Index Rate เท่าไรสำหรับเสียงภาษาไทย?',
    answer:
      'Index Rate ช่วยลดปัญหา Timbre Leakage (เนื้อเสียงเดิมรั่ว) ค่า 0.75 เป็นค่าเริ่มต้นที่สมดุลสำหรับภาษาไทย หากชุดข้อมูลฝึกสะอาดและมีคุณภาพสูงสามารถปรับเพิ่มเข้าใกล้ 0.85–1.0 ได้ แต่หากเสียงต้นฉบับฝึกมี noise ควรลดลงมาที่ 0.3–0.5',
  },
  {
    id: 'q6',
    question: 'Q6: ควรใช้จำนวนรอบ (Total Epochs) และความยาวชุดข้อมูลเท่าไร?',
    answer:
      'แนะนำชุดข้อมูลเสียงคุณภาพสูงความยาว 10–50 นาที และฝึกที่ 200 Epochs (สำหรับเสียงที่มี noise สูง 20–30 Epochs ก็เพียงพอ) ควรเลือกใช้ F0 Algorithm แบบ RMVPE เพื่อรักษาวรรณยุกต์ไทยทั้ง 5 เสียงให้แม่นยำที่สุด',
  },
  {
    id: 'q7',
    question: 'Q7: ปัญหา CUDA Out of Memory / VRAM เต็ม',
    answer:
      'ลดขนาด Batch Size ต่อ GPU ลง (ต่ำสุดที่ 1), ลดจำนวน CPU Threads และกดปุ่ม "คืนค่าหน่วยความจำ VRAM (Clear VRAM)" หลังจบงานทุกครั้ง',
  },
  {
    id: 'q8',
    question: 'Q8: ความแตกต่างระหว่างโหมด AI Studio Web Runtime และ Local GPU Runtime',
    answer:
      'สภาพแวดล้อม AI Studio รันบน Node.js 22 (พอร์ต 3000) จึงจำลองการทำงานของ PyTorch/CUDA/FAISS ด้วยระบบสถานะในหน่วยความจำ (In-Memory Engine) เพื่อทดสอบ UI, Smart Batch Resume, Training Pipeline Audit และสร้างไฟล์ OpenUtau Voicebank ได้ทันที สำหรับการรัน Neural Inference จริงบน GPU ให้ใช้งานบนเครื่อง Local ที่มี PyTorch + CUDA/DirectML',
  },
];
