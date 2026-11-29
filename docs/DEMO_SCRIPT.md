# Lifeline Hybrid — 2:45 Official Hackathon Demo Script
**Track:** #BuildHybridAI 2026 — Web / Chrome Track  
**Total Target Duration:** 2 minutes 40 seconds (under the 2:45 hard ceiling)  
**Resolution:** 1080p (1920x1080), 30 or 60 FPS  
**Audio:** Clear English narration, optional low-volume ambient pad

---

## 📋 Pre-Recording Checklist

- [ ] Chrome 128+ running with `#prompt-api-for-gemini-nano` and `#optimization-guide-on-device-model` enabled.
- [ ] Optimization Guide component updated in `chrome://components` (or clean fallback ready).
- [ ] Browser window sized to exact 1920x1080 viewport (`Ctrl+0` / 100% zoom).
- [ ] Incognito or clean profile (no clutter, no extensions, bookmarks bar hidden).
- [ ] DevTools open on right half or docked bottom for network toggling.
- [ ] Local server running (`npm run dev`) or live Cloudflare deployment (`https://lifeline.madnan08122.workers.dev`).
- [ ] No personal credentials, auth tokens, or API keys visible on screen.
- [ ] Synthetic patient scenarios prepared (Presets 1 to 4).

---

## 🎬 Shot-by-Shot Timing & Narration

### Scene 1: The Problem & Introduction
- **Timestamp:** 0:00 – 0:25 (25 seconds)
- **Visual:** Open on Lifeline Hybrid tactical header. The interface displays high-contrast triage badges, KPI strip, and status bar.
- **Action:** Mouse hovers over the "Tactical Field Intake" and "START_ADULT_V1" protocol indicator.
- **Narration:**
  > "In mass-casualty disasters—earthquakes, industrial explosions, or severe hurricanes—cellular networks fail instantly. First responders cannot wait for cloud APIs when seconds decide survival during triage.
  >
  > This is Lifeline Hybrid: an offline-first emergency field triage PWA built for #BuildHybridAI 2026. It combines on-device Gemini Nano via Firebase AI Logic with a 100% deterministic clinical decision engine that AI can never override."

---

### Scene 2: Online Hybrid Inference & Truthful Provenance
- **Timestamp:** 0:25 – 0:50 (25 seconds)
- **Visual:** Online state active (`ONLINE` badge green in header). Click preset button: **"Industrial Burn / Blast — Tachypnea"**.
- **Action:** Click **"Extract & Triage Patient"**. The pipeline advances: Field Capture → Hybrid AI → START_ADULT_V1 → IndexedDB.
- **Visual Focus:** Zoom into the **Inference Provenance Badge** on the resulting triage card.
- **Narration:**
  > "While online, Lifeline invokes Firebase AI Logic using `PREFER_ON_DEVICE`. When routed to the cloud, the telemetry badge truthfully reports `Firebase AI Logic · Cloud (gemini-3.5-flash-lite)`.
  >
  > Notice that our provenance telemetry never disguises server proxies or fallbacks as AI logic—it provides frontline medics with truthful, verifiable runtime proof."

---

### Scene 3: Airgap / Blackout & On-Device Gemini Nano
- **Timestamp:** 0:50 – 1:20 (30 seconds)
- **Visual:** In the header, toggle **"Comms Blackout"** ON (or switch DevTools Network to Offline). The header badge flips to red `COMMS BLACKOUT · AIRGAP GUARD ENFORCED`.
- **Action:** Click preset: **"Structural Collapse / Crush Injury"** (Ambulatory: No, Absent Radial Pulse, CRT 4s). Click **"Extract & Triage Patient"**.
- **Visual Focus:** Show that pre-flight guards strictly block all cloud egress. If Gemini Nano is loaded in Chrome, observe:
  `Firebase AI Logic · On-device Gemini Nano` (or `Local deterministic parser` if Nano weights are not pre-downloaded on this machine).
- **Narration:**
  > "Now, we simulate total communications blackout. Our pre-flight airgap shield strictly halts all network egress.
  >
  > Where supported in Chrome, Firebase AI Logic runs on-device Gemini Nano with zero network traffic. If hardware or weights are unavailable, it safely falls back to our deterministic clinical regex parser. At no point is an offline request leaked or stalled."

---

### Scene 4: Deterministic START Clinical Decision Tree
- **Timestamp:** 1:20 – 1:45 (25 seconds)
- **Visual:** Scroll to the **START_ADULT_V1 Decision Audit Path** on the card.
- **Action:** Point out the step-by-step audit:
  1. `START_1_AMBULATORY: observed=false`
  2. `START_2_BREATHING: observed=true`
  3. `START_3_RESP_RATE: observed=24 (<= 30)`
  4. `START_4_PERFUSION: radial_pulse=false, CRT=4s -> OUTCOME: IMMEDIATE (RED)`
- **Narration:**
  > "Here is our core clinical safety rule: AI assists only with physiological observation extraction.
  >
  > The patient's triage urgency—IMMEDIATE (Red), DELAYED (Yellow), MINOR (Green), or EXPECTANT (Black)—is determined exclusively by deterministic START decision logic. AI is strictly forbidden from assigning or modifying priority tags."

---

### Scene 5: Human Review & Supervised Override
- **Timestamp:** 1:45 – 2:05 (20 seconds)
- **Visual:** Click **"Clinical Override"** on the triage card.
- **Action:** Change urgency from IMMEDIATE to DELAYED. Attempt to save without a reason—observe validation error: *"Clinical justification is required."* Enter: *"Radial pulse verified palpable on contralateral limb."* Click **"Confirm Override"**.
- **Narration:**
  > "First responder judgment always supersedes the algorithm. Overrides require mandatory clinical justification, which is permanently logged in the audit trail."

---

### Scene 6: Offline Write-Ahead Queue & Reconnection Sync
- **Timestamp:** 2:05 – 2:30 (25 seconds)
- **Visual:** Navigate to the **Triage Queue** tab.
- **Action:** Show the 2 newly created records marked `QUEUED IN INDEXEDDB`.
- **Action:** Toggle **"Comms Blackout"** OFF. Click **"Flush Sync Queue"**.
- **Visual Focus:** Status transitions smoothly to `SYNCED TO SERVER QUEUE` as records flush idempotently to Cloudflare KV and Cloud Firestore.
- **Narration:**
  > "All patient records are committed write-ahead to browser IndexedDB before any network request.
  >
  > As soon as field connectivity returns, our sync engine flushes the FIFO queue with deduplication idempotency keys, updating Cloudflare KV and Cloud Firestore seamlessly."

---

### Scene 7: Closing Summary & Submission Card
- **Timestamp:** 2:30 – 2:40 (10 seconds)
- **Visual:** Return to main dashboard showing clean telemetry strip, healthy status, and closing graphic card.
- **Narration:**
  > "Lifeline Hybrid: Truthful hybrid AI, zero-egress offline resilience, and deterministic clinical triage when disaster strikes. Built for #BuildHybridAI 2026. Thank you."

---

## 📌 Submission Display Card Text (Ending Frame)

```
=============================================================
                     LIFELINE HYBRID
       Offline-First Tactical EMS Field Triage PWA
             #BuildHybridAI 2026 — Web / Chrome Track
=============================================================
Live App:   https://lifeline.madnan08122.workers.dev
GitHub:     https://github.com/madnan08122/Lifeline
License:    Apache 2.0
Engine:     Firebase AI Logic + Chrome Gemini Nano + START Protocol
=============================================================
```
