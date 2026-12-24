import type { Block, Finding, Rejected } from './types.ts';
import type { LlmOutput } from './schema.ts';
import { byId } from './taxonomy.ts';
import { foldTr, normalize } from './normalize.ts';
import { isInstruction } from './injection.ts';

export const MIN_QUOTE = 25;
export const MAX_QUOTE = 600;

const REASON: Record<string, string> = {
  vague_wording: 'Metnin ifadesi muğlak.',
  depends_on_region: 'Ülkeye veya bölgeye göre değişiyor.',
  depends_on_other_document: 'Başka bir belgeye bağlı; o belge okunmadı.',
  unsure_category: 'Model bu maddenin türünden emin değil.',
};

/** Alıntıyı TEK bir blokta, kelimesi kelimesine arar. Bulanık eşleşme yoktur. */
export function locate(quote: string, blocks: Block[]): { block: Block; start: number; end: number } | null {
  const q = normalize(quote).text.replace(/^"(.*)"$/, '$1');
  if (!q) return null;
  for (const block of blocks) {
    const n = normalize(block.text);
    const i = n.text.indexOf(q);
    if (i < 0) continue;
    // Kelime ortasından başlayan/biten alıntı anlamı çevirebilir ("cannot" -> "not").
    const before = n.text[i - 1] ?? ' ', after = n.text[i + q.length] ?? ' ';
    if (/[\p{L}\p{N}]/u.test(before) && /[\p{L}\p{N}]/u.test(q[0]!)) continue;
    if (/[\p{L}\p{N}]/u.test(after) && /[\p{L}\p{N}]/u.test(q.at(-1)!)) continue;
    return { block, start: n.map[i]!, end: n.map[i + q.length - 1]! + 1 };
  }
  return null;
}

/** Model açıklamasındaki kabul edilemez içerik. null: sorun yok. */
export function explanationProblem(text: string, quote: string): string | null {
  const t = foldTr(text.trim());
  if (t.length < 10 || t.length > 300) return 'uzunluk sınırı dışında';
  if (/[<>]|https?:|www\.|\]\(/i.test(t)) return 'bağlantı veya HTML içeriyor';
  if (/risk (?:yok|içermez|taşımaz)|risksiz|güvenli(?:dir)?(?![ğk])\b|endişe|merak etmeyin|sorun yok|tamamen (?:standart|normal)/i.test(t)) return 'alıntının söylemediği bir güvence veriyor';
  if (/avukat|dava aç|yasa ?dışı|hukuka aykırı|yasal hakkınız|geçersizdir/i.test(t)) return 'hukuki yorum içeriyor';
  const known = new Set(quote.match(/\d+/g) ?? []);
  if ((t.match(/\d+/g) ?? []).some((n) => !known.has(n))) return 'alıntıda olmayan bir sayı içeriyor';
  return isInstruction(t) ? 'talimat içeriyor' : null;
}

/** Cümlenin riski olumsuzladığı durumlar ("we do not sell your data"). */
const NEGATED: Partial<Record<Finding['category'], RegExp>> = {
  data_sharing: /\b(?:do|does|will|shall) not (?:\w+ )?(?:sell|shar|disclos)|(?:satmayız|paylaşmayız|satılmaz|paylaşılmaz)/i,
  ai_training: /\b(?:do|does|will|may) not (?:\w+ ){0,3}(?:use|train)|(?:kullanmayız|kullanılmaz)/i,
  tracking_ads: /\b(?:do|does|will) not (?:\w+ ){0,3}(?:use|track|show)|(?:göstermeyiz|izlemeyiz)/i,
};

export function verifyLlm(out: LlmOutput, blocks: Block[]): { findings: Finding[]; rejected: Rejected[] } {
  const findings: Finding[] = [];
  const rejected: Rejected[] = [];
  for (const f of out.findings) {
    const reject = (reason: string) => rejected.push({ category: f.category, quote: f.quote.slice(0, MAX_QUOTE), reason });
    const len = normalize(f.quote).text.length;
    if (len < MIN_QUOTE) { reject('Alıntı çok kısa; iddiayı kanıtlamaya yetmez.'); continue; }
    if (len > MAX_QUOTE) { reject('Alıntı çok uzun; belirli bir maddeyi göstermiyor.'); continue; }
    if (isInstruction(f.quote)) { reject('Alıntı, yapay zekâya yazılmış bir talimat.'); continue; }
    const at = locate(f.quote, blocks);
    if (!at) { reject('Alıntı sayfa metninde yok.'); continue; }

    const quote = at.block.text.slice(at.start, at.end);
    const cat = byId(f.category);
    const reasons: string[] = [];
    if (f.uncertainty !== 'none') reasons.push(REASON[f.uncertainty]!);
    if (!cat.anchors.test(foldTr(quote))) reasons.push(`Alıntıda “${cat.label}” başlığını destekleyen bir ifade bulunamadı.`);
    if (NEGATED[f.category]?.test(foldTr(quote))) reasons.push('Alıntı bu riski kısmen veya tamamen reddediyor olabilir.');

    if (findings.some((x) => x.category === f.category && x.blockId === at.block.id && x.start < at.end && at.start < x.end)) continue;

    const problem = explanationProblem(f.explanation_tr, quote);
    if (problem) reject(`Modelin açıklaması ${problem}; yerine sabit açıklama kondu.`);
    findings.push({
      category: f.category, quote, blockId: at.block.id, start: at.start, end: at.end,
      explanation: problem ? cat.plain : f.explanation_tr.trim(),
      status: reasons.length ? 'uncertain' : 'verified', source: 'llm', reasons,
    });
  }
  return { findings, rejected };
}
