import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const genScript = path.join(__dirname, 'generate_narration.js');

console.log('Resuming missing audio scenes and rebuilding timeline.json...');
execFileSync(process.execPath, [genScript, '--skip-existing', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
