#!/bin/bash
set -e

echo "Starting 1080p browser capture with playwright-cli..."

# Close any existing sessions
playwright-cli close-all 2>/dev/null || true

# Open and resize to full 1080p
playwright-cli open http://localhost:3000
playwright-cli resize 1920 1080

# Start 1080p 30fps recording with animated cursor
playwright-cli video-start /app/applet/raw_browser.webm --size=1920x1080 --fps=30 --cursor

# Scene 2 (8.5s - 17.0s): Dashboard overview
echo "Recording Scene 2: Dashboard Overview..."
sleep 8.5

# Scene 3 (17.0s - 27.5s): Field Intake
echo "Recording Scene 3: Patient Intake..."
playwright-cli click 'button:has-text("Industrial Fire")'
sleep 3.0
playwright-cli click 'button:has-text("+ RR > 30")'
sleep 7.0

# Scene 4 (27.5s - 40.0s): Triage Execution & Deterministic Gate
echo "Recording Scene 4: Instant Triage Processing..."
playwright-cli click 'button:has-text("Process Instant Triage")'
sleep 12.0

# Scene 5 (40.0s - 52.0s): Simulate Blackout & Resilient Sync
echo "Recording Scene 5: Blackout Simulation..."
playwright-cli click 'button:has-text("Simulate Blackout")'
sleep 3.5
playwright-cli click 'button:has-text("Seed 4-Casualty Drill")'
sleep 3.5
echo "Recording Scene 5b: Restoring Communications..."
playwright-cli click 'button:has-text("Restore Comms")'
sleep 4.5

# Scene 6 (52.0s - 63.0s): Audit Trail & Supervisor Controls
echo "Recording Scene 6: Traceable Decisions..."
playwright-cli mousewheel 0 650
sleep 10.5

# Scene 7 (63.0s - 73.0s): Resilience Diagnostics
echo "Recording Scene 7: Resilience & AI Architecture..."
playwright-cli mousewheel 0 -650
sleep 0.5
playwright-cli click 'button:has-text("Resilience & AI")'
sleep 9.5

# Stop video recording and close
echo "Stopping recording..."
playwright-cli video-stop
playwright-cli close

echo "Browser recording complete! Saved to /app/applet/raw_browser.webm"
