# Lifeline Hybrid — Demo Video Audio Narration & Walkthrough Script

**Narrator Voice:** Neural Female (`en-US-JennyNeural`, Microsoft Edge Neural TTS)  
**Tone:** Professional, Authoritative, Clear, Urgent yet Grounded EMS Tactical Tone  
**Total Runtime:** ~2 minutes 45 seconds  
**Audio Files Location:** `public/audio/`  
- `01_intro.mp3`
- `02_dashboard_and_presets.mp3`
- `03_patient_intake_and_start.mp3`
- `04_offline_operations.mp3`
- `05_reconnection_and_sync.mp3`
- `full_demo_narration.mp3` (Combined master audio track)

---

## 🎬 Master Voiceover Script & Visual Cue Board

### Chapter 1: Introduction & Problem Statement
- **Audio File:** `public/audio/01_intro.mp3`
- **Timestamp:** `0:00 - 0:32`
- **On-Screen Action:**
  - Start on the browser showing the **Operations Dashboard** (`http://localhost:3000/`).
  - Highlight the application branding `LIFELINE HYBRID` and the top emergency disclaimer banner.
- **Narrated Speech:**
  > *"Welcome to Lifeline Hybrid, an autonomous offline-first emergency field triage application engineered for the Firebase BuildHybridAI hackathon. In mass casualty incidents, natural disasters, or collapsed structures, communications infrastructure is the first critical asset to fail. When cellular towers overload or fiber lines sever, traditional cloud medical software becomes useless. Lifeline Hybrid solves this crisis with a revolutionary hybrid AI architecture, combining Chrome Built-in AI with on-device Gemini Nano, Firebase AI Logic with Cloud Gemini 3.5 Flash, and an unyielding local-first design."*

---

### Chapter 2: Operations Dashboard & MCI Presets
- **Audio File:** `public/audio/02_dashboard_and_presets.mp3`
- **Timestamp:** `0:32 - 1:04`
- **On-Screen Action:**
  - Mouse hover over the **Pulsing Green ONLINE Badge** in the header.
  - Hover over the 4 Casualty Priority Counters (Immediate, Delayed, Minor, Expectant).
  - Scroll down to the 3 simulated disaster cards.
  - Click **Load Scenario** on **Preset 1: Mass Casualty Industrial Fire / Burn**.
- **Narrated Speech:**
  > *"Let's begin on the Operations Dashboard. Notice the real-time HUD at the top of the screen. The pulsating connection indicator immediately informs responders of their operational state. Below it, our Priority Summary Counters track critical casualty volumes across Immediate, Delayed, Minor, and Expectant categories. To demonstrate real-world utility, we've pre-configured three realistic disaster scenarios: an Industrial Burn event, a Subway Collision with crush injuries, and a Mass Exposure Hypothermia crisis. Let's select the Industrial Burn scenario."*

---

### Chapter 3: Patient Intake & Deterministic START Protocol
- **Audio File:** `public/audio/03_patient_intake_and_start.mp3`
- **Timestamp:** `1:04 - 1:49`
- **On-Screen Action:**
  - Show the `/intake` screen with pre-filled narrative text (`burns`, `RR 36`, `weak pulse`).
  - Click **Process Triage Assessment**.
  - Show the **Triage Result Card**:
    - `Immediate (Red)` heading.
    - Protocol rationale highlighting START STEP 3 (Tachypnea RR 36 > 30).
    - `on_device` / `cloud` mode badge and real measured latency badge (`XX ms`).
    - Step-by-step traversal steps.
  - Click the **Confirm** button to record supervisor verification.
- **Narrated Speech:**
  > *"Here in the Patient Intake Terminal, responders can enter field observations via text or tactical voice transcription. Notice our clinical narrative: an adult male with severe burns, non-ambulatory, breathing at thirty-six breaths per minute, with a weak radial pulse present. When we click 'Process Triage Assessment', our hybrid AI extracts the structured physiological metrics. Now here is the critical breakthrough: AI never hallucinates the triage color. Instead, our deterministic START Adult Protocol engine evaluates the metrics along a published clinical decision tree. Because the respiratory rate exceeds thirty, the patient is deterministically assigned Immediate Red. Every step of the clinical rationale is fully logged in an audit trail, and responders retain complete authority to verify or override the result."*

---

### Chapter 4: Offline Operations & Chrome Gemini Nano
- **Audio File:** `public/audio/04_offline_operations.mp3`
- **Timestamp:** `1:49 - 2:24`
- **On-Screen Action:**
  - Open Chrome DevTools (`F12`), toggle Network to **Offline** (or toggle Wi-Fi off).
  - Show header connection badge turning orange: **OFFLINE**.
  - Top alert updates: `TACTICAL WARNING: Radio silence / Disconnected field state active`.
  - Navigate to `/offline`.
  - Show **Chrome Built-in AI Status** card and click **Probe LanguageModel**.
  - Highlight the **IndexedDB Queue Status** showing locally stored records and pending sync items.
- **Narrated Speech:**
  > *"Now, let's disconnect network connectivity. Notice how the tactical status banner immediately flags an air-gapped field environment. In our Offline Operations Center, Lifeline Hybrid probes the local Chrome Built-in LanguageModel API. When on-device Gemini Nano is available, natural language observation extraction runs entirely locally with zero milliseconds of network latency and zero cloud data leakage. If the local language model is unsupported, our high-precision regex fallback ensures triage never halts. Most importantly, every patient record is saved locally first using an IndexedDB write-ahead store. No data is ever lost."*

---

### Chapter 5: Reconnection & Cloud Firestore Synchronization
- **Audio File:** `public/audio/05_reconnection_and_sync.mp3`
- **Timestamp:** `2:24 - 2:54`
- **On-Screen Action:**
  - Toggle DevTools Network back to **Online**.
  - Header badge switches back to **ONLINE**.
  - Navigate to `/queue`.
  - Show all records present, with sync status transitioning to **Synced**.
  - Click **Details** on the patient card to open the clinical audit dialog.
  - Show the Cloud Logistics Summary and step-by-step traversal history.
- **Narrated Speech:**
  > *"Finally, let's restore network connectivity. The moment a connection is detected, our FIFO synchronization engine triggers automatically. Pending triage records are flushed to Cloud Firestore using cryptographic idempotency keys. This guarantees that unstable, flapping field connections will never create duplicate patient records in the hospital database. Cloud Gemini can now generate non-diagnostic logistics summaries to alert incoming trauma centers. Lifeline Hybrid brings dependable artificial intelligence to the front lines, protecting lives where connectivity cannot be guaranteed. Thank you."*

---

## 🎧 In-App Audio Tour Player

Judges and evaluators can also listen to this narration directly inside the running web application!
1. Look at the bottom-right corner of any screen for the floating badge:
   `🎧 Audio Demo Tour (Female Voice)`.
2. Click to open the **Audio Tour Player**.
3. Toggle **Auto-Nav: ON** to let the audio player automatically steer your browser to the corresponding page as each chapter plays.
4. Jump between chapters (CH 1 to CH 5) or click **download full mp3** to download the master narration file.
