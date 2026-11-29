#!/bin/bash
set -euo pipefail

DEMO_URL="${DEMO_URL:-https://lifeline.madnan08122.workers.dev}"
OUT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/raw_recordings"
mkdir -p "$OUT_DIR"

echo "Starting 1080p browser capture with playwright-cli against $DEMO_URL..."

playwright-cli close-all 2>/dev/null || true

playwright-cli open "$DEMO_URL"
playwright-cli resize 1920 1080

playwright-cli video-start "$OUT_DIR/raw_browser.webm" --size=1920x1080 --fps=30 --cursor

# Pillar 1: Authenticated Hybrid Ready State
echo "Scene 2: Authenticated Hybrid Ready State..."
sleep 12.0

# Pillar 2: Hybrid Edge-to-Cloud AI (Industrial Fire / Burn)
echo "Scene 3: Triggering Industrial Fire / Burn preset..."
playwright-cli click 'button[data-testid="preset-btn-mass_casualty_burn"]'
sleep 2.5
playwright-cli click 'button[data-testid="intake-submit-btn"]'
sleep 16.0

# Pillar 3: Deterministic START_ADULT_V1 & Supervisor Override
echo "Scene 4: Supervisor Confirm & Override..."
playwright-cli click 'button[data-testid="review-confirm-btn"]'
sleep 2.5
playwright-cli click 'button[data-testid="review-override-btn"]'
sleep 1.5
playwright-cli fill 'input[data-testid="review-override-reason"]' 'Re-evaluation: Airway repositioned, RR stabilized to 24/min'
sleep 2.0
playwright-cli click 'button[data-testid="review-override-submit"]'
sleep 8.0

# Pillar 4: Comms Blackout & IndexedDB -> Cloud Firestore Sync
echo "Scene 5: Comms Blackout Simulation..."
playwright-cli click 'button[data-testid="simulate-offline-toggle"]'
sleep 2.5
playwright-cli click 'button[data-testid="preset-btn-cardiac_shock"]'
sleep 1.5
playwright-cli click 'button[data-testid="intake-submit-btn"]'
sleep 7.0
echo "Scene 5b: Restoring Comms for automatic Cloud Firestore sync..."
playwright-cli click 'button[data-testid="simulate-offline-toggle"]'
sleep 6.0

# Pillar 5: Runtime Telemetry & Enforced App Check
echo "Scene 6: Runtime Telemetry, App Check & Firebase AI Health Check..."
playwright-cli mousewheel 0 700
sleep 6.0
playwright-cli click 'button[data-testid="firebase-ai-health-check-btn"]'
sleep 8.0

# Tactical Triage Queue
echo "Scene 7: Tactical Triage Queue..."
playwright-cli mousewheel 0 -700
sleep 1.0
playwright-cli click 'button:has-text("Triage Queue")'
sleep 8.0

echo "Stopping recording..."
playwright-cli video-stop
playwright-cli close

echo "Browser recording complete! Saved to $OUT_DIR/raw_browser.webm"
