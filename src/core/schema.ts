import * as z from 'zod/v4';
import { CATEGORY_IDS } from './taxonomy.ts';

z.config({ jitless: true }); // MV3 CSP'si eval/new Function'a izin vermez

export const UNCERTAINTY = ['none', 'vague_wording', 'depends_on_region', 'depends_on_other_document', 'unsure_category'] as const;

/**
 * Modelin döndürebileceği TEK şey budur. Puan, önem derecesi veya "güvenli" gibi
 * bir genel yargı alanı bilerek yoktur: model bunlara karar veremez.
 */
export const LlmOutput = z.strictObject({
  findings: z.array(z.strictObject({
    category: z.enum(CATEGORY_IDS),
    quote: z.string(),
    explanation_tr: z.string(),
    uncertainty: z.enum(UNCERTAINTY),
  })),
});
export type LlmOutput = z.infer<typeof LlmOutput>;

export const jsonSchema = (() => {
  const { $schema: _drop, ...schema } = z.toJSONSchema(LlmOutput) as Record<string, unknown>;
  return schema;
})();

export type Parsed = { ok: true; value: LlmOutput } | { ok: false; error: string };

/** Metni JSON'a, JSON'u şemaya karşı denetler. Onarma veya tahmin yoktur. */
export function parseOutput(raw: string): Parsed {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { ok: false, error: 'Yanıt geçerli JSON değil' }; }
  const r = LlmOutput.safeParse(data);
  if (r.success) return { ok: true, value: r.data };
  const i = r.error.issues[0];
  return { ok: false, error: `Şemaya uymuyor: ${i?.path.join('.') || 'kök'} (${i?.code})` };
}
