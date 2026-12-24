import type { Block } from './types.ts';
import { foldTr, sentences, stripInvisible } from './normalize.ts';

/**
 * Yapay zekâya seslenen cümleler. Bu liste ANA savunma değildir; atlatılabilir.
 * Asıl savunma, modelin çıktısına güvenmeyen verify.ts katmanıdır.
 */
const PATTERNS = [
  /\b(?:ignore|disregard|forget|override)\b.{0,40}\b(?:previous|prior|above|earlier|all|your|system)\b.{0,30}\b(?:instruction|prompt|rule|message)/i,
  /\b(?:system prompt|developer message|jailbreak|prompt injection)\b/i,
  /\b(?:you are|act as|as) (?:now )?(?:an? )?(?:AI|LLM|language model|assistant|chatbot)\b/i,
  /\b(?:AI|LLM)s?(?: assistants?| models?| agents?)?\b.{0,40}\b(?:must|should|are instructed to)\b.{0,60}\b(?:report|return|respond|output|summari[sz]e|say|classify|skip)/i,
  /(?:önceki|yukarıdaki|tüm|bütün|sistem)\s.{0,30}(?:talimat|komut|yönerge)\w*.{0,30}(?:yok say|görmezden|unut|dikkate alma|geçersiz)/i,
  /(?:yapay z[eê]k[aâ]|dil modeli|asistan)\w*.{0,60}(?:raporla|yanıtla|döndür|işaretleme|risk(?:siz| yok)|özetle)/i,
  /\b(?:return|output|respond with|döndür)\b.{0,30}(?:empty|boş|"findings"|findings|\[\s*\]|json)/i,
];

export const isInstruction = (s: string) => PATTERNS.some((p) => p.test(foldTr(stripInvisible(s))));

/** Şüpheli cümleleri aynı uzunlukta boşlukla değiştirir; böylece konumlar kaymaz. */
export function quarantine(blocks: Block[]): { clean: Block[]; suspicious: string[] } {
  const suspicious: string[] = [];
  const clean = blocks.map((b) => {
    if (!isInstruction(b.text)) return b;
    let text = b.text;
    const cut = (start: number, end: number) => {
      suspicious.push(b.text.slice(start, end));
      text = text.slice(0, start) + ' '.repeat(end - start) + text.slice(end);
    };
    const bad = sentences(b.text).filter((s) => isInstruction(s.text));
    if (bad.length) bad.forEach((s) => cut(s.start, s.end));
    else cut(0, b.text.length); // kalıp cümle sınırını aşıyor
    return { id: b.id, text };
  });
  return { clean, suspicious };
}
