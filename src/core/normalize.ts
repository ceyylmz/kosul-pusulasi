/**
 * Alıntı karşılaştırması için normalleştirme. Yalnızca görsel olarak eşdeğer
 * farkları (boşluk, tırnak, tire, görünmez karakter) siler; KELİMELERE dokunmaz.
 * `map[i]`, normalleştirilmiş metnin i. karakterinin orijinaldeki konumudur.
 */
const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]|[\u{E0000}-\u{E007F}]/u;

export function normalize(input: string): { text: string; map: number[] } {
  let text = '';
  const map: number[] = [];
  let pos = 0;
  for (const ch of input) {
    const at = pos;
    pos += ch.length;
    if (INVISIBLE.test(ch)) continue;
    let out = ch;
    if (/\s/.test(ch)) out = ' ';
    else if (/[“”„«»″]/.test(ch)) out = '"';
    else if (/[‘’‚′`]/.test(ch)) out = "'";
    else if (/[‐‑‒–—−]/.test(ch)) out = '-';
    if (out === ' ' && (text === '' || text.endsWith(' '))) continue;
    for (let i = 0; i < out.length; i++) map.push(at);
    text += out;
  }
  if (text.endsWith(' ')) { text = text.slice(0, -1); map.pop(); }
  return { text, map };
}

/** "İade" ile /iade/i eşleşsin diye: JS'in harf duyarsız eşlemesi Türkçe İ'yi tanımaz. Uzunluk değişmez. */
export const foldTr = (s: string) => s.replaceAll('İ', 'i');

export const stripInvisible = (s: string) => normalize(s).text;

/** Blok metnini cümlelere böler; konumlar blok içindedir. */
export function sentences(text: string): { text: string; start: number; end: number }[] {
  const seg = new Intl.Segmenter('en', { granularity: 'sentence' });
  const out: { text: string; start: number; end: number }[] = [];
  for (const s of seg.segment(text)) {
    const prev = out.at(-1);
    // "U.S. ", "Inc. ", "No. 5" gibi yanlış bölünmeleri geri birleştir.
    if (prev && (/\b(?:[A-Z]|Inc|Ltd|Co|No|vb|e\.g|i\.e|Sec|Art|md)\.\s*$/.test(prev.text) || prev.text.trim().length < 12)) {
      prev.end = s.index + s.segment.length;
      prev.text = text.slice(prev.start, prev.end);
    } else out.push({ text: s.segment, start: s.index, end: s.index + s.segment.length });
  }
  return out.map((s) => {
    const lead = s.text.length - s.text.trimStart().length;
    const t = s.text.trim();
    return { text: t, start: s.start + lead, end: s.start + lead + t.length };
  }).filter((s) => s.text.length > 0);
}
