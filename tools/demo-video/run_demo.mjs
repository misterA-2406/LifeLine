import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));

const skipAudio = args.has('--skip-audio');
const skipExistingAudio = args.has('--skip-existing-audio');
const useChrome =
  args.has('--chrome') ||
  process.env.USE_CHROME === '1' ||
  !args.has('--chromium');

function runNode(scriptName, extraArgs = [], extraEnv = {}) {
  execFileSync(process.execPath, [path.join(__dirname, scriptName), ...extraArgs], {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

function runPython(scriptName) {
  const pythonBin = process.env.PYTHON || 'python3';
  execFileSync(pythonBin, [path.join(__dirname, scriptName)], {
    stdio: 'inherit',
    env: process.env,
  });
}

const demoUrl = process.env.DEMO_URL || 'https://lifeline.madnan08122.workers.dev';

if (args.has('--setup-auth')) {
  runNode('record_cinematic_session.js', ['--chrome', '--setup-auth'], { DEMO_URL: demoUrl });
  process.exit(0);
}

const timelinePath = path.join(__dirname, 'audio_scenes', 'timeline.json');
if (!skipAudio) {
  const narArgs = skipExistingAudio ? ['--skip-existing'] : [];
  runNode('generate_narration.js', narArgs);
  runNode('build_audio_track.js');
} else if (!fs.existsSync(timelinePath)) {
  console.error('--skip-audio requires audio_scenes/timeline.json to already exist.');
  process.exit(1);
}

runNode('render_overlay_cards.js');
runNode(
  'record_cinematic_session.js',
  useChrome ? ['--chrome'] : [],
  { DEMO_URL: demoUrl, ...(useChrome ? { USE_CHROME: '1' } : {}) }
);
runPython('assemble_master_video.py');
