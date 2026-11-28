import fs from 'node:fs';
import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

async function run() {
  const outputDir = './raw_recordings';
  fs.mkdirSync(outputDir, { recursive: true });
  // Clean prior recordings
  for (const f of fs.readdirSync(outputDir)) {
    fs.unlinkSync(`${outputDir}/${f}`);
  }

  console.log('Launching Chromium for 1080p demo capture...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: {
      dir: outputDir,
      size: { width: 1920, height: 1080 }
    }
  });

  const page = await context.newPage();

  console.log('Navigating to Lifeline Hybrid on http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  // Inject a high-visibility cursor and click ripple into DOM
  await page.evaluate(() => {
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.style.position = 'fixed';
    cursor.style.top = '0';
    cursor.style.left = '0';
    cursor.style.width = '24px';
    cursor.style.height = '24px';
    cursor.style.borderRadius = '50%';
    cursor.style.backgroundColor = 'rgba(15, 98, 66, 0.4)';
    cursor.style.border = '2.5px solid #0E5A50';
    cursor.style.boxShadow = '0 0 12px rgba(14, 90, 80, 0.6)';
    cursor.style.pointerEvents = 'none';
    cursor.style.zIndex = '999999';
    cursor.style.transition = 'transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.2s';
    cursor.style.transform = 'translate(960px, 540px)';
    document.body.appendChild(cursor);

    const dot = document.createElement('div');
    dot.style.position = 'absolute';
    dot.style.top = '7px';
    dot.style.left = '7px';
    dot.style.width = '6px';
    dot.style.height = '6px';
    dot.style.borderRadius = '50%';
    dot.style.backgroundColor = '#0E5A50';
    cursor.appendChild(dot);

    window.moveCursorTo = (x, y) => {
      cursor.style.transform = `translate(${x - 12}px, ${y - 12}px)`;
    };

    window.pulseCursor = () => {
      cursor.style.backgroundColor = 'rgba(220, 38, 38, 0.8)';
      setTimeout(() => {
        cursor.style.backgroundColor = 'rgba(15, 98, 66, 0.4)';
      }, 300);
    };
  });

  async function moveToElement(selector, click = true, delayAfter = 1000) {
    const el = await page.$(selector);
    if (!el) {
      console.log(`Element not found: ${selector}`);
      return;
    }
    const box = await el.boundingBox();
    if (box) {
      const targetX = box.x + box.width / 2;
      const targetY = box.y + box.height / 2;
      await page.evaluate(({ x, y }) => window.moveCursorTo(x, y), { x: targetX, y: targetY });
      await page.waitForTimeout(400);
      if (click) {
        await page.evaluate(() => window.pulseCursor());
        await el.click();
      }
    }
    if (delayAfter > 0) {
      await page.waitForTimeout(delayAfter);
    }
  }

  // TIMED CHOREOGRAPHY MATCHING NARRATION (t = 8.5s to t = 73.5s -> total 65.0s)

  // 1. Dashboard Overview (Scene 2 narration: 8.5s - 17.0s, total 8.5s)
  console.log('Scene 2: Showing Dashboard and Hybrid Route Banner...');
  await page.evaluate(() => window.moveCursorTo(350, 45)); // Header
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.moveCursorTo(960, 240)); // Active Route: Firebase AI / Cloud Gemini
  await page.waitForTimeout(3000);
  await page.evaluate(() => window.moveCursorTo(380, 420)); // Rapid Field Intake
  await page.waitForTimeout(3000);

  // 2. Field Observation Capture (Scene 3 narration: 17.0s - 27.5s, total 10.5s)
  console.log('Scene 3: Selecting preset scenario and adding vitals...');
  await moveToElement('button:has-text("Industrial Fire")', true, 2000);
  await moveToElement('button:has-text("+ RR > 30")', true, 3000);
  await page.evaluate(() => window.moveCursorTo(480, 560)); // Hover over observation text
  await page.waitForTimeout(3500);
  await moveToElement('button:has-text("Process Instant Triage")', false, 1500);

  // 3. Deterministic START Protocol Execution (Scene 4 narration: 27.5s - 40.0s, total 12.5s)
  console.log('Scene 4: Processing instant triage via deterministic START algorithm...');
  await moveToElement('button:has-text("Process Instant Triage")', true, 3500);
  // Assessment completes, shows IMMEDIATE (RED) card
  await page.evaluate(() => window.moveCursorTo(1350, 380)); // Hover over IMMEDIATE card
  await page.waitForTimeout(3500);
  await page.evaluate(() => window.moveCursorTo(1350, 460)); // Hover over START_3_RESPIRATORY_RATE rule
  await page.waitForTimeout(3500);

  // 4. Blackout Simulation & Offline Resilience (Scene 5 narration: 40.0s - 52.0s, total 12.0s)
  console.log('Scene 5: Simulating communications blackout...');
  await moveToElement('button:has-text("Simulate Blackout")', true, 2500);
  // Airgap banner is now active
  console.log('Scene 5b: Seeding batch while airgapped into IndexedDB...');
  // Scroll down slightly to Telemetry panel
  await page.evaluate(() => window.scrollBy({ top: 600, behavior: 'smooth' }));
  await page.waitForTimeout(1000);
  await moveToElement('button:has-text("Seed 4-Patient Batch")', true, 2500);
  // Scroll back to top
  await page.evaluate(() => window.scrollBy({ top: -600, behavior: 'smooth' }));
  await page.waitForTimeout(1000);
  console.log('Scene 5c: Restoring communications...');
  await moveToElement('button:has-text("Restore Comms")', true, 4000);

  // 5. Traceable Decisions & Supervisor Override (Scene 6 narration: 52.0s - 63.0s, total 11.0s)
  console.log('Scene 6: Demonstrating auditable supervisor review and override...');
  await moveToElement('button:has-text("Override")', true, 1800);
  await moveToElement('input[data-testid="review-override-reason"]', false, 500);
  await page.fill('input[data-testid="review-override-reason"]', 'Re-evaluation: Airway repositioned, RR stabilized to 22/min');
  await page.waitForTimeout(2500);
  await moveToElement('button:has-text("Confirm Assessment")', true, 4500);

  // 6. Resilience Architecture Diagnostics (Scene 7 narration: 63.0s - 73.5s, total 10.5s)
  console.log('Scene 7: Reviewing Resilience Architecture Diagnostics...');
  await page.evaluate(() => window.scrollBy({ top: 900, behavior: 'smooth' }));
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.moveCursorTo(450, 750)); // Session latency
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.moveCursorTo(960, 750)); // Chrome Gemini Nano & Firebase AI
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.moveCursorTo(1450, 750)); // IndexedDB & Firestore sync status
  await page.waitForTimeout(2500);

  console.log('Finishing capture...');
  await context.close();
  await browser.close();

  const files = fs.readdirSync(outputDir);
  console.log('Capture finished! Video file:', files[0]);
}

run().catch(err => {
  console.error('Recording error:', err);
  process.exit(1);
});
