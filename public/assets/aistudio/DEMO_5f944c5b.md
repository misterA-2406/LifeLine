# Lifeline Hybrid — Hackathon Demonstration & Judging Guide

**Hackathon Track:** Firebase #BuildHybridAI  
**Target Role:** First Responders, Paramedic Incident Commanders, Hospital Triage Officers  
**Application URL:** Localhost:3000 (or Production Deployment)  

---

## 🎯 Demonstration Objective

This guide provides judges, evaluators, and reviewers with an exact, reproducible walkthrough of the **Lifeline Hybrid** emergency field triage application. 

You will witness:
1. **Real-time Incident Operations Dashboard:** Multi-casualty incident (MCI) priority counters and preset scenario loaders.
2. **Deterministic START Adult Triage:** Transparent clinical decision-making with step-by-step rationale traversal.
3. **True Hybrid AI Inference:** Real on-device Chrome Gemini Nano execution (or graceful local regex fallback) with measured latency timestamps.
4. **Extreme Offline Disconnection:** Disconnecting network connectivity, capturing patient triage data locally, and observing zero data loss.
5. **Idempotent Cloud Reconnection & Synchronization:** Instant cloud flush to Firestore upon reconnection with zero duplicate records.

---

## 📋 Pre-Flight Checklist

1. **Browser:** Google Chrome (recommended Chrome Canary or Dev v128+ with Prompt API enabled, or standard modern Chrome).
2. **Server Running:**
   ```bash
   npm run build && npm run start
   # or
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.
4. Ensure developer tools console is open (`F12`) to observe real-time log messages.

---

## 🎬 Step-by-Step Demonstration Script

### Walkthrough 1: Incident Operations Dashboard & MCI Presets
1. Navigate to `http://localhost:3000/`.
2. **Observe Header HUD:**
   - **Connection Status Badge:** Shows pulsing `ONLINE` indicator (or `OFFLINE` if disconnected).
   - **Execution Environment Badge:** Indicates runtime environment.
   - **Active Incident:** Defaults to `MCI-2026-ALPHA`.
   - **Sync Queue Badge:** Displays pending upload counter (`0 Sync Pending`).
3. **Observe Priority Summary Counters:**
   - Immediate (Red)
   - Delayed (Yellow)
   - Minor (Green)
   - Expectant (Black)
4. **Inspect Incident Presets:** Three realistic tactical scenarios are loaded:
   - **Preset 1:** `Mass Casualty Industrial Fire / Burn`
   - **Preset 2:** `Subway Collision Crush / Cardiac Shock`
   - **Preset 3:** `Blizzard Mass Exposure / Hypothermia`

---

### Walkthrough 2: Ingesting an Immediate (Red) Patient via AI Intake
1. On the Dashboard, find **Preset 1: Mass Casualty Industrial Fire / Burn** and click **Load Scenario**.
2. Notice you are redirected to `/intake?preset=mass_casualty_burn`.
3. The clinical narrative is pre-filled:
   > *"Adult male lying on tarmac near structural collapse. Second-degree burns over chest and arms. Non-ambulatory. Breathing spontaneously with rapid, shallow respirations at 36 breaths/min. Weak radial pulse present. Follows simple commands groaning."*
4. Click **Process Triage Assessment**.
5. **Verify the Triage Result Card:**
   - **Triage Urgency:** `Immediate (Red)`
   - **Protocol Rationale:** Highlights `Respirations are rapid (36 breaths/min, threshold > 30) under START STEP 3`.
   - **Inference Mode Badge:** Truthfully displays execution mode (`on_device`, `cloud`, or `unavailable` fallback).
   - **Latency Badge:** Displays real measured execution time (e.g. `24 ms`).
   - **Step-by-Step Reason Traversal:** Shows exact evaluation steps taken through the START decision tree.
6. Click **Confirm** button to record clinical supervisor sign-off (`Status: CONFIRMED`).

---

### Walkthrough 3: Tactical Triage Queue & Clinical Audit Detail
1. Click **Queue** in the top navigation bar (or navigate to `/queue`).
2. **Verify Record Presence:** The patient just triaged appears in the tactical queue with:
   - Priority Tag: `IMMEDIATE (RED)`
   - Patient ID and Timestamp
   - Extracted Physiological Metrics: `RR: 36/min`, `Pulse: Present`, `Mental: Intact`, `Ambulatory: No`
   - Sync Status: `Synced` (or `Pending Sync` if offline)
3. Click the **Details** button on the patient card.
4. An accessible modal opens displaying the **Complete Clinical Audit Trail**:
   - Primary Protocol Rule fired
   - Full Step-by-Step Traversal History
   - Raw Extracted Observations
   - Cloud Logistics Summary (synthetic dispatch recommendation)
5. Click **Close** to dismiss the modal.

---

### Walkthrough 4: Extreme Disconnection & Offline Ingestion
1. Open Chrome DevTools (`F12`), switch to the **Network** tab, and toggle the throttling dropdown to **Offline** (or disconnect your Wi-Fi).
2. **Observe Header Reaction:**
   - The connection badge immediately shifts to pulsing **OFFLINE (AIRGAP)**.
   - The top operational alert banner displays **TACTICAL WARNING: Radio silence / Disconnected field state active**.
3. Navigate to `/intake`.
4. Type a new walking-wounded narrative into the text box:
   > *"Female firefighter ambulatory walking around staging area with minor smoke inhalation and arm abrasions. Vitals stable."*
5. Click **Process Triage Assessment**.
6. **Verify Offline Execution:**
   - Assessment succeeds with **zero network latency** and **zero cloud leakage**.
   - Result is classified as `Minor (Green)` (`START STEP 1: Patient is ambulatory`).
   - The pending sync badge in the header increments to `1 Sync Pending`.
7. Navigate to `/offline`.
8. Review the **Offline Operations Center**:
   - **Chrome Built-in AI Status:** Diagnostic view of `globalThis.LanguageModel` availability.
   - Click **Probe LanguageModel** button to perform a live probe.
   - **IndexedDB Storage Telemetry:** Shows total records saved locally and pending sync items count.

---

### Walkthrough 5: Reconnection & Idempotent Cloud Synchronization
1. With DevTools open, switch Network throttling back to **Online** (or reconnect your Wi-Fi).
2. **Observe Immediate Synchronization:**
   - The connection badge switches back to **ONLINE**.
   - The `SyncEngine` catches the window `online` event and immediately flushes the offline queue.
   - The header sync badge clears to `0 Sync Pending`.
3. Navigate to `/queue`.
4. Verify both patients are present, with the second patient's sync badge transitioning from `Pending Sync` to `Synced`.
5. No duplicates were created, and all audit records remained intact.

---

## 🏆 Hackathon Alignment Summary

| Hackathon Criterion | How Lifeline Hybrid Excels |
|---|---|
| **Hybrid AI Architecture** | Genuine on-device Chrome Gemini Nano execution paired with Firebase Cloud Gemini 3.5 Flash, guarded by a pre-flight offline block that prevents cloud leakage. |
| **Real-World Impact** | Solves the primary failure mode of emergency services: connectivity loss during disasters. Saves lives by automating initial triage without losing clinical determinism. |
| **Clinical Safety & Governance** | Protocol execution is 100% deterministic (START Adult). AI extracts metrics; code computes urgency. Transparent step-by-step traversal and human override capability. |
| **Local-First Resilience** | Write-ahead IndexedDB storage ensures zero data loss. FIFO offline queue guarantees idempotent synchronization to Firestore upon reconnection. |
| **Execution Quality** | Zero compiler errors, 36/36 passing unit tests, 5/5 passing Playwright E2E browser tests, 7/7 static routes prerendered, responsive mobile-first UI. |
