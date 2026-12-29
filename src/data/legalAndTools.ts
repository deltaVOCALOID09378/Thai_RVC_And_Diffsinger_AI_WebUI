// ==============================================================================
// File: src/data/legalAndTools.ts | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Description: Full bilingual Terms of Use, Credits, Prohibited Uses,
//              International Copyright & IP Law Penalties, and Collapsible Guide copy.
// ==============================================================================

export const PROJECT_CREDITS = [
  {
    name: 'DELTA SYNTH (ปฎิภัทร วงศ์ใหญ่ / Delta)',
    role: 'ผู้พัฒนาหลักและเจ้าของสถาปัตยกรรม Thai RVC Studio, OpenUtau Pipeline & Corporate UI',
    license: 'DELTA SYNTH Terms & Attribution Required (#DELTASYNTH)',
  },
  {
    name: 'RVC-Project (Retrieval-based Voice Conversion)',
    role: 'แกนประมวลผล RVC v1/v2, VITS Decoder, HuBERT/ContentVec & FAISS Index Engine',
    license: 'MIT License',
  },
  {
    name: 'iPlug2 & RVCRealtimeVST Contributors',
    role: 'ปลั๊กอินเสียงเรียลไทม์ C++ VST2/VST3 และระบบ Shared Memory IPC',
    license: 'iPlug2 / MIT & Apache-2.0 (Roboto Font)',
  },
  {
    name: 'PyMSS, BS-RoFormer, Mel-Band RoFormer & UVR5 Community',
    role: 'ระบบแยกเสียงร้อง ดนตรี ลบเสียงสะท้อน และฟื้นฟูคุณภาพเสียง',
    license: 'MIT / Open-Source Research Licenses',
  },
  {
    name: 'OpenUtau & DiffSinger Open-Source Ecosystem',
    role: 'มาตรฐานโครงสร้าง Voicebank (English Arpasing, Thai VCCV, JPN VCV)',
    license: 'MIT / Apache-2.0',
  },
];

export const PROJECT_RULES = [
  'ติดแฮชแท็กและให้เครดิต #DELTASYNTH รวมถึงเจ้าของโมเดลเสียงต้นฉบับทุกครั้งเมื่อเผยแพร่ผลงาน',
  'ใช้งานเฉพาะกับไฟล์เสียงและคลังเสียงที่คุณเป็นเจ้าของลิขสิทธิ์หรือได้รับอนุญาตเป็นลายลักษณ์อักษรแล้วเท่านั้น',
  'สำรองข้อมูลโปรเจกต์และการตั้งค่าผ่านระบบ Cloud Backup หรือ Local Export อย่างสม่ำเสมอเพื่อป้องกันข้อมูลสูญหาย',
  'คงข้อความลิขสิทธิ์ (License) และรายชื่อผู้พัฒนาต้นฉบับไว้ครบถ้วนเมื่อนำไปศึกษาหรือพัฒนาต่อยอด',
];

export const PROHIBITED_ACTS = [
  'ห้ามปลอมแปลงเสียง (Voice Impersonation / Deepfake) ของบุคคลจริง ศิลปิน นักพากย์ หรือผู้มีชื่อเสียงโดยไม่ได้รับความยินยอมโดยเด็ดขาด',
  'ห้ามนำโปรแกรมไปใช้ในการหลอกลวง ฉ้อโกง หมิ่นประมาท สร้างข่าวปลอม คุกคาม หรือกระทำการผิดกฎหมายทุกประเภท',
  'ห้ามนำเสียงหรือโมเดลไปผลิตเนื้อหาขยะคุณภาพต่ำ (AI Slop) หรือสแปมที่ทำลายคุณค่าทางศิลปะและอุตสาหกรรมเสียง',
  'ห้ามดัดแปลง แก้ไข นำไปจำหน่าย หรือใช้ในเชิงพาณิชย์โดยไม่ได้รับอนุญาตจากเจ้าของสิทธิ์เสียงและผู้พัฒนา',
  'ห้ามลบ แก้ไข หรือแอบอ้างเครดิตของผู้พัฒนาต้นฉบับและเจ้าของคลังเสียงว่าเป็นผลงานของตนเอง',
];

export const INTERNATIONAL_IP_PENALTIES = [
  {
    law: 'อนุสัญญากรุงเบิร์น (Berne Convention) และ WIPO Copyright Treaty (WCT)',
    scope: 'คุ้มครองงานศิลปะ ดนตรี เสียงร้อง และซอฟต์แวร์แบบอัตโนมัติในกว่า 180 ประเทศภาคีทั่วโลก',
    penalty: 'ผู้ละเมิดต้องรับผิดชดใช้ค่าเสียหายทางแพ่งตามมูลค่าความเสียหายจริง ถูกสั่งระงับการเผยแพร่และทำลายไฟล์ละเมิดลิขสิทธิ์ทันทีทั่วโลก',
  },
  {
    law: 'ความตกลงว่าด้วยสิทธิในทรัพย์สินทางปัญญาที่เกี่ยวกับการค้า (WTO TRIPS Agreement — ข้อ 61)',
    scope: 'กำหนดมาตรฐานบังคับให้ประเทศสมาชิกบังคับใช้โทษทางอาญากับการละเมิดลิขสิทธิ์และทรัพย์สินทางปัญญาในระดับพาณิชย์',
    penalty: 'มีโทษทั้งจำคุกและ/หรือปรับเป็นเงินในอัตราสูง พร้อมมาตรการยึดและทำลายอุปกรณ์หรือไฟล์ที่ใช้กระทำความผิด',
  },
  {
    law: 'พ.ร.บ. ลิขสิทธิ์ พ.ศ. 2537 (และฉบับแก้ไขเพิ่มเติม — ประเทศไทย)',
    scope: 'คุ้มครองงานดนตรีกรรม สิ่งบันทึกเสียง โปรแกรมคอมพิวเตอร์ และสิทธิของนักแสดง (Performers’ Rights)',
    penalty: 'ละเมิดทั่วไป: ปรับ 20,000 – 200,000 บาท · เพื่อการค้า: จำคุก 6 เดือน – 4 ปี หรือปรับ 100,000 – 800,000 บาท หรือทั้งจำทั้งปรับ',
  },
  {
    law: 'Digital Millennium Copyright Act (DMCA — สหรัฐอเมริกา / แพลตฟอร์มสากล YouTube, GitHub, Spotify)',
    scope: 'คุ้มครองงานเสียง ดนตรี และทรัพย์สินทางปัญญาบนแพลตฟอร์มออนไลน์สากล',
    penalty: 'ถูกยื่น Takedown ลบผลงานและระงับบัญชีถาวร พร้อมความรับผิดค่าเสียหายตามกฎหมาย (Statutory Damages) สูงสุดถึง $150,000 USD ต่อผลงานเมื่อจงใจละเมิด',
  },
];

export interface TabGuideContent {
  title: string;
  summary: string;
  steps: string[];
  tip: string;
}

export const TAB_GUIDES: Record<string, TabGuideContent> = {
  inference: {
    title: 'คู่มือการอนุมานและแปลงเสียง (Model Inference Guide)',
    summary: 'แปลงไฟล์เสียงเดี่ยวหรือแปลงคลังเสียงแบบชุดด้วยระบบ Smart Batch Resume ที่ข้ามไฟล์เดิมอัตโนมัติ',
    steps: [
      'เลือกโมเดลเสียงเป้าหมาย (.pth) ด้านบน หากต้องการเปลี่ยนโมเดลใหม่ให้กดปุ่ม รีเฟรช (Refresh)',
      'ปรับ Pitch Shifting (+12 สูงขึ้น 1 ออกเทฟ / -12 ต่ำลง) และเลือกอัลกอริทึม RMVPE เพื่อรักษาวรรณยุกต์ไทย',
      'ตั้งค่า Index Influence Ratio ที่ 0.75 และ Breath Protection ที่ 0.45 สำหรับเสียงพูด/ร้องภาษาไทยที่คมชัด',
      'กด "เริ่มประมวลผล" เพื่อฟังผลลัพธ์และดาวน์โหลด หรือสลับไปโหมด Batch เพื่อสานต่องานเดิมได้ทันที',
    ],
    tip: 'กด Clear VRAM หลังจบงานหนักทุกครั้งเพื่อคืนหน่วยความจำให้การ์ดจอ',
  },
  uvr5: {
    title: 'คู่มือแยกเสียงร้องและลบเสียงสะท้อน (UVR5 & RoFormer Guide)',
    summary: 'เตรียมไฟล์เสียงร้องสะอาดไร้ดนตรีและไร้เสียงก้องก่อนนำไปแปลงเสียงหรือฝึกโมเดล RVC',
    steps: [
      'เลือกโฟลเดอร์ต้นฉบับหรืออัปโหลดไฟล์เพลง (.wav, .flac, .mp3, .m4a)',
      'เลือกโมเดล BS-RoFormer หรือ HP5 สำหรับแยกเสียงร้องหลัก และใช้ dereverb / DeEcho เพื่อลดเสียงก้องห้อง',
      'กำหนดโฟลเดอร์ปลายทางแยกฝั่งเสียงร้อง (Vocal) และเสียงดนตรี (Instrument) แล้วกดเริ่มการแยกเสียง',
    ],
    tip: 'แนะนำส่งออกเป็น FLAC หรือ WAV เพื่อรักษาความละเอียดเต็มที่ก่อนเข้าขั้นตอนฝึกโมเดล',
  },
  training: {
    title: 'คู่มือฝึกสอนโมเดล RVC แบบ Zero-Defect (Training Guide)',
    summary: 'ระบบตรวจจับไฟล์สมบูรณ์อัตโนมัติและล็อก Failure Gate ป้องกันการสร้างดัชนีหลอก (Phantom Index)',
    steps: [
      'เลือกชุดการทดลองเดิมใน logs/ หรือพิมพ์ชื่อใหม่แล้วตรวจสอบการ์ด Dataset Audit',
      'Step 1: ประมวลผลและหั่นไฟล์เสียงต้นฉบับลง 0_gt_wavs (แนะนำ 40k หรือ 48k, v2)',
      'Step 2: สกัดระดับเสียงด้วย RMVPE และสกัดคุณลักษณะ HuBERT 768-dim',
      'Step 3: กดฝึกสอนโมเดลและสร้างดัชนี FAISS หรือใช้ปุ่ม One-Click Training เพื่อทำครบทุกขั้นตอนต่อเนื่อง',
    ],
    tip: 'สำหรับภาษาไทยควรใช้เสียงสะอาด 10–50 นาที และฝึกที่ 200 Epochs ด้วย RMVPE',
  },
  ckpt: {
    title: 'คู่มือจัดการไฟล์ Checkpoint (CKPT Processing Guide)',
    summary: 'ผสานเนื้อเสียง 2 โมเดล แก้ไข Metadata หรือดึงไฟล์โมเดลขนาดเล็ก (~55MB) สำหรับแจกจ่ายใช้งานจริง',
    steps: [
      'Model Fusion: ระบุโมเดล A และ B พร้อมสัดส่วน Weight A เพื่อสร้างเนื้อเสียงผสมใหม่',
      'Modify Info: อัปเดตคำอธิบายหรือบันทึกเวอร์ชันลงในไฟล์ .pth โดยไม่กระทบน้ำหนักโมเดล',
      'Extract Small Model: แปลงไฟล์ G_*.pth ขนาดใหญ่จาก logs/ ให้เป็นไฟล์ขนาดเล็กพร้อมรันในแท็บ Inference',
    ],
    tip: 'ไฟล์สำหรับแชร์ให้ผู้อื่นควรมาจากขั้นตอน Extract Small Model คู่กับไฟล์ added_*.index',
  },
  onnx: {
    title: 'คู่มือส่งออกโมเดล ONNX (ONNX Export Guide)',
    summary: 'แปลงโมเดล PyTorch (.pth) เป็นรูปแบบ ONNX สำหรับรันบนเอนจินข้ามแพลตฟอร์มความเร็วสูง',
    steps: [
      'ระบุเส้นทางไฟล์โมเดล RVC (.pth) ที่ผ่านการดึงโมเดลย่อยแล้ว',
      'ระบุโฟลเดอร์หรือชื่อไฟล์ .onnx ปลายทางแล้วกดปุ่มส่งออกโมเดล',
    ],
    tip: 'ตรวจสอบให้แน่ใจว่าไฟล์ต้นทางมีข้อมูล Sample Rate และเวอร์ชันครบถ้วนก่อนส่งออก',
  },
  openutau: {
    title: 'คู่มือสร้างคลังเสียง OpenUtau Voicebank Studio',
    summary: 'สร้างโครงสร้างโฟลเดอร์ตัวละครพร้อมไฟล์ readme.txt, character.yaml, character.txt และ oto.ini อัตโนมัติ',
    steps: [
      'กรอกชื่อนักร้องและเลือกรูปแบบภาษา (EN Arpasing / TH VCCV / JP VCV)',
      'อัปโหลดภาพ Icon.png และภาพเต็มตัว Full.png พร้อมตรวจทานเทมเพลตข้อตกลง DELTA SYNTH',
      'กดบันทึกเพื่อสร้างโปรเจกต์ หรือกดดาวน์โหลดแต่ละไฟล์แยกเพื่อนำไปวางในโฟลเดอร์ OpenUtau ทันที',
    ],
    tip: 'ชื่อโฟลเดอร์จะถูกจัดรูปแบบอัตโนมัติเป็น <SingerName>_<Lang> เพื่อความเป็นระเบียบ',
  },
  bridge: {
    title: 'คู่มือสะพานเชื่อม Python ↔ C++ Realtime VST Bridge',
    summary: 'ตรวจสอบและปรับแต่งการสื่อสาร Shared Memory (0x50564352) ระหว่างปลั๊กอิน C++ VST กับ Python Worker',
    steps: [
      'ตรวจสอบสถานะการจับคู่สัญญา IPC (ipc_protocol.json ↔ IpcProtocol.hpp ↔ rvc_worker.py)',
      'ปรับค่า Sample Rate, Block Time (ms) และ SOLA Crossfade เพื่อคำนวณ Latency จริง',
      'กดปุ่ม "ทดสอบ Handshake Python ↔ C++" เพื่อยืนยันความพร้อมของพาร์ธและ Byte Offsets ทุกช่อง',
    ],
    tip: 'ฝั่ง C++ รองรับการค้นหาโฟลเดอร์รากและ runtime\\python.exe อัตโนมัติ ไม่ต้องตั้งพาร์ธตายตัวอีกต่อไป',
  },
  downloads: {
    title: 'คู่มือศูนย์ดาวน์โหลดเครื่องมือและโมเดล (Tool Download Center)',
    summary: 'จัดการและยืนยันการดาวน์โหลดไฟล์เครื่องมือฐาน โมเดล F0/HuBERT และชุดแยกเสียงทั้งหมดในจุดเดียว',
    steps: [
      'ติ๊กเลือกรายการเครื่องมือที่ต้องการติดตั้งหรืออัปเดต',
      'กดปุ่มยืนยันการดาวน์โหลดและรอระบบตรวจสอบความสมบูรณ์ SHA-256 จนครบ 100%',
      'สถานะการดาวน์โหลดจะถูกซิงก์เก็บไว้ในบัญชี Cloud Firestore ของคุณอัตโนมัติ',
    ],
    tip: 'คุณสามารถกลับมาตรวจสอบหรือดาวน์โหลดแพ็กเกจเสริมเพิ่มได้ตลอดเวลาจากหน้านี้',
  },
  settings: {
    title: 'คู่มือตั้งค่าบัญชีและแบ็คอัพคลาวด์ (Account & Cloud Backup Guide)',
    summary: 'จัดการการล็อกอิน (Gmail / GitHub / Microsoft) สำรองข้อมูลการทำงานขึ้น Firestore และตั้งค่าการพับเก็บคู่มือ',
    steps: [
      'เชื่อมต่อหรือสลับบัญชีผู้ใช้งานเพื่อเปิดใช้งาน Cloud Backup อัตโนมัติ',
      'กด "สำรองข้อมูลทันที (Backup Now)" เพื่อบันทึกสแนปช็อตค่าโมเดล Inference และ Bridge Settings',
      'กด "กู้คืน (Restore)" จากรายการสแนปช็อตใดก็ได้ หรือส่งออกไฟล์ JSON สำรองไว้ในเครื่อง',
    ],
    tip: 'หากต้องการใช้งาน GitHub หรือ Microsoft Login บนโปรเจกต์ Firebase ของคุณ ให้เปิดสวิตช์ Provider นั้นใน Firebase Console → Authentication',
  },
};
