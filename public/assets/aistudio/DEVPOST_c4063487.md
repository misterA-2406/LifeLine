# Devpost Submission — Lifeline Hybrid

## Project Title
**Lifeline Hybrid — Autonomous EMS Field Triage & Local-First Incident Operations**

## Tagline
Offline-first tactical emergency triage powered by Chrome Built-in AI (Gemini Nano), Firebase AI Logic (Cloud Gemini 3.5), and deterministic START clinical protocol logic.

---

## Inspiration

When an earthquake strikes, a structural collapse occurs, or a multi-vehicle pileup closes a highway in a cellular dead zone, the first casualties are communications networks. Cell towers overload, fiber backhauls sever, and first responders lose contact with dispatch and hospital networks.

In emergency medicine, the first 60 minutes after a mass-casualty incident (MCI) are known as the **"Golden Hour"**—rapid, accurate patient triage dictates survival rates. Yet almost all modern medical software assumes uninterrupted cloud connectivity. When the connection drops, responders are forced back to paper tags and grease pencils, creating data silos, lost patient identities, and delayed hospital surge preparations.

We built **Lifeline Hybrid** to solve this critical vulnerability. By harnessing the groundbreaking synergy between **Chrome Built-in AI (Gemini Nano)** for on-device inference and **Firebase AI Logic (Cloud Gemini 3.5)** for cloud logistics, Lifeline Hybrid provides first responders with an unshakeable, always-on tactical co-pilot that works equally well deep underground in a subway tunnel or connected at a command tent.

---

## What It Does

Lifeline Hybrid is an offline-first Progressive Web Application (PWA) tailored specifically for emergency medical services (EMS), paramedic incident commanders, and field triage officers:

1. **Autonomous Hybrid AI Triage:** Responders speak or type rapid field observations. When disconnected or in radio silence, the system invokes on-device **Gemini Nano** directly via Chrome's Built-in AI Prompt API. When connected, it routes to **Cloud Gemini 3.5 Flash** for deep hospital logistics analysis.
2. **Clinical Safety & Deterministic Protocol (START):** In emergency medicine, non-deterministic AI cannot be allowed to arbitrarily guess triage categories. Lifeline Hybrid strictly decouples observation extraction from clinical decisions: AI extracts objective observations (respiratory rate, pulse, perfusion, mental status, ambulatory ability), and a pure, deterministic state machine evaluates the **START (Simple Triage and Rapid Treatment)** adult protocol (`IMMEDIATE`, `DELAYED`, `MINOR`, `EXPECTANT`).
3. **Local Write-Ahead Storage:** Every triage record is committed to durable local **IndexedDB** storage before any network transmission is attempted. No patient record is ever lost due to a dropped connection, browser close, or device reboot.
4. **Idempotent Cloud Firestore Synchronization:** Upon reconnection, an intelligent FIFO sync engine flushes pending records to **Cloud Firestore**. Using deterministic idempotency keys and version tracking, the engine prevents duplicate documents even under erratic, flapping network conditions.
5. **Tactical Operations Dashboard:** Displays real-time casualty counts (Red/Yellow/Green/Black), active incident metadata, preset emergency scenarios (Burns, Crush, Hypothermia), and an **Offline Operations Center** with live diagnostic tools to probe on-device AI readiness.

---

## How We Built It

We engineered Lifeline Hybrid from the ground up with a modern, high-performance technology stack:

- **Frontend & App Framework:** Next.js 16 (App Router) with React 19 and Turbopack. All 7 static routes are prerendered for lightning-fast edge loading.
- **Styling & Design System:** Tailwind CSS with an Emergency Operations high-contrast theme, accessible Radix UI primitives, Lucide icons, and minimum 44px touch targets designed for gloved or stressful field interaction.
- **On-Device Artificial Intelligence:** Chrome Built-in AI Prompt API (`globalThis.LanguageModel`) running on-device Gemini Nano with an explicit pre-flight guard that blocks unintended cloud leakage in air-gapped zones.
- **Cloud Artificial Intelligence:** Firebase AI Logic (`@firebase/ai`) utilizing Cloud Gemini 3.5 Flash for advanced multi-patient logistics summaries.
- **Deterministic Clinical Core:** Pure TypeScript implementation of the START adult triage decision tree (`START_ADULT_V1`) with 100% reproducible priority classifications and step-by-step traversal logging.
- **Local Persistence:** Local-first IndexedDB storage via `idb@8.0.4` maintaining stores for `triage_records`, `incidents`, `offline_queue`, and `inference_audits`.
- **Cloud Backend & Security:** Firebase Anonymous Authentication, App Check protection, Cloud Firestore with scoped security rules (`firestore.rules` enforcing `request.auth != null`), and Firebase Remote Config.
- **Progressive Web App (PWA):** Service worker shell caching (`public/sw.js`) with emulator port bypass and standalone web manifest (`src/app/manifest.ts`).
- **Automated Verification:** 36 Vitest unit/integration tests and 5 Playwright end-to-end browser tests running across responsive viewports.

---

## Challenges We Overcame

1. **Preventing Cloud Leaks in Naïve SDKs:** During early architectural spikes, we identified that `@firebase/ai` can attempt silent cloud fallback if on-device model APIs are absent, even when configured for on-device operation. In a disaster zone under radio silence, this can cause hanging network calls. We engineered a strict **Pre-Flight Capability Guard** that probes `navigator.onLine` and `globalThis.LanguageModel` before initiating any network-bound inference. If unavailable, it immediately routes to our local high-precision regex fallback parser.
2. **Clinical Safety & Hallucination Prevention:** LLMs are probabilistic, but emergency triage requires deterministic accountability. We solved this by enforcing a hard boundary: AI extracts physiological observations, but the START protocol engine computes urgency. Every triage result includes a step-by-step audit trail showing exactly which clinical rule fired.
3. **Flapping Network Reconnection & Duplication:** In disaster environments, network connectivity bounces intermittently. We implemented an idempotent sync engine using cryptographic versioning and unique idempotency keys (`triage-{patientId}-{createdAt}`), guaranteeing that multiple flush retries never duplicate patient records in Cloud Firestore.

---

## Accomplishments That We're Proud Of

- **41/41 Automated Tests Passing:** 36 Vitest unit tests covering the START protocol, hybrid routing, storage, and Firebase services, plus 5 Playwright browser E2E tests validating the full workflow from preset selection to triage, queue, and offline probing.
- **100% Truthful Telemetry:** Zero mocked or hardcoded latency numbers. The application records genuine `performance.now()` execution times and truthfully reports whether inference occurred via `on_device`, `cloud`, or `unavailable` fallback.
- **Zero Build or Typecheck Errors:** Clean TypeScript compilation (`tsc --noEmit`) and clean Next.js 16 production build with 7 static pages prerendered.
- **A Field-Grade Tactical UI:** A dark, high-contrast, distraction-free interface built specifically for paramedics and emergency responders, completely avoiding generic chatbot tropes or superficial dashboards.

---

## What We Learned

- How to integrate and safely guard Google Chrome's emerging Built-in AI Prompt API alongside Firebase AI Logic.
- How to structure local-first write-ahead architectures in web applications using IndexedDB and Service Workers.
- The critical importance of separating natural language perceptual extraction from deterministic clinical protocol evaluation in life-safety software.

---

## What's Next for Lifeline Hybrid

- **Pediatric JumpSTART Protocol:** Expanding our deterministic engine to support pediatric triage using the JumpSTART protocol.
- **Mesh Radio P2P Sync:** Integrating WebRTC or Bluetooth Low Energy (BLE) to synchronize patient queues peer-to-peer between responder tablets in the field without any cellular towers.
- **Multi-Modal Trauma Photo Ingestion:** Utilizing Gemini Nano's multimodal capabilities to extract burn percentages and wound classifications directly from field photographs.

---

## Built With

- `next.js` (v16.4.6 App Router)
- `react` (v19)
- `firebase` (v12)
- `@firebase/ai` (AI Logic)
- `chrome-built-in-ai` (Gemini Nano LanguageModel API)
- `gemini-3.5-flash`
- `cloud-firestore`
- `firebase-auth`
- `firebase-remote-config`
- `indexeddb` / `idb`
- `tailwind-css` (v4)
- `typescript` (v5.9)
- `vitest` (v5.1)
- `playwright` (Chromium v1255)
- `lucide-react`
- `zod`

---

## Try It Out

- **Demo Video (MP4):** Full walkthrough video with neural female voice narration recorded at `lifeline_hybrid_demo.mp4` and `public/lifeline_hybrid_demo.mp4`.
- **In-App Audio Tour:** Built-in interactive audio player available on every screen at `http://localhost:3000`.
- **GitHub Repository:** Complete source code licensed under Apache 2.0.
- **Test Instructions:** Run `npm test` and `npx playwright test` to observe the automated verification suite executing against live application components.
