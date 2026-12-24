/** Test sunucusunu açar, Cypress'i koşar. Video: cypress/videos/demo.cy.ts.mp4 */
import { spawn, spawnSync } from 'node:child_process';
import { start } from './server.ts';

const shell = process.platform === 'win32'; // npx, Windows'ta .cmd dosyasıdır
const built = spawnSync(process.execPath, ['scripts/build.ts'], { stdio: 'inherit' });
if (built.status) process.exit(built.status);
const server = await start();
const run = spawn('npx', ['cypress', 'run', ...process.argv.slice(2)], { stdio: 'inherit', shell });
run.on('exit', (code) => { server.close(); process.exit(code ?? 1); });
