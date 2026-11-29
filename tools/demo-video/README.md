# Demo Video Generation Toolchain

Automated 1080p demo video pipeline for **Lifeline Hybrid** (`#BuildHybridAI 2026` — Web / Chrome Track, ~2:20–2:35 total runtime).

---

## 5 Verified Runtime Pillars Showcased

1. **Authenticated Hybrid Ready State**: Live app (`Online · Hybrid AI Active`, `IndexedDB synchronized`, signed in via Firebase Auth on `fir-5013d`).
2. **True Hybrid Edge-to-Cloud AI (`firebase/ai`)**: `Industrial Fire / Burn` triage highlighting On-Device Gemini Nano (`gemini-nano`, `Source: on_device`) via `InferenceMode.PREFER_ON_DEVICE` alongside Cloud Gemini (`gemini-3.5-flash-lite`) hospital logistics synthesis.
3. **Deterministic Clinical Safety (`START_ADULT_V1`)**: Step-by-step audited START rule tree assigning `P1 · RED Tag` (`IMMEDIATE`), plus Supervisor **Confirm** and **Override** clinical justification accountability.
4. **Comms Blackout & Write-Ahead Sync**: **Simulate Blackout** ON → offline `Subway Crush / Shock` triage committed to **IndexedDB** with zero network egress → **Restore Comms** → automatic **Cloud Firestore** sync.
5. **Runtime Telemetry & Enforced App Check**: **Runtime Telemetry & Resilience** panel showing `Chrome Gemini Nano: available`, `Actual Provider: firebase_ai_logic`, `App Check Status: reCAPTCHA active` (`fir-5013d`), `0 pending` in Firestore, and live **Firebase AI Logic Health Check** (`PASS`).

---

## Prerequisites

1. **Node.js 22+** and **Playwright** (`npm install --no-save playwright` or global `playwright`).
2. **Google Chrome 128+** with `#prompt-api-for-gemini-nano` and `#optimization-guide-on-device-model` enabled and Gemini Nano weights downloaded (see `docs/NANO_SETUP.md`).
3. **FFmpeg & FFprobe** installed in `PATH`.
4. **Python 3** installed in `PATH`.
5. **`GEMINI_API_KEY`** exported in your shell (or `.env`) for Gemini TTS narration synthesis (`gemini-2.5-flash-preview-tts`).

---

## Exact Commands to Record & Render Locally Against Real Chrome

### Step 1 (One-Time): Sign in & verify Gemini Nano + App Check in the persistent Chrome profile

```bash
DEMO_URL="https://lifeline.madnan08122.workers.dev" node tools/demo-video/run_demo.mjs --setup-auth
```

In the Chrome window that opens:
1. Click **Sign in for Cloud Firestore** and complete Google sign-in.
2. Scroll to **Runtime Telemetry & Resilience** and verify `Chrome Gemini Nano: available` and `App Check Status: reCAPTCHA active`.
3. Optionally reset prior demo records under **Resilience & AI** → **Reset Local Records**, then press **Enter** in your terminal.

### Step 2: Generate narration, record live Chrome, and assemble the 1080p MP4/WebM

```bash
GEMINI_API_KEY="YOUR_GEMINI_API_KEY" DEMO_URL="https://lifeline.madnan08122.workers.dev" node tools/demo-video/run_demo.mjs --chrome
```

Deliverables are written to:
- `tools/demo-video/output/lifeline_hybrid_cinematic_demo.mp4`
- `tools/demo-video/output/lifeline_hybrid_cinematic_demo.webm`

*(Optional flags: `--skip-existing-audio` reuses already generated WAV files; `--skip-audio` skips TTS & audio mixing and re-records/re-assembles video using existing `audio_scenes/timeline.json`.)*
