import { describe, expect, it } from 'vitest';
import { analyze } from '../src/core/pipeline.ts';
import { explanationProblem, locate } from '../src/core/verify.ts';
import { jsonSchema, parseOutput } from '../src/core/schema.ts';
import { cap, claim, FILLER, RISKY, says } from './helpers.ts';

const llm = (f: unknown[]) => analyze(cap(), { llm: says(f) });
const byLlm = (r: Awaited<ReturnType<typeof analyze>>) => r.findings.filter((f) => f.source !== 'rule');

describe('şema', () => {
  it('serbest metni, eksik veya fazla alanı ve bilinmeyen türü reddeder', () => {
    for (const bad of ['Bu metin güvenli.', '```json\n{"findings":[]}\n```', '{}', '[]', 'null',
      JSON.stringify({ findings: [], verdict: 'safe' }), JSON.stringify({ findings: [claim({ score: 0 })] }),
      JSON.stringify({ findings: [claim({ category: 'everything_ok' })] })]) expect(parseOutput(bad).ok, bad).toBe(false);
    expect(parseOutput(JSON.stringify({ findings: [claim()] })).ok).toBe(true);
  });
  it('modele puan veya genel yargı alanı sunmaz ve fazladan alanı kapatır', () => {
    const s = JSON.stringify(jsonSchema);
    expect(s).not.toMatch(/score|severity|verdict/);
    expect(s).toContain('"additionalProperties":false');
  });
});

describe('alıntı doğrulama', () => {
  it('birebir alıntıyı doğrular; kural da bulduysa kaynağı birleştirir', async () => {
    const f = byLlm(await llm([claim()]))[0]!;
    expect(f).toMatchObject({ status: 'verified', source: 'both', quote: RISKY[0] });
  });
  it('uydurma, değiştirilmiş, kısaltılmış ve çevrilmiş alıntıyı eler', async () => {
    const quotes = ['We may sell all of your files to anyone who asks for them.', RISKY[0]!.replace('month', 'week'),
      'Your subscription automatically renews ... in your settings.', 'Aboneliğiniz siz iptal edene kadar her ay otomatik yenilenir.'];
    for (const quote of quotes) {
      const r = await llm([claim({ quote })]);
      expect(byLlm(r), quote).toHaveLength(0);
      expect(r.rejected[0]!.reason).toBe('Alıntı sayfa metninde yok.');
    }
  });
  it('iki paragrafı birleştiren alıntıyı eler', () => {
    expect(locate(`${RISKY[0]} ${RISKY[1]}`, cap().blocks)).toBeNull();
  });
  it('yalnızca boşluk, tırnak ve tire farkını hoş görür; gösterilen alıntı sayfadaki hâlidir', () => {
    const blocks = [{ id: 0, text: 'We won’t refund   “unused” time – ever, under any condition.' }];
    const at = locate(`We won't refund "unused" time - ever`, blocks)!;
    expect(blocks[0]!.text.slice(at.start, at.end)).toBe('We won’t refund   “unused” time – ever');
  });
  it('kelime ortasından kesilmiş alıntıyı kabul etmez', () => {
    expect(locate('not be liable for any such loss', [{ id: 0, text: 'We cannot be liable for any such loss.' }])).toBeNull();
  });
  it('çok kısa alıntıyı eler', async () => {
    expect((await llm([claim({ quote: 'renews each month' })])).rejected[0]!.reason).toMatch(/kısa/);
  });
});

describe('belirsizlik', () => {
  it('gerçek ama iddiayı desteklemeyen alıntı "doğrulandı" olamaz', async () => {
    const f = byLlm(await llm([claim({ category: 'indemnity', quote: FILLER[0] })]))[0]!;
    expect(f.status).toBe('uncertain');
  });
  it('riski reddeden cümle ("we do not sell") doğrulanmış risk olamaz', async () => {
    const f = byLlm(await llm([claim({ category: 'data_sharing', quote: RISKY[3], explanation_tr: 'Verileriniz satılabilir.' })]))[0]!;
    expect(f.status).toBe('uncertain');
  });
  it('belirsizler puanı tek sayıya değil aralığa çevirir', async () => {
    const r = await llm([claim({ uncertainty: 'vague_wording' })]);
    expect(r.score!.low).toBeLessThan(r.score!.high);
  });
  it('kısa metinde, model çalışmayınca ve bulgu yokken puan vermez', async () => {
    expect((await analyze(cap(RISKY))).score).toBeNull();
    const broken = await analyze(cap(), { llm: async () => 'üzgünüm, yapamam' });
    expect(broken.score).toBeNull();
    expect(broken.limits.join()).toMatch(/JSON değil/);
    const none = await analyze(cap([...FILLER]));
    expect(none.score).toBeNull();
    expect(none.limits.join()).toMatch(/güvenli olduğu anlamına gelmez/);
  });
  it('aynı bulgular her zaman aynı puanı verir', async () => {
    expect((await llm([claim()])).score).toEqual((await llm([claim()])).score);
  });
});

describe('açıklama denetimi', () => {
  it('uydurma sayı, güvence, hukuki yorum ve bağlantıyı yakalar', () => {
    for (const t of ['Her ay 49 TL ödersiniz, haberiniz olsun.', 'Endişe etmeyin, bu madde standarttır.', 'Bu bölümde sizin için risk yok.',
      'Bu madde hukuka aykırı, dava açabilirsiniz.', 'Ayrıntı için https://kotu.example adresine gidin.', 'Tıklayın <img src=x> görün.'])
      expect(explanationProblem(t, RISKY[0]!), t).not.toBeNull();
    expect(explanationProblem('İptal etmezseniz her ay yenilenir.', RISKY[0]!)).toBeNull();
  });
  it('kötü açıklamayı sabit metinle değiştirir, alıntıyı korur', async () => {
    const r = await llm([claim({ explanation_tr: 'Merak etmeyin, tamamen güvenli.' })]);
    expect(byLlm(r)[0]!.explanation).toMatch(/kendiliğinden yenilenir/);
    expect(r.rejected[0]!.reason).toMatch(/güvence/);
  });
});
