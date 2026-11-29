# Lifeline Hybrid — Official Hackathon Demo Script (~2:25)
**Track:** #BuildHybridAI 2026 — Web / Chrome Track  
**Target Duration:** ~2 minutes 25 seconds (strictly under 3:00)  
**Resolution:** 1080p (1920×1080), 30 FPS  
**Live Deployment:** `https://lifeline.madnan08122.workers.dev` (Firebase Project `fir-5013d`)

---

## Pre-Recording Checklist

- [ ] Google Chrome 128+ with `#prompt-api-for-gemini-nano` and `#optimization-guide-on-device-model` enabled (`Chrome Gemini Nano: available`).
- [ ] Signed in via Google Firebase Auth in the demo Chrome profile (`Firestore Connected`).
- [ ] App Check confirmed `reCAPTCHA active` on `fir-5013d`.
- [ ] Browser viewport locked to `1920x1080`.
- [ ] `GEMINI_API_KEY` set for automated Gemini TTS narration (`tools/demo-video/run_demo.mjs`).

---

## Shot-by-Shot Timing & Narration

### Scene 1 — Intro Title Card (0:00 – 0:10)
- **Visual:** Full-screen title card (`WHEN COMMUNICATIONS FAIL` · `START_ADULT_V1` · `GEMINI NANO (ON_DEVICE)` · `FIREBASE AI · FIR-5013D · APP CHECK`).
- **Narration:**
  > "When disasters strike, cellular networks collapse in seconds—leaving paramedics to sort mass casualties blind. This is Lifeline Hybrid: offline-first field triage engineered for Chrome and Firebase."

### Scene 2 — Pillar 1: Authenticated Hybrid Ready State (0:10 – 0:25)
- **Visual:** Live app on `https://lifeline.madnan08122.workers.dev`. Cursor highlights `Online · Hybrid AI Active`, `IndexedDB synchronized`, signed-in Firebase Auth email (`Firestore Connected`), and the 4-stage `Hybrid Edge-to-Cloud Architecture` pipeline.
- **Narration:**
  > "We open on our live deployment on Firebase project fir-5013d. The operational bar confirms Hybrid AI is active, IndexedDB is synchronized, and our responder is signed in with Firebase Auth to Cloud Firestore."

### Scene 3 — Pillar 2: True Hybrid Edge-to-Cloud AI (`firebase/ai`) (0:25 – 0:51)
- **Visual:** Click preset **`Industrial Fire / Burn`**, submit **`Process Instant Triage`**. Highlight the provenance badge (`Firebase AI Logic · On-device Gemini Nano`, `Source: on_device`, `gemini-nano`) via `InferenceMode.PREFER_ON_DEVICE` and Cloud Gemini (`gemini-3.5-flash-lite`) receiving-hospital logistics synthesis.
- **Narration:**
  > "Let us triage an industrial burn casualty. Using Firebase AI Logic with PREFER_ON_DEVICE, Lifeline invokes on-device Gemini Nano—verified as gemini-nano, source on_device—while Cloud Gemini 3.5 Flash Lite synthesizes receiving-hospital logistics."

### Scene 4 — Pillar 3: Deterministic Clinical Safety (`START_ADULT_V1`) (0:51 – 1:15)
- **Visual:** Highlight **`P1 · RED Tag`** (`IMMEDIATE`) and trace the **`START_ADULT_V1 Decision Audit Path`**. Click **`Confirm Assessment`**, then click **`Override`**, select `DELAYED`, enter clinical justification (`"Re-evaluation: Airway repositioned, RR stabilized to 24/min"`), and click **`Save Clinical Override`**.
- **Narration:**
  > "AI extracts physiological observations only—it never assigns triage tags. The audited START_ADULT_V1 tree deterministically assigns P1 Red Tag Immediate, and supervisor confirmations or overrides require documented clinical justification."

### Scene 5 — Pillar 4: Comms Blackout & Write-Ahead Sync (1:15 – 1:41)
- **Visual:** Click **`Simulate Blackout`** (header banner: `Airgap Shield active: cloud calls are blocked at pre-flight`). Trigger **`Subway Crush / Shock`** → **`Process Instant Triage`** → `Queued in IndexedDB` / `1 pending local sync` with zero network egress. Click **`Restore Comms`** → automatic flush to Cloud Firestore (`IndexedDB synchronized`).
- **Narration:**
  > "Now we simulate a total communications blackout. The Airgap Shield halts all cloud egress as we triage a subway crush casualty directly into browser IndexedDB. When comms return, Lifeline automatically flushes the record to Cloud Firestore."

### Scene 6 — Pillar 5: Runtime Telemetry & Enforced App Check (1:41 – 2:04)
- **Visual:** Scroll to **Runtime Telemetry & Resilience**. Highlight `Chrome Gemini Nano: available`, `App Check Status: reCAPTCHA active` (`fir-5013d`), `0 pending` in Firestore, and `Actual Provider: firebase_ai_logic`. Click **`Firebase AI Logic Health Check`** to display `PASS`.
- **Narration:**
  > "In Runtime Telemetry and Resilience, we inspect live runtime proof: Chrome Gemini Nano is available, actual provider is firebase_ai_logic, App Check is reCAPTCHA active on fir-5013d, and zero records remain pending in Firestore."

### Scene 7 — Tactical Triage Queue & Audit Trail (2:04 – 2:17)
- **Visual:** Switch to **`Triage Queue`** tab showing priority-sorted casualties (`IMMEDIATE`, `DELAYED`) marked `Synced`, then open **`Inspect Audit`**.
- **Narration:**
  > "Finally, the Tactical Triage Queue displays every casualty sorted by clinical urgency, synchronized to Cloud Firestore, and backed by an immutable decision audit trail."

### Scene 8 — Closing Summary Card (2:17 – 2:27)
- **Visual:** Outro card displaying `https://lifeline.madnan08122.workers.dev`, `fir-5013d`, `github.com/misterA-2406/LifeLine`, and `#BuildHybridAI 2026 · Web / Chrome Track`.
- **Narration:**
  > "Lifeline Hybrid: true edge-to-cloud AI, deterministic START clinical safety, and zero-loss offline resilience. Built for BuildHybridAI 2026."
