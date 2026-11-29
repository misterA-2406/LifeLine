import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEMO_SCENES } from './generate_narration.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const overlaysDir = path.join(__dirname, 'video_overlays');
fs.mkdirSync(overlaysDir, { recursive: true });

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

async function renderOverlays() {
  const chromium = await loadChromium();
  const launchOpts = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  };
  if (process.env.CHROME_PATH) {
    launchOpts.executablePath = process.env.CHROME_PATH;
  } else if (process.env.CHROME_CHANNEL) {
    launchOpts.channel = process.env.CHROME_CHANNEL;
  }

  const browser = await chromium.launch(launchOpts);
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  // 1. Scene 1 Full Intro Title Card
  const scene1Html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          width: 1920px;
          height: 1080px;
          background: radial-gradient(circle at 50% 45%, #131A20 0%, #080B0D 100%);
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #F8F6F0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          position: relative;
        }
        .grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(to right, rgba(20, 184, 166, 0.04) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(20, 184, 166, 0.04) 1px, transparent 1px);
          background-size: 60px 60px;
          mask-image: radial-gradient(circle at center, black 40%, transparent 80%);
        }
        .pulse-circle {
          position: absolute;
          width: 620px;
          height: 620px;
          border-radius: 50%;
          border: 1px solid rgba(220, 38, 38, 0.16);
          box-shadow: 0 0 80px rgba(220, 38, 38, 0.08);
        }
        .container {
          position: relative;
          z-index: 10;
          text-align: center;
          max-width: 1460px;
          padding: 0 40px;
        }
        .pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 9px 24px;
          background: rgba(14, 90, 80, 0.25);
          border: 1px solid rgba(20, 184, 166, 0.45);
          border-radius: 9999px;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #2DD4BF;
          margin-bottom: 32px;
        }
        .pill-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #DC2626;
          box-shadow: 0 0 10px #DC2626;
        }
        h1 {
          font-size: 84px;
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.08;
          color: #FAF8F5;
          margin-bottom: 24px;
          text-shadow: 0 4px 30px rgba(0, 0, 0, 0.8);
        }
        h1 span { color: #F87171; }
        p.sub {
          font-size: 30px;
          font-weight: 400;
          color: #94A3B8;
          max-width: 1040px;
          margin: 0 auto 44px;
          line-height: 1.4;
        }
        .meta-strip {
          display: inline-flex;
          align-items: center;
          gap: 28px;
          padding: 15px 34px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 14px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 14px;
          color: #CBD5E1;
        }
        .meta-item { display: flex; align-items: center; gap: 8px; }
        .meta-item strong { color: #38BDF8; font-weight: 600; }
      </style>
    </head>
    <body>
      <div class="grid"></div>
      <div class="pulse-circle"></div>
      <div class="container">
        <div class="pill">
          <div class="pill-dot"></div>
          #BuildHybridAI 2026 · Web / Chrome Track
        </div>
        <h1>WHEN COMMUNICATIONS <span>FAIL</span></h1>
        <p class="sub">Lifeline Hybrid — Offline-First Field Triage &amp; Edge-to-Cloud AI</p>
        <div class="meta-strip">
          <div class="meta-item"><span>PROTOCOL:</span> <strong>START_ADULT_V1</strong></div>
          <div class="meta-item"><span>EDGE AI:</span> <strong>GEMINI NANO (ON_DEVICE)</strong></div>
          <div class="meta-item"><span>CLOUD &amp; SECURITY:</span> <strong>FIREBASE AI · FIR-5013D · APP CHECK</strong></div>
        </div>
      </div>
    </body>
    </html>
  `;
  await page.setContent(scene1Html);
  await page.screenshot({ path: path.join(overlaysDir, 'title_scene_1.png') });
  console.log('✓ Rendered title_scene_1.png');

  // 2. Scene 8 Full Outro Card
  const scene8Html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          width: 1920px;
          height: 1080px;
          background: radial-gradient(circle at 50% 50%, #0F1D1A 0%, #070B0A 100%);
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #F8F6F0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          position: relative;
        }
        .grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(to right, rgba(20, 184, 166, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(20, 184, 166, 0.05) 1px, transparent 1px);
          background-size: 60px 60px;
        }
        .container {
          position: relative;
          z-index: 10;
          text-align: center;
          max-width: 1540px;
          padding: 0 40px;
        }
        .badge {
          display: inline-block;
          padding: 8px 24px;
          background: rgba(14, 90, 80, 0.35);
          border: 1px solid rgba(45, 212, 191, 0.5);
          border-radius: 9999px;
          font-size: 15px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #2DD4BF;
          margin-bottom: 26px;
        }
        h1 {
          font-size: 94px;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #FAF8F5;
          margin-bottom: 18px;
          text-shadow: 0 4px 40px rgba(0, 0, 0, 0.8);
        }
        .quote {
          font-size: 34px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          margin-bottom: 48px;
          background: linear-gradient(135deg, #FAF8F5 0%, #94A3B8 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .cards {
          display: flex;
          gap: 20px;
          justify-content: center;
          margin-bottom: 42px;
        }
        .card {
          padding: 18px 22px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          text-align: left;
          width: 340px;
        }
        .card-num {
          font-family: ui-monospace, SFMono-Regular, monospace;
          font-size: 12px;
          color: #2DD4BF;
          margin-bottom: 6px;
        }
        .card-title {
          font-size: 16px;
          font-weight: 700;
          color: #FAF8F5;
          margin-bottom: 6px;
        }
        .card-desc {
          font-size: 13px;
          color: #94A3B8;
          line-height: 1.4;
        }
        .links {
          display: inline-flex;
          gap: 28px;
          padding: 12px 28px;
          background: rgba(15, 23, 26, 0.85);
          border: 1px solid rgba(45, 212, 191, 0.3);
          border-radius: 12px;
          font-family: ui-monospace, SFMono-Regular, monospace;
          font-size: 14px;
          color: #E2E8F0;
          margin-bottom: 20px;
        }
        .links strong { color: #2DD4BF; }
        .footer {
          font-size: 14px;
          color: #64748B;
          letter-spacing: 0.05em;
        }
      </style>
    </head>
    <body>
      <div class="grid"></div>
      <div class="container">
        <div class="badge">LIVE VERIFIED RUNTIME · #BUILDHYBRIDAI 2026</div>
        <h1>LIFELINE HYBRID</h1>
        <div class="quote">“When communications fail, care continues.”</div>
        <div class="cards">
          <div class="card">
            <div class="card-num">01 / HYBRID AI (FIREBASE/AI)</div>
            <div class="card-title">Nano + Cloud Gemini</div>
            <div class="card-desc">InferenceMode.PREFER_ON_DEVICE runs gemini-nano on-device and gemini-3.5-flash-lite in cloud.</div>
          </div>
          <div class="card">
            <div class="card-num">02 / CLINICAL SAFETY</div>
            <div class="card-title">START_ADULT_V1 &amp; Override</div>
            <div class="card-desc">Deterministic rule path assigns P1 RED Tag; supervisor confirm &amp; override require justification.</div>
          </div>
          <div class="card">
            <div class="card-num">03 / BLACKOUT RESILIENCE</div>
            <div class="card-title">IndexedDB → Firestore</div>
            <div class="card-desc">Zero-egress Airgap Shield writes ahead to IndexedDB and auto-syncs to Cloud Firestore on reconnect.</div>
          </div>
          <div class="card">
            <div class="card-num">04 / ENFORCED SECURITY</div>
            <div class="card-title">App Check &amp; Auth (fir-5013d)</div>
            <div class="card-desc">Firebase Auth isolation, enforced reCAPTCHA Enterprise App Check, and live provenance telemetry.</div>
          </div>
        </div>
        <div class="links">
          <span>LIVE: <strong>https://lifeline.madnan08122.workers.dev</strong></span>
          <span>FIREBASE: <strong>fir-5013d</strong></span>
          <span>REPO: <strong>github.com/misterA-2406/LifeLine</strong></span>
        </div>
        <div class="footer">#BuildHybridAI 2026 · Web / Chrome Track · Apache 2.0</div>
      </div>
    </body>
    </html>
  `;
  await page.setContent(scene8Html);
  await page.screenshot({ path: path.join(overlaysDir, 'title_scene_8.png') });
  console.log('✓ Rendered title_scene_8.png');

  // 3. Lower-Third Badges for UI Scenes 2 to 7 (Transparent PNGs)
  const lowerThirds = DEMO_SCENES.filter((s) => s.kind === 'ui');

  for (const lt of lowerThirds) {
    const badgeHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            width: 1920px;
            height: 1080px;
            background: transparent;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            position: relative;
            overflow: hidden;
          }
          .lower-third {
            position: absolute;
            left: 44px;
            bottom: 40px;
            background: rgba(14, 20, 24, 0.92);
            backdrop-filter: blur(16px);
            border: 1.5px solid rgba(20, 184, 166, 0.35);
            border-left: 6px solid #14B8A6;
            border-radius: 16px;
            padding: 18px 30px;
            box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
            display: inline-flex;
            flex-direction: column;
            gap: 5px;
            max-width: 960px;
          }
          .step-pill {
            font-family: ui-monospace, SFMono-Regular, monospace;
            font-size: 13px;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #2DD4BF;
          }
          .title {
            font-size: 26px;
            font-weight: 800;
            letter-spacing: -0.01em;
            color: #FFFFFF;
          }
          .sub {
            font-size: 14px;
            font-weight: 400;
            color: #CBD5E1;
            line-height: 1.35;
          }
        </style>
      </head>
      <body>
        <div class="lower-third">
          <div class="step-pill">${lt.step}</div>
          <div class="title">${lt.title}</div>
          <div class="sub">${lt.sub}</div>
        </div>
      </body>
      </html>
    `;
    await page.setContent(badgeHtml);
    await page.screenshot({
      path: path.join(overlaysDir, `badge_scene_${lt.id}.png`),
      omitBackground: true,
    });
    console.log(`✓ Rendered badge_scene_${lt.id}.png`);
  }

  await browser.close();
  console.log('All overlay graphics successfully created!');
}

renderOverlays().catch((err) => {
  console.error('Overlay rendering error:', err);
  process.exit(1);
});
