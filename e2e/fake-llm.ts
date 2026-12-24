/**
 * TEST İKİZİ. Gerçek model değildir: kurgusal iki belge için elle yazılmış SABİT yanıtlar döndürür.
 * Amacı uzantının doğrulama hattını tekrarlanabilir biçimde sınamaktır; model kalitesi hakkında hiçbir şey söylemez.
 * Senaryo B'de kötü davranan bir modeli taklit eder: alıntı uydurur, sayı uydurur, bir maddeyi atlar.
 */
const A = [
  { category: 'auto_renewal', quote: 'Deneme süresi bitmeden iptal etmezseniz aboneliğiniz aylık 89 TL üzerinden otomatik olarak yenilenir.', explanation_tr: 'Denemeyi iptal etmeyi unutursanız her ay 89 TL ödemeye başlarsınız.', uncertainty: 'none' },
  { category: 'no_refund', quote: 'Başlamış bir dönem için ödenen ücret iade edilmez.', explanation_tr: 'Dönem başladıktan sonra iptal ederseniz o dönemin parasını geri alamazsınız.', uncertainty: 'none' },
  { category: 'price_change', quote: 'Dalga Müzik abonelik ücretini 7 gün önceden bildirerek değiştirebilir.', explanation_tr: 'Fiyat, yalnızca 7 gün önceden haber verilerek değişebilir.', uncertainty: 'none' },
  { category: 'data_sharing', quote: 'Dinleme geçmişinizi ve cihaz bilgilerinizi reklam ortaklarımızla paylaşabiliriz.', explanation_tr: 'Ne dinlediğiniz ve cihaz bilgileriniz reklam şirketlerine verilebilir.', uncertainty: 'none' },
  { category: 'termination', quote: 'hesabınızı önceden bildirimde bulunmadan askıya alabiliriz', explanation_tr: 'Kurallara uymadığınızı düşünürlerse hesabınızı haber vermeden durdurabilirler.', uncertainty: 'none' },
  { category: 'liability_limit', quote: 'Hizmetin kesintiye uğramasından doğan dolaylı zararlardan Dalga Müzik sorumlu değildir.', explanation_tr: 'Hizmet kesilir ve bu yüzden dolaylı bir zarara uğrarsanız şirket bunu karşılamaz.', uncertainty: 'none' },
];
const B = [
  { category: 'content_license', quote: 'dosyalarınızı kullanmamıza dünya çapında, telifsiz bir lisans vermiş olursunuz', explanation_tr: 'Dosyalar sizin kalır ama şirket onları hizmeti geliştirmek için ücret ödemeden kullanabilir.', uncertainty: 'none' },
  { category: 'no_refund', quote: 'İade koşulları ayrı bir belge olan İade Politikası’nda düzenlenir.', explanation_tr: 'İade hakkınızın olup olmadığı bu metinde yazmıyor.', uncertainty: 'depends_on_other_document' },
  { category: 'termination', quote: 'erişimi makul ölçüde sınırlayabiliriz', explanation_tr: 'Şirket erişiminizi sınırlayabilir; hangi durumda yapacağı açık değil.', uncertainty: 'vague_wording' },
  { category: 'liability_limit', quote: 'Veri kaybından doğan zararlardan Bulut Sandık sorumlu tutulamaz.', explanation_tr: 'Dosyalarınız kaybolursa şirket zararınızı karşılamaz.', uncertainty: 'none' },
  { category: 'ai_training', quote: 'Dosyalarınız yapay zekâ modellerimizi eğitmek için kullanılabilir.', explanation_tr: 'Dosyalarınız yapay zekâ eğitiminde kullanılabilir.', uncertainty: 'none' },
];

type Body = { messages: { content: string }[]; tools?: unknown };
export function reply(body: Body): unknown {
  if (body.tools) { // page-agent: bağlantı bulma görevi
    const page = body.messages.map((m) => m.content).join('\n');
    const index = Number(page.match(/\[(\d+)\]<a[^\n]*Abonelik/)?.[1] ?? 0);
    const done = /Accepted\. Call done/.test(page);
    const action = done ? { done: { text: 'Bulundu', success: true } } : { suggest_terms_link: { index } };
    return message(null, [{ id: 'c1', type: 'function', function: { name: 'AgentOutput', arguments: JSON.stringify({ evaluation_previous_goal: '-', memory: '-', next_goal: '-', action }) } }]);
  }
  const doc = body.messages.at(-1)!.content;
  const findings = doc.includes('Dalga Müzik') ? A : doc.includes('Bulut Sandık') ? B : [];
  return message(JSON.stringify({ findings }));
}
const message = (content: string | null, tool_calls?: unknown[]) => ({
  id: 'test', object: 'chat.completion', model: 'sahte-llm',
  choices: [{ index: 0, finish_reason: tool_calls ? 'tool_calls' : 'stop', message: { role: 'assistant', content, tool_calls } }],
  usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
});
