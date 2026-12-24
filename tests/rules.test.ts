import { describe, expect, it } from 'vitest';
import { runRules } from '../src/core/rules.ts';
import { detect } from '../src/core/detect.ts';
import { checkSettings } from '../src/core/llm.ts';

const cats = (text: string) => runRules([{ id: 0, text }]).map((h) => h.category);

describe('Türkçe kurallar', () => {
  it.each([
    ['İptal etmezseniz aboneliğiniz otomatik olarak yenilenir.', 'auto_renewal'],
    ['Başlamış bir dönem için ödenen ücret iade edilmez.', 'no_refund'],
    ['İade edilmez: başlamış dönemin ücreti sizde kalmaz.', 'no_refund'],
    ['Şirket abonelik ücretini önceden bildirerek değiştirebilir.', 'price_change'],
    ['Şirket bu koşulları dilediği zaman değiştirebilir.', 'unilateral_change'],
    ['Uyuşmazlıklar İstanbul Tahkim Merkezi nezdinde çözülür.', 'arbitration'],
    ['Şirket dolaylı zararlardan sorumlu değildir.', 'liability_limit'],
    ['Hesabınızı önceden bildirimde bulunmadan askıya alabiliriz.', 'termination'],
    ['Kişisel verilerinizi iş ortaklarımızla paylaşabiliriz.', 'data_sharing'],
    ['İçeriğiniz için şirkete telifsiz bir lisans vermiş olursunuz.', 'content_license'],
  ])('%s', (text, cat) => { expect(cats(text)).toContain(cat); });
  it('olumsuz cümleleri işaretlemez', () => {
    expect(cats('Kişisel bilgilerinizi hiçbir zaman satmayız.')).toEqual([]);
    expect(cats('Uyuşmazlıkta tüketici hakem heyetine başvurabilirsiniz.')).toEqual([]);
  });
});

it('sayfa türünü bulur, haber sayfasını koşul metni sanmaz', () => {
  const legal = 'This agreement governs your use. We share personal information with third parties. These terms limit liability. '.repeat(20);
  expect(detect({ url: 'https://a.com/privacy', title: 'Privacy Policy', heading: '', text: legal })).toBe('privacy');
  expect(detect({ url: 'https://a.com/haber/1', title: 'Hava durumu', heading: 'Yağmur geliyor', text: 'Yarın yağmur bekleniyor. '.repeat(80) })).toBe('unknown');
});

it('page-agent demo LLM adresini ve düz http adresini kabul etmez', () => {
  const s = { model: 'm', apiKey: 'k' };
  expect(checkSettings({ ...s, baseURL: 'https://page-ag-testing-ohftxirgbn.cn-shanghai.fcapp.run' })).toMatch(/demo/);
  expect(checkSettings({ ...s, baseURL: 'http://api.example.com/v1' })).toMatch(/https/);
  expect(checkSettings({ ...s, baseURL: 'https://api.example.com/v1' })).toBeNull();
});
