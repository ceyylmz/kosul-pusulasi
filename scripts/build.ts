import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
const common = { bundle: true, target: 'chrome123', outdir: 'dist', logLevel: 'info', legalComments: 'none' } as const;
// İçerik betikleri modül olamaz; panel ve arka plan modüldür.
await build({ ...common, format: 'iife', entryPoints: { content: 'src/content/content.ts', agent: 'src/content/agent.ts' } });
await build({ ...common, format: 'esm', entryPoints: { panel: 'src/panel/panel.ts', background: 'src/background/background.ts' } });
for (const f of ['manifest.json', 'panel/panel.html', 'panel/panel.css']) cpSync(`src/${f}`, `dist/${f.split('/').pop()}`);
cpSync('src/icons', 'dist', { recursive: true });
