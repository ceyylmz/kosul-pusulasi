import type { Capture, Finding, Report, Score, Rejected } from './types.ts';
import type { Llm } from './llm.ts';
import { byId } from './taxonomy.ts';
import { quarantine } from './injection.ts';
import { runRules, type RuleHit } from './rules.ts';
import { chunk, SYSTEM, userMessage } from './prompt.ts';
import { parseOutput } from './schema.ts';
import { verifyLlm } from './verify.ts';

export const MAX_CHUNKS = 20;
const MIN_TEXT = 800;
const MIN_COVERAGE = 0.8;

/** Puan modelden gelmez. Aynı bulgular her zaman aynı puanı verir. */
export function score(findings: Finding[]): Score {
  const total = (fs: Finding[]) => {
    const cats = new Set(fs.map((f) => f.category));
    let safe = 1;
    for (const c of cats) safe *= 1 - byId(c).weight;
    return Math.round((1 - safe) * 100);
  };
  const low = total(findings.filter((f) => f.status === 'verified'));
  const high = total(findings);
  const name = (n: number) => (n >= 65 ? 'yüksek' : n >= 35 ? 'orta' : 'düşük');
  const band = name(low) === name(high) ? name(low) : `${name(low)} ile ${name(high)} arası`;
  return { low, high, band };
}

function language(text: string): 'tr' | 'en' | 'other' {
  const n = (re: RegExp) => (text.match(re) ?? []).length;
  const words = n(/\p{L}+/gu) || 1;
  if (n(/\b(?:the|and|you|your|or|to|of)\b/gi) / words > 0.1) return 'en';
  if (n(/(?<!\p{L})(?:ve|veya|bir|bu|için|ile|olarak)(?!\p{L})/giu) / words > 0.05) return 'tr';
  return 'other';
}

const place = ({ category, blockId, start, end, quote }: RuleHit) => ({ category, blockId, start, end, quote });

export async function analyze(cap: Capture, opts: { llm?: Llm; onProgress?: (done: number, total: number) => void } = {}): Promise<Report> {
  const { clean, suspicious } = quarantine(cap.blocks);
  const chars = clean.reduce((n, b) => n + b.text.trim().length, 0);
  const hiddenChars = cap.hidden.reduce((n, h) => n + h.text.length, 0);
  const ruleHits = runRules(clean);
  const limits: string[] = [];
  const rejected: Rejected[] = [];
  let findings: Finding[] = [];
  let coverage = 1;

  if (opts.llm) {
    const all = chunk(clean);
    const chunks = all.slice(0, MAX_CHUNKS);
    let read = 0;
    let firstError = '';
    for (const [i, part] of chunks.entries()) {
      opts.onProgress?.(i, chunks.length);
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const parsed = parseOutput(await opts.llm(SYSTEM, userMessage(part)));
          if (!parsed.ok) { firstError ||= parsed.error; continue; }
          const v = verifyLlm(parsed.value, part);
          findings.push(...v.findings);
          rejected.push(...v.rejected);
          read += part.reduce((n, b) => n + b.text.trim().length, 0);
          break;
        } catch (e) {
          firstError ||= e instanceof Error ? e.message : String(e);
          if (/\((?:401|403|429)\)/.test(firstError)) break; // yeniden denemek işe yaramaz
        }
      }
    }
    opts.onProgress?.(chunks.length, chunks.length);
    coverage = chars ? read / chars : 0;
    if (firstError && coverage < 1) limits.push(`Model metnin bir bölümünü işleyemedi: ${firstError}`);
    if (all.length > MAX_CHUNKS) limits.push('Metin çok uzun; model yalnızca baş kısmını okudu.');

    // İkinci göz: modelin hiç söz etmediği ama kuralın yakaladığı riskler.
    const llmCats = new Set(findings.map((f) => f.category));
    for (const h of ruleHits) {
      const same = findings.find((f) => f.category === h.category && f.blockId === h.blockId && f.source !== 'rule');
      if (same) { same.source = 'both'; continue; }
      if (llmCats.has(h.category)) continue;
      findings.push({ ...place(h), explanation: byId(h.category).plain, status: 'uncertain', source: 'rule', reasons: ['Yerel kural buldu, model işaretlemedi.'] });
    }
  } else {
    findings = ruleHits.map((h) => {
      return { ...place(h), explanation: byId(h.category).plain, status: h.trusted ? 'verified' : 'uncertain', source: 'rule', reasons: h.trusted ? [] : ['Yalnızca kelime kalıbı eşleşti; cümlenin anlamı denetlenmedi.'] };
    });
    limits.push('Yapay zekâ kullanılmadı. Yalnızca bilinen kelime kalıpları arandı; farklı yazılmış maddeler kaçabilir.');
  }

  findings.sort((a, b) => byId(b.category).weight - byId(a.category).weight || a.blockId - b.blockId || a.start - b.start);

  let scored = true;
  const block = (why: string) => { limits.push(why); scored = false; };
  if (chars < MIN_TEXT) block('Sayfada güvenilir bir puan için yeterli metin yok.');
  if (coverage < MIN_COVERAGE) block(`Model metnin yalnızca %${Math.round(coverage * 100)} kadarını okuyabildi.`);
  const lang = language(clean.map((b) => b.text).join(' '));
  if (lang === 'other' && chars >= MIN_TEXT) block('Metnin dili Türkçe veya İngilizce görünmüyor; yerel kurallar bu dilde çalışmaz.');
  if (hiddenChars > chars / 2) block('Metnin büyük bölümü sayfada gizli (örneğin kapalı akordeonlar). Bölümleri açıp yeniden deneyin.');
  else if (hiddenChars > chars * 0.05) limits.push('Sayfada görünmeyen metin var ve analize alınmadı. Kapalı bölümler varsa açıp yeniden deneyin.');
  if (scored && findings.length === 0) block('Bilinen risk türlerinden hiçbiri bulunamadı. Bu, metnin güvenli olduğu anlamına gelmez.');

  return {
    url: cap.url, title: cap.title, docType: cap.docType, mode: opts.llm ? 'llm' : 'local',
    score: scored ? score(findings) : null, findings, rejected,
    injection: { hiddenCount: cap.hidden.length, hiddenChars, suspicious },
    coverage, limits,
  };
}
