/**
 * Kullanım:  npm run eval              yerel kural katmanı (anahtarsız)
 *            npm run eval -- --llm     kendi anahtarınızla: LLM_BASE_URL, LLM_MODEL, LLM_API_KEY
 */
import { writeFileSync } from 'node:fs';
import { analyze } from '../src/core/pipeline.ts';
import { openAiCompatible } from '../src/core/llm.ts';
import { byId, CATEGORY_IDS } from '../src/core/taxonomy.ts';
import type { CategoryId, Finding } from '../src/core/types.ts';
import { loadCapture, loadGold, sources } from './load.ts';

const useLlm = process.argv.includes('--llm');
const { LLM_BASE_URL = '', LLM_MODEL = '', LLM_API_KEY = '' } = process.env;

/** Her isteğin durumunu ekrana yazar; beklerken neyin beklendiği görünsün. Anahtarı yazmaz. */
let count = 0;
const logged: typeof fetch = async (url, init) => {
  const n = ++count, t = Date.now();
  const sec = () => `${Math.round((Date.now() - t) / 1000)} sn`;
  const tick = setInterval(() => console.error(`  istek ${n}: yanıt bekleniyor, ${sec()}`), 15_000);
  try {
    const res = await fetch(url, init);
    console.error(`  istek ${n}: HTTP ${res.status}, ${sec()}`);
    if (!res.ok) console.error(`    ${(await res.clone().text()).replace(/\s+/g, ' ').slice(0, 400)}`);
    if (res.status === 429 || res.status === 503) console.error('    Sınır veya yoğunluk: bekleyip yeniden denenecek (5, 20, 45 sn).');
    return res;
  } catch (e) {
    console.error(`  istek ${n}: ${e instanceof Error && e.name === 'TimeoutError' ? '120 saniyede yanıt gelmedi' : e}`);
    throw e;
  } finally { clearInterval(tick); }
};
const llm = useLlm ? openAiCompatible({ baseURL: LLM_BASE_URL, model: LLM_MODEL, apiKey: LLM_API_KEY }, logged) : undefined;

type Tally = { tp: number; fp: number; fn: number };
const zero = (): Tally => ({ tp: 0, fp: 0, fn: 0 });
const pct = (a: number, b: number) => (b ? `%${Math.round((100 * a) / b)}` : '–');
const row = (name: string, t: Tally) => `| ${name} | ${t.tp} | ${t.fn} | ${t.fp} | ${pct(t.tp, t.tp + t.fp)} | ${pct(t.tp, t.tp + t.fn)} |`;
const short = (s: string) => { const w = s.replace(/\|/g, '/').split(/\s+/); return w.slice(0, 9).join(' ') + (w.length > 9 ? ' …' : ''); };

const bySet = { gelistirme: zero(), ayrilmis: zero() };
const total = zero(), presence = zero(), verifiedOnly = zero();
const perDoc: string[] = [], details: string[] = [];
const perCat = new Map<CategoryId, Tally>(CATEGORY_IDS.map((c) => [c, zero()]));

for (const d of sources.docs) {
  const cap = loadCapture(d);
  const gold = loadGold(cap, d.id);
  if (llm) console.error(`${d.title} inceleniyor…`);
  const rep = await analyze(cap, llm ? { llm } : {});
  if (rep.coverage < 1) {
    // Eksik okunan metni "kaçırıldı" saymak sonucu bozar; yarım sonuç yazma.
    console.error(`DURDU: model ${d.title} metninin yalnızca %${Math.round(rep.coverage * 100)} kadarını okudu. ${rep.limits.join(' ')}`);
    process.exit(1);
  }
  // Birim: (kategori, paragraf). Aynı paragraftaki tekrarlar tek sayılır.
  const uniq = (fs: Finding[]) => new Map(fs.map((f) => [`${f.category}#${f.blockId}`, f]));
  const judge = (fs: Finding[]) => {
    const pred = uniq(fs), keys = new Set(gold.map((g) => `${g.category}#${g.blockId}`));
    const need = gold.filter((g) => !g.optional);
    return {
      caught: need.filter((g) => pred.has(`${g.category}#${g.blockId}`)),
      missed: need.filter((g) => !pred.has(`${g.category}#${g.blockId}`)),
      false: [...pred].filter(([k]) => !keys.has(k)).map(([, f]) => f),
    };
  };
  const j = judge(rep.findings), v = judge(rep.findings.filter((f) => f.status === 'verified'));
  const t = { tp: j.caught.length, fp: j.false.length, fn: j.missed.length };
  const add = (a: Tally, b: Tally) => { a.tp += b.tp; a.fp += b.fp; a.fn += b.fn; };
  add(total, t);
  add(bySet[d.set], t);
  add(verifiedOnly, { tp: v.caught.length, fp: v.false.length, fn: v.missed.length });
  for (const g of j.caught) perCat.get(g.category)!.tp++;
  for (const g of j.missed) perCat.get(g.category)!.fn++;
  for (const f of j.false) perCat.get(f.category)!.fp++;
  const must = new Set(gold.filter((g) => !g.optional).map((g) => g.category)), any = new Set(gold.map((g) => g.category));
  const got = new Set(rep.findings.map((f) => f.category));
  for (const c of CATEGORY_IDS) { if (must.has(c)) got.has(c) ? presence.tp++ : presence.fn++; else if (got.has(c) && !any.has(c)) presence.fp++; }

  const s = rep.score ? (rep.score.low === rep.score.high ? `${rep.score.low}` : `${rep.score.low}–${rep.score.high}`) : 'verilmedi';
  perDoc.push(row(d.title + (d.set === 'ayrilmis' ? ' †' : ''), t) + ` ${s} |`);
  details.push(`### ${d.title}\n`,
    `**Yakalanan (${t.tp}):** ${j.caught.map((g) => `${byId(g.category).label} (“${short(g.key)}”)`).join('; ') || '–'}\n`,
    `**Kaçırılan (${t.fn}):** ${j.missed.map((g) => `${byId(g.category).label} (“${short(g.key)}”)`).join('; ') || '–'}\n`,
    `**Yanlış alarm (${t.fp}):** ${j.false.map((f) => `${byId(f.category).label} (“${short(f.quote)}”)`).join('; ') || '–'}\n`);
  if (rep.rejected.length) details.push(`**Doğrulamada reddedilen model iddiası:** ${rep.rejected.length}\n`);
}

const head = (x: string) => `| ${x} | Yakalanan | Kaçırılan | Yanlış alarm | Kesinlik | Duyarlılık |`;
const md = [
  `# Eval sonucu: ${useLlm ? `LLM (${LLM_MODEL})` : 'yerel kural katmanı'}`, '',
  `Bu dosyayı \`npm run eval${useLlm ? ' -- --llm' : ''}\` üretir. Elle düzenlemeyin.`, '',
  head('Metin') + ' Puan |', '|---|--:|--:|--:|--:|--:|--:|', ...perDoc, row('**Toplam**', total) + ' |', '',
  head('Ölçüm'), '|---|--:|--:|--:|--:|--:|', row('**Ayrılmış metinler †** (kurallar bunları hiç görmedi)', bySet.ayrilmis), row('Geliştirme metinleri (kurallar bunlara göre düzeltildi)', bySet.gelistirme), row('Hepsi, tüm bulgular', total), row('Hepsi, yalnız “doğrulandı”', verifiedOnly), row('Belge düzeyi (risk türü var mı?)', presence), '',
  head('Risk türü'), '|---|--:|--:|--:|--:|--:|', ...CATEGORY_IDS.map((c) => row(byId(c).label, perCat.get(c)!)), '',
  '## Madde madde', '', ...details,
].join('\n');
const file = `eval/results-${useLlm ? 'llm' : 'local'}.md`;
writeFileSync(file, md + '\n');
console.log(md.split('## Madde')[0]);
console.log(`Ayrıntı: ${file}`);
