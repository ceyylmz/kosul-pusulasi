/** Gerçek metinleri sabit bir commit'ten indirir ve SHA-256 ile denetler. Metinler repoya konmaz. */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const src = JSON.parse(readFileSync('eval/sources.json', 'utf8'));
mkdirSync('eval/texts', { recursive: true });
let changed = false;
for (const d of src.docs) {
  const out = `eval/texts/${d.id}.md`;
  if (!existsSync(out)) {
    const url = `https://raw.githubusercontent.com/${src.repo}/${src.commit}/${encodeURI(d.path)}`;
    // curl, sistemin vekil sunucu ayarlarını kendiliğinden kullanır.
    execFileSync('curl', ['-sSfL', '-o', out, url]);
  }
  const sha = createHash('sha256').update(readFileSync(out)).digest('hex');
  if (!d.sha256) { d.sha256 = sha; changed = true; }
  if (d.sha256 !== sha) throw new Error(`${d.id}: SHA-256 uyuşmuyor`);
  console.log(`ok ${d.id}`);
}
if (changed) writeFileSync('eval/sources.json', JSON.stringify(src, null, 2) + '\n');
