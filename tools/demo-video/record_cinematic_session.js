import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { DEMO_SCENES } from './generate_narration.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(__dirname, 'raw_recordings');
const timelinePath = path.join(__dirname, 'audio_scenes', 'timeline.json');
const defaultProfileDir = path.join(__dirname, '.chrome-demo-profile');

async function loadChromium() {
  for (const mod of [
    'playwright',
    'playwright-core',
    '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs',
  ]) {
    try {
      const m = await import(mod);
      if (m?.chromium) return m.chromium;
    } catch {
      // try next
    }
  }
  throw new Error(
    'Playwright not found. Install locally with: npm install --no-save playwright'
  );
}

function loadUiTimeline() {
  if (fs.existsSync(timelinePath)) {
    const parsed = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
    const map = {};
    for (const s of parsed.scenes || []) {
      map[s.id] = s.slotDurationSec * 1000;
    }
    return map;
  }
  const fallback = {};
  for (const s of DEMO_SCENES) {
    fallback[s.id] = s.minDurationSec * 1000;
  }
  return fallback;
}

function promptEnter(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, () => {
      rl.close();
      resolve();
    });
  });
}

async function run() {
  const args = new Set(process.argv.slice(2));
  const setupAuth = args.has('--setup-auth') || process.env.SETUP_AUTH === '1';
  const useChrome =
    args.has('--chrome') ||
    process.env.USE_CHROME === '1' ||
    Boolean(process.env.CHROME_PATH) ||
    Boolean(process.env.CHROME_USER_DATA_DIR);
  const headless =
    setupAuth ? false : process.env.HEADLESS === 'true' ? true : !useChrome;
  const demoUrl = process.env.DEMO_URL || 'https://lifeline.madnan08122.workers.dev';
  const userDataDir = process.env.CHROME_USER_DATA_DIR || (useChrome ? defaultProfileDir : '');

  const chromium = await loadChromium();

  const launchArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--window-size=1920,1080',
    '--enable-features=PromptAPIForGeminiNano,OptimizationGuideOnDeviceModel',
  ];
  if (process.env.CHROME_PROFILE_DIR) {
    launchArgs.push(`--profile-directory=${process.env.CHROME_PROFILE_DIR}`);
  }

  let browser = null;
  let context = null;

  if (setupAuth) {
    const profileDir = userDataDir || defaultProfileDir;
    fs.mkdirSync(profileDir, { recursive: true });
    console.log(`Opening Chrome profile (${profileDir}) for one-time Auth & Gemini Nano setup...`);
    context = await chromium.launchPersistentContext(profileDir, {
      headless: false,
      channel: process.env.CHROME_PATH ? undefined : process.env.CHROME_CHANNEL || 'chrome',
      executablePath: process.env.CHROME_PATH || undefined,
      viewport: { width: 1920, height: 1080 },
      args: launchArgs,
    });
    const page = context.pages()[0] || (await context.newPage());
    await page.goto(demoUrl, { waitUntil: 'domcontentloaded' });
    console.log('\n=== ONE-TIME CHROME PROFILE CHECKLIST ===');
    console.log(`1. Sign in via Google ("Sign in for Cloud Firestore") on ${demoUrl}`);
    console.log('2. Scroll to Runtime Telemetry & Resilience:');
    console.log('   - Verify Chrome Gemini Nano: available (click Download Gemini Nano if downloadable)');
    console.log('   - Verify App Check Status: reCAPTCHA active');
    console.log('3. Optional: Open "Resilience & AI" -> "Reset Local Records" for a clean demo slate.');
    await promptEnter('\nPress ENTER here once signed in and ready (this saves your Chrome session)... ');
    await context.close();
    console.log('✓ Profile saved! Run without --setup-auth to record the demo.');
    return;
  }

  fs.mkdirSync(outputDir, { recursive: true });
  for (const f of fs.readdirSync(outputDir)) {
    fs.unlinkSync(path.join(outputDir, f));
  }

  const slotMs = loadUiTimeline();
  console.log(`Target URL: ${demoUrl}`);
  console.log(`Browser mode: ${useChrome ? 'Real Google Chrome' : 'Playwright Chromium'} (headless=${headless})`);

  if (userDataDir) {
    fs.mkdirSync(userDataDir, { recursive: true });
    context = await chromium.launchPersistentContext(userDataDir, {
      headless,
      channel: process.env.CHROME_PATH ? undefined : process.env.CHROME_CHANNEL || 'chrome',
      executablePath: process.env.CHROME_PATH || undefined,
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      recordVideo: {
        dir: outputDir,
        size: { width: 1920, height: 1080 },
      },
      args: launchArgs,
    });
  } else {
    browser = await chromium.launch({
      headless,
      channel: process.env.CHROME_PATH ? undefined : process.env.CHROME_CHANNEL || (useChrome ? 'chrome' : undefined),
      executablePath: process.env.CHROME_PATH || undefined,
      args: launchArgs,
    });
    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      recordVideo: {
        dir: outputDir,
        size: { width: 1920, height: 1080 },
      },
    });
  }

  const page = context.pages()[0] || (await context.newPage());
  const recordingCreatedAtMs = Date.now();

  console.log(`Navigating to ${demoUrl}...`);
  await page.goto(demoUrl, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="connectivity-status-badge"]', { timeout: 20000 });
  await page.waitForSelector('[data-testid="intake-textarea"]', { timeout: 20000 });
  await page.waitForTimeout(800);

  // Inject smooth animated cursor & click ripple
  await page.evaluate(() => {
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.style.position = 'fixed';
    cursor.style.top = '0';
    cursor.style.left = '0';
    cursor.style.width = '24px';
    cursor.style.height = '24px';
    cursor.style.borderRadius = '50%';
    cursor.style.backgroundColor = 'rgba(14, 90, 80, 0.35)';
    cursor.style.border = '2.5px solid #0E5A50';
    cursor.style.boxShadow = '0 0 14px rgba(14, 90, 80, 0.55)';
    cursor.style.pointerEvents = 'none';
    cursor.style.zIndex = '999999';
    cursor.style.transition =
      'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1), background-color 0.2s';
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
      cursor.style.transform = `translate(${Math.round(x - 12)}px, ${Math.round(y - 12)}px)`;
    };

    window.pulseCursor = () => {
      cursor.style.backgroundColor = 'rgba(220, 38, 38, 0.78)';
      setTimeout(() => {
        cursor.style.backgroundColor = 'rgba(14, 90, 80, 0.35)';
      }, 320);
    };
  });

  async function hoverElement(selector, durationMs = 1000) {
    const el = await page.$(selector);
    if (!el) {
      console.log(`[warn] Element not found for hover: ${selector}`);
      if (durationMs > 0) await page.waitForTimeout(durationMs);
      return false;
    }
    await el.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(250);
    const box = await el.boundingBox();
    if (box) {
      await page.evaluate(
        ({ x, y }) => window.moveCursorTo(x, y),
        { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      );
    }
    if (durationMs > 0) await page.waitForTimeout(durationMs);
    return true;
  }

  async function clickElement(selector, delayAfterMs = 800) {
    const el = await page.$(selector);
    if (!el) {
      console.log(`[warn] Element not found for click: ${selector}`);
      if (delayAfterMs > 0) await page.waitForTimeout(delayAfterMs);
      return false;
    }
    await el.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(250);
    const box = await el.boundingBox();
    if (box) {
      await page.evaluate(
        ({ x, y }) => window.moveCursorTo(x, y),
        { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      );
      await page.waitForTimeout(420);
      await page.evaluate(() => window.pulseCursor());
    }
    await el.click();
    if (delayAfterMs > 0) await page.waitForTimeout(delayAfterMs);
    return true;
  }

  async function finishSceneBudget(sceneStartMs, budgetMs) {
    const elapsed = Date.now() - sceneStartMs;
    const remaining = budgetMs - elapsed;
    if (remaining > 50) {
      await page.waitForTimeout(remaining);
    } else if (remaining < -500) {
      console.log(`[timing] Scene overran budget by ${Math.abs(Math.round(remaining))}ms`);
    }
  }

  const scene2StartMs = Date.now();
  const trimStartSec = Number(((scene2StartMs - recordingCreatedAtMs) / 1000).toFixed(3));

  // ── SCENE 2: Pillar 1 — Authenticated Hybrid Ready State ──
  console.log(`Scene 2 (budget ${slotMs[2]}ms): Authenticated Hybrid Ready State...`);
  await hoverElement('[data-testid="connectivity-status-badge"]', 2800);
  await hoverElement('[data-testid="pending-sync-count"]', 2600);
  const signedInEmail = await page.$('text=madnan08122@gmail.com');
  if (signedInEmail) {
    await hoverElement('text=madnan08122@gmail.com', 2800);
  } else if (await page.$('[data-testid="firebase-signout-btn"]')) {
    await hoverElement('[data-testid="firebase-signout-btn"]', 2800);
  } else {
    await hoverElement('[data-testid="firebase-signin-btn"]', 2200);
  }
  await hoverElement('#hybrid-pipeline-heading', 3000);
  await finishSceneBudget(scene2StartMs, slotMs[2]);

  // ── SCENE 3: Pillar 2 — True Hybrid Edge-to-Cloud AI (firebase/ai) ──
  const scene3StartMs = Date.now();
  console.log(`Scene 3 (budget ${slotMs[3]}ms): Hybrid Edge-to-Cloud AI (Industrial Fire / Burn)...`);
  await clickElement('button[data-testid="preset-btn-mass_casualty_burn"]', 1800);
  await hoverElement('[data-testid="intake-textarea"]', 2400);
  await clickElement('button[data-testid="intake-submit-btn"]', 500);

  // Wait for stepper & inference completion
  await page.waitForSelector('[data-testid="triage-urgency-badge"]', { timeout: 25000 });
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="inference-loading-stepper"]'),
    { timeout: 25000 }
  ).catch(() => {});
  await page.waitForTimeout(1000);

  await hoverElement('[data-testid="triage-inference-mode-badge"]', 3800);
  await hoverElement('[data-testid="triage-latency-value"]', 2600);
  // Highlight Cloud Receiving Logistics Checklist if cloud synthesis ran on this card
  const cloudChecklist = await page.$('text=Cloud Receiving Logistics Checklist');
  if (cloudChecklist) {
    await hoverElement('text=Cloud Receiving Logistics Checklist', 3200);
  }
  await finishSceneBudget(scene3StartMs, slotMs[3]);

  // ── SCENE 4: Pillar 3 — Deterministic Clinical Safety (START_ADULT_V1) & Supervisor Override ──
  const scene4StartMs = Date.now();
  console.log(`Scene 4 (budget ${slotMs[4]}ms): Deterministic START_ADULT_V1 & Supervisor Override...`);
  await hoverElement('[data-testid="triage-urgency-badge"]', 2800);
  await hoverElement('text=START_ADULT_V1 Decision Audit Path', 3500);
  await clickElement('button[data-testid="review-confirm-btn"]', 2200);
  await clickElement('button[data-testid="review-override-btn"]', 1200);
  await page.selectOption('[data-testid="review-override-select"]', 'DELAYED').catch(() => {});
  await page.waitForTimeout(600);
  await clickElement('input[data-testid="review-override-reason"]', 400);
  await page.fill(
    'input[data-testid="review-override-reason"]',
    'Re-evaluation: Airway repositioned, RR stabilized to 24/min'
  );
  await page.waitForTimeout(1800);
  await clickElement('button[data-testid="review-override-submit"]', 2200);
  await finishSceneBudget(scene4StartMs, slotMs[4]);

  // ── SCENE 5: Pillar 4 — Comms Blackout & IndexedDB -> Cloud Firestore Sync ──
  const scene5StartMs = Date.now();
  console.log(`Scene 5 (budget ${slotMs[5]}ms): Comms Blackout & Write-Ahead IndexedDB Sync...`);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(900);
  await clickElement('button[data-testid="simulate-offline-toggle"]', 2200);
  await hoverElement('[data-testid="system-state-banner"]', 2200);

  await clickElement('button[data-testid="preset-btn-cardiac_shock"]', 1500);
  await clickElement('button[data-testid="intake-submit-btn"]', 600);
  await page.waitForSelector('[data-testid="triage-sync-badge"]', { timeout: 20000 });
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="inference-loading-stepper"]'),
    { timeout: 20000 }
  ).catch(() => {});
  await hoverElement('[data-testid="triage-sync-badge"]', 2800);
  await hoverElement('[data-testid="pending-sync-count"]', 2200);

  // Restore Comms -> Automatic Cloud Firestore sync
  await clickElement('button[data-testid="simulate-offline-toggle"]', 3500);
  await hoverElement('[data-testid="pending-sync-count"]', 2200);
  await finishSceneBudget(scene5StartMs, slotMs[5]);

  // ── SCENE 6: Pillar 5 — Runtime Telemetry & Enforced App Check ──
  const scene6StartMs = Date.now();
  console.log(`Scene 6 (budget ${slotMs[6]}ms): Runtime Telemetry, App Check & Health Check...`);
  await hoverElement('#telemetry-panel-heading', 1600);
  await hoverElement('text=Chrome Gemini Nano', 2600);
  await hoverElement('[data-testid="appcheck-status-badge"]', 2800);
  await hoverElement('text=IndexedDB & Firestore', 2600);
  await hoverElement('[data-testid="live-provenance-telemetry-strip"]', 3200);
  await clickElement('button[data-testid="firebase-ai-health-check-btn"]', 500);
  await page.waitForSelector('[data-testid="firebase-ai-health-report"]', { timeout: 15000 }).catch(() => {});
  await hoverElement('[data-testid="firebase-ai-health-report"]', 3000);
  await finishSceneBudget(scene6StartMs, slotMs[6]);

  // ── SCENE 7: Tactical Triage Queue & Audit Trail ──
  const scene7StartMs = Date.now();
  console.log(`Scene 7 (budget ${slotMs[7]}ms): Tactical Triage Queue & Priority Audit...`);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(700);
  await clickElement('button:has-text("Triage Queue")', 2200);
  await hoverElement('text=Tactical Triage Queue', 2500);
  const inspectBtn = await page.$('button:has-text("Inspect Audit")');
  if (inspectBtn) {
    await clickElement('button:has-text("Inspect Audit")', 3200);
  }
  await finishSceneBudget(scene7StartMs, slotMs[7]);

  const recordingMeta = {
    demoUrl,
    useChrome,
    trimStartSec,
    recordedUiSec: Number(((Date.now() - scene2StartMs) / 1000).toFixed(3)),
  };
  fs.writeFileSync(
    path.join(outputDir, 'recording_meta.json'),
    JSON.stringify(recordingMeta, null, 2)
  );

  console.log('Finishing capture...');
  await context.close();
  if (browser) await browser.close();

  const files = fs.readdirSync(outputDir).filter((f) => f.endsWith('.webm'));
  console.log('Capture finished! Video file:', files[0]);
}

run().catch((err) => {
  console.error('Recording error:', err);
  process.exit(1);
});
