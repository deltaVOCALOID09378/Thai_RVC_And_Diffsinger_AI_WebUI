#pragma once
// ==============================================================================
// File: RVCRealtimeVST/src/IpcProtocol.hpp | Version: 1.0
// Made And Checked By DELTA SYNTH & Gemini AI
// Original by Patiphat Wongyai (Delta) & RVC Project
// Description: Shared binary layout mirroring RVCRealtimeVST/ipc_protocol.json
//              so C++ VST Host and Python Worker share identical memory offsets.
// ==============================================================================

#include <cstddef>
#include <cstdint>

namespace rvc::ipc {

inline constexpr uint32_t kMagic = 0x50564352; // "RVCP"
inline constexpr uint32_t kProtocolVersion = 1;
inline constexpr uint32_t kHeaderBytes = 4096;
inline constexpr uint32_t kMaxFrames = 131072;
inline constexpr uint32_t kMapBytes = kHeaderBytes + kMaxFrames * sizeof(float) * 2;
inline constexpr uint32_t kInputOffset = kHeaderBytes;
inline constexpr uint32_t kOutputOffset = kHeaderBytes + kMaxFrames * sizeof(float);
inline constexpr uint32_t kStatusTextOffset = 128;
inline constexpr uint32_t kStatusTextBytes = 512;

// Header field byte offsets (100% synced with RVCRealtimeVST/ipc_protocol.json)
inline constexpr std::size_t kOffsetMagic = 0;
inline constexpr std::size_t kOffsetProtocolVersion = 4;
inline constexpr std::size_t kOffsetWorkerState = 8;
inline constexpr std::size_t kOffsetRequestSeq = 12;
inline constexpr std::size_t kOffsetResponseSeq = 16;
inline constexpr std::size_t kOffsetFrames = 20;
inline constexpr std::size_t kOffsetSampleRate = 24;
inline constexpr std::size_t kOffsetPitch = 32;
inline constexpr std::size_t kOffsetFormant = 36;
inline constexpr std::size_t kOffsetIndexRate = 40;
inline constexpr std::size_t kOffsetRmsMix = 44;
inline constexpr std::size_t kOffsetThreshold = 48;
inline constexpr std::size_t kOffsetInferMs = 56;
inline constexpr std::size_t kOffsetF0Method = 64;
inline constexpr std::size_t kOffsetHeartbeatMs = 72;

inline constexpr int32_t kWorkerStateError = -1;
inline constexpr int32_t kWorkerStateStop = -2;

} // namespace rvc::ipc
