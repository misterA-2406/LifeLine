import fs from 'node:fs';
import { chromium } from '/usr/local/share/bun-global/node_modules/playwright-core/index.mjs';

const overlaysDir = './video_overlays';
fs.mkdirSync(overlaysDir, { recursive: true });

async function renderOverlays() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  // 1. Scene 1 Full Title Card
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
          width: 600px;
          height: 600px;
          border-radius: 50%;
          border: 1px solid rgba(220, 38, 38, 0.15);
          box-shadow: 0 0 80px rgba(220, 38, 38, 0.08);
        }
        .container {
          position: relative;
          z-index: 10;
          text-align: center;
          max-width: 1400px;
          padding: 0 40px;
        }
        .pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 8px 22px;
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
          font-size: 82px;
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.08;
          color: #FAF8F5;
          margin-bottom: 24px;
          text-shadow: 0 4px 30px rgba(0, 0, 0, 0.8);
        }
        h1 span {
          color: #F87171;
        }
        p.sub {
          font-size: 30px;
          font-weight: 400;
          color: #94A3B8;
          max-width: 980px;
          margin: 0 auto 44px;
          line-height: 1.4;
        }
        .meta-strip {
          display: inline-flex;
          align-items: center;
          gap: 28px;
          padding: 14px 32px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 14px;
          color: #CBD5E1;
        }
        .meta-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .meta-item strong {
          color: #38BDF8;
          font-weight: 600;
        }
      </style>
    </head>
    <body>
      <div class="grid"></div>
      <div class="pulse-circle"></div>
      <div class="container">
        <div class="pill">
          <div class="pill-dot"></div>
          #BuildHybridAI 2026 · Web & Chrome Track
        </div>
        <h1>WHEN COMMUNICATIONS <span>FAIL</span></h1>
        <p class="sub">Offline-First Emergency Field Triage & Hybrid AI Architecture</p>
        <div class="meta-strip">
          <div class="meta-item"><span>ENGINE:</span> <strong>DETERMINISTIC START_ADULT_V1</strong></div>
          <div class="meta-item"><span>LOCAL AI:</span> <strong>CHROME GEMINI NANO</strong></div>
          <div class="meta-item"><span>CLOUD:</span> <strong>FIREBASE AI & FIRESTORE</strong></div>
        </div>
      </div>
    </body>
    </html>
  `;
  await page.setContent(scene1Html);
  await page.screenshot({ path: `${overlaysDir}/title_scene_1.png` });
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
          max-width: 1500px;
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
          margin-bottom: 28px;
        }
        h1 {
          font-size: 96px;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #FAF8F5;
          margin-bottom: 24px;
          text-shadow: 0 4px 40px rgba(0, 0, 0, 0.8);
        }
        .quote {
          font-size: 38px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #F8FAFC;
          margin-bottom: 56px;
          background: linear-gradient(135deg, #FAF8F5 0%, #94A3B8 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .cards {
          display: flex;
          gap: 20px;
          justify-content: center;
          margin-bottom: 48px;
        }
        .card {
          padding: 16px 24px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 12px;
          text-align: left;
          width: 320px;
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
          margin-bottom: 4px;
        }
        .card-desc {
          font-size: 13px;
          color: #94A3B8;
          line-height: 1.35;
        }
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
        <div class="badge">MISSION VERIFIED · COMPETITION SUBMISSION</div>
        <h1>LIFELINE HYBRID</h1>
        <div class="quote">“When communications fail, care continues.”</div>
        <div class="cards">
          <div class="card">
            <div class="card-num">01 / LOCAL RESILIENCE</div>
            <div class="card-title">IndexedDB Write-Ahead</div>
            <div class="card-desc">Zero data loss during full blackout. Local operations persist unconditionally.</div>
          </div>
          <div class="card">
            <div class="card-num">02 / CLINICAL GOVERNANCE</div>
            <div class="card-title">Deterministic Protocol</div>
            <div class="card-desc">START algorithm governs all tags. AI extracts observations, never assigns tags.</div>
          </div>
          <div class="card">
            <div class="card-num">03 / CONFLICT-FREE SYNC</div>
            <div class="card-title">Firestore Reconnect</div>
            <div class="card-desc">Idempotent queue flush automatically synchronizes with disaster command center.</div>
          </div>
          <div class="card">
            <div class="card-num">04 / TRACEABILITY</div>
            <div class="card-title">Immutable Audit Trail</div>
            <div class="card-desc">Full decision path recorded; supervisor overrides require documented justification.</div>
          </div>
        </div>
        <div class="footer">#BuildHybridAI 2026 · Built with Chrome Built-in AI & Firebase</div>
      </div>
    </body>
    </html>
  `;
  await page.setContent(scene8Html);
  await page.screenshot({ path: `${overlaysDir}/title_scene_8.png` });
  console.log('✓ Rendered title_scene_8.png');

  // 3. Lower-Third Badges for Scenes 2 to 7 (Transparent PNGs)
  const lowerThirds = [
    {
      id: 2,
      step: '01 · PLATFORM ARCHITECTURE',
      title: 'LIFELINE HYBRID',
      sub: 'Offline-first emergency triage and field decision support'
    },
    {
      id: 3,
      step: '02 · FIELD INTAKE',
      title: 'CAPTURE FIELD OBSERVATIONS',
      sub: 'Structured vital findings • Mass-casualty scenario presets • Voice dictation'
    },
    {
      id: 4,
      step: '03 · CLINICAL INTEGRITY',
      title: 'DETERMINISTIC TRIAGE PROTOCOL',
      sub: 'AI organizes observations • Hard START algorithm assigns priority'
    },
    {
      id: 5,
      step: '04 · AIRGAP RESILIENCE',
      title: 'CONNECTIVITY LOST → RESTORED',
      sub: 'Local operations continue • Write-ahead commit • Seamless sync'
    },
    {
      id: 6,
      step: '05 · AUDIT & GOVERNANCE',
      title: 'TRACEABLE DECISIONS',
      sub: 'Full rule execution trace • Mandatory supervisor override justification'
    },
    {
      id: 7,
      step: '06 · HYBRID ARCHITECTURE',
      title: 'RESILIENCE BY DESIGN',
      sub: 'Chrome Gemini Nano • Firebase AI Logic • Firestore & IndexedDB'
    }
  ];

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
            left: 48px;
            bottom: 48px;
            background: rgba(14, 20, 24, 0.92);
            backdrop-filter: blur(16px);
            border: 1.5px solid rgba(20, 184, 166, 0.35);
            border-left: 6px solid #14B8A6;
            border-radius: 16px;
            padding: 20px 32px;
            box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
            display: inline-flex;
            flex-direction: column;
            gap: 6px;
            max-width: 900px;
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
            font-size: 28px;
            font-weight: 800;
            letter-spacing: -0.01em;
            color: #FFFFFF;
          }
          .sub {
            font-size: 15px;
            font-weight: 400;
            color: #94A3B8;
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
    await page.screenshot({ path: `${overlaysDir}/badge_scene_${lt.id}.png`, omitBackground: true });
    console.log(`✓ Rendered badge_scene_${lt.id}.png`);
  }

  await browser.close();
  console.log('All overlay graphics successfully created!');
}

renderOverlays().catch(err => {
  console.error('Overlay rendering error:', err);
  process.exit(1);
});
