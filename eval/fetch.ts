/** Gerçek metinleri sabit bir commit'ten indirir ve SHA-256 ile denetler. Metinler repoya konmaz. */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let repo = '';
function viaGit(path: string): Buffer {
  const git = (...a: string[]) => execFileSync('git', ['-C', repo, ...a], { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'inherit'] });
  if (!repo) {
    repo = mkdtempSync(join(tmpdir(), 'ota-'));
    git('init', '-q');
    git('remote', 'add', 'origin', `https://github.com/${src.repo}.git`);
    git('config', 'remote.origin.promisor', 'true');
    git('fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', src.commit);
  }
  return git('show', `${src.commit}:${path}`);
}

const src = JSON.parse(readFileSync('eval/sources.json', 'utf8'));
mkdirSync('eval/texts', { recursive: true });
let changed = false;
for (const d of src.docs) {
  const out = `eval/texts/${d.id}.md`;
  if (!existsSync(out)) {
    const url = `https://raw.githubusercontent.com/${src.repo}/${src.commit}/${encodeURI(d.path)}`;
    // curl, sistemin vekil sunucu ayarlarını kendiliğinden kullanır.
    try {
      execFileSync('curl', ['-sSfL', '--retry', '4', '--retry-delay', '3', '--retry-all-errors', '-o', out, url], { stdio: 'inherit' });
    } catch {
      // Paylaşılan CI makinelerinde ham dosya adresi sınıra takılabilir; aynı dosyayı git ile al.
      console.log(`${d.id}: doğrudan indirilemedi, git ile alınıyor`);
      writeFileSync(out, viaGit(d.path));
    }
  }
  const sha = createHash('sha256').update(readFileSync(out)).digest('hex');
  if (!d.sha256) { d.sha256 = sha; changed = true; }
  if (d.sha256 !== sha) throw new Error(`${d.id}: SHA-256 uyuşmuyor`);
  console.log(`ok ${d.id}`);
}
if (changed) writeFileSync('eval/sources.json', JSON.stringify(src, null, 2) + '\n');
