# DELTA RVC Studio — Unified Smart AI Voice Studio

**Made And Checked By DELTA SYNTH (ปฎิภัทร วงศ์ใหญ่) & Gemini AI**  
*Original by Patiphat Wongyai (Delta), RVC-Project, iPlug2, PyMSS & OpenUtau Community*

## Single-Purpose Architecture (1 File = 1 Exclusive Role)

All duplicate `.bat` launchers and redundant Python WebUI entrypoints have been removed. Each script serves one non-overlapping operational role with automatic file logging under `logs/`:

| Exclusive Role | Authoritative File | Port / Target | Log Output |
|---|---|---|---|
| **Main Local WebUI Launcher** | `Start-The-Program.bat` | `Program.py` on port `9378` (Drag & Drop) | `logs/launcher_webui.log` |
| **Environment & Package Installer** | `Install-File.bat` | UV / Pip / PyTorch / DirectML | `logs/installer.log` |
| **Realtime Desktop GUI Launcher** | `go-realtime_gui.bat` | `realtime_gui.py` (CUDA / CPU / DirectML) | `logs/launcher_realtime.log` |
| **Local Python Core Engine** | `Program.py` | Inference, Batch Resume, UVR5, Training, CKPT, ONNX, OpenUtau | `logs/` |
| **Python ↔ C++ Realtime VST Bridge** | `RVCRealtimeVST/ipc_protocol.json` + `src/IpcProtocol.hpp` + `src/WorkerClient.cpp` + `worker/rvc_worker.py` | Shared Memory (`0x50564352`) + WinEvents | `%TEMP%\RVCRealtime\logs` |
| **Web Pro Audio Studio & Cloud Backup** | `server.ts` + `src/` (React + Vite + Firebase Auth/Firestore) | Port `3000` (`npm run dev`) | Console / Firestore |