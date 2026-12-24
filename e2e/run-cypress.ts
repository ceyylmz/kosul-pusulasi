/** Test sunucusunu açar, Cypress'i koşar. Video: cypress/videos/demo.cy.ts.mp4 */
import { spawn, spawnSync } from 'node:child_process';
import { start } from './server.ts';

const built = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' });
if (built.status) process.exit(built.status);
const server = await start();
const run = spawn('npx', ['cypress', 'run', ...process.argv.slice(2)], { stdio: 'inherit' });
run.on('exit', (code) => { server.close(); process.exit(code ?? 1); });
