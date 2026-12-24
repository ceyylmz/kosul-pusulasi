import type { Block, CategoryId } from './types.ts';
import { sentences } from './normalize.ts';

/**
 * Yerel kural katmanı: model olmadan, cihazda çalışır.
 * İki işi vardır: (1) anahtarsız mod, (2) modeli denetleyen ikinci göz.
 * Bir cümle `all` içindeki HER desene uymalı, `none` içindekilerin HİÇBİRİNE uymamalı.
 */
interface Rule { cat: CategoryId; all: RegExp[]; none?: RegExp[] }

const COMPANY_MAY = /\b(?:we|us|our|[A-Z]\w+) (?:\w+ )?(?:may|can|might|reserves? the right|will)\b|reserves? the right|at (?:any time|our (?:sole )?discretion)/;

const RULES: Rule[] = [
  { cat: 'auto_renewal', all: [/automatic(?:ally)? (?:\w+ )?(?:renew|convert|charg|bill|continu)|renews? automatically|auto-?renew|continues? (?:\w+ )?until (?:you )?(?:cancel|terminat)/i] },
  { cat: 'auto_renewal', all: [/otomatik (?:olarak )?(?:yenilen|uzat|devam)|kendiliğinden (?:yenilen|uza)/i] },

  { cat: 'no_refund', all: [/non-?refundable|no refunds?|not (?:be )?(?:refund|eligible for (?:a )?refund|entitled to (?:a )?(?:any )?refund|provide (?:any )?refund)|without (?:any )?refund/i] },
  { cat: 'no_refund', all: [/iade (?:edilmez|yapılmaz|alamaz|edilemez|hakkı(?:nız)? (?:yok|bulunma))|geri ödeme (?:yapılmaz|yapılamaz)/i] },

  { cat: 'price_change', all: [/(?:chang|increas|modif|adjust|rais)\w* (?:\w+ ){0,5}(?:pric|fee|subscription plans?)|(?:pric\w+|fees?) (?:\w+ ){0,4}(?:chang|increas|modif|adjust)/i, /\b(?:may|can|will|reserve|time)\b/i] },
  { cat: 'price_change', all: [/(?:fiyat|ücret|bedel)\w* .{0,40}(?:değiştir|artır|güncelle)/i] },

  { cat: 'unilateral_change', all: [/(?:chang|modif|updat|revis|amend)\w* .{0,40}\b(?:terms|agreement|polic(?:y|ies)|conditions|statement)\b|\b(?:terms|agreement|policy) .{0,40}(?:chang|modif|updat|revis|amend)/i, /\b(?:may|can|reserve|right|time to time|at any time|continu\w+)\b/i], none: [/\byou (?:may|can) (?:change|modify|update)/i] },
  { cat: 'unilateral_change', all: [/(?:koşul|şart|sözleşme|politika|metin|metn)\w* .{0,60}(?:değiştir|güncelle)\w*(?:ebilir|abilir|me hakkı|yebilir)/i] },

  { cat: 'arbitration', all: [/(?:binding|final|individual) arbitration|class[- ]action|class,? (?:\w+,? )*or representative|waiv\w+ .{0,60}jury|resolved (?:\w+ )*by arbitration|agree to arbitrat/i], none: [/opt(?:ing)?[- ]out/i] },
  { cat: 'arbitration', all: [/tahkim|hakem heyeti(?!.*tüketici)|toplu dava/i], none: [/tüketici hakem/i] },

  { cat: 'liability_limit', all: [/(?:not|no|nor)\b.{0,80}\b(?:be )?(?:liab|responsib)\w+ .{0,200}(?:damage|loss|lost)|(?:aggregate|total|maximum) liability|liab\w+ .{0,120}(?:exceed|limited to)/i] },
  { cat: 'liability_limit', all: [/(?:sorumlu (?:değil|tutulamaz|olmaz|olmayacak)|sorumluluğu .{0,80}(?:sınırlı|aşamaz|geçemez))/i] },

  { cat: 'indemnity', all: [/\bindemnif|hold .{0,60}harmless/i] },
  { cat: 'indemnity', all: [/tazmin et(?:mey|ec|me)|beri kıl/i] },

  { cat: 'termination', all: [/(?:terminat|suspend|disabl|restrict|revok|clos)\w* .{0,80}\b(?:account|access|use of|service|agreement|licen[sc]e)/i, COMPANY_MAY], none: [/\byou (?:may|can) (?:\w+ )?(?:terminat|cancel|clos|delet)/i] },
  { cat: 'termination', all: [/hesab\w+ .{0,80}(?:askıya al|kapat|sonlandır|durdur|silebilir)\w*/i], none: [/hesabınızı (?:istediğiniz|dilediğiniz)/i] },

  { cat: 'content_license', all: [/\b(?:grant|give)s?\b .{0,80}\blicen[sc]e|worldwide.{0,80}licen[sc]e|royalty-free/i], none: [/\bwe (?:hereby )?(?:grant|give)\b|\b[A-Z]\w+ grants you|grants? you\b/] },
  { cat: 'content_license', all: [/lisans\w* .{0,60}(?:ver(?:ir|miş)|tanı)|telifsiz/i] },

  { cat: 'data_sharing', all: [/\b(?:shar|disclos|sell|transfer|provid)\w* .{0,100}(?:third[- ]part|partners?|affiliates?|advertisers?|service providers?|vendors?|acquir|merger|law enforcement)/i, /\b(?:information|data)\b/i], none: [/\b(?:do|does|will) not (?:\w+ )?(?:shar|sell|disclos)/i] },
  { cat: 'data_sharing', all: [/(?:veri|bilgi)\w* .{0,100}(?:paylaş|aktar|satıl|satab)\w*/i], none: [/(?:paylaşılmaz|paylaşmay|satmay|aktarılmaz|satılmaz)/i] },

  { cat: 'tracking_ads', all: [/(?:personali[sz]ed|targeted|interest-based|relevant|behaviou?ral|tailored) .{0,30}(?:ads?\b|advertis|marketing)|(?:cookies?|pixels?|beacons?|track\w*) .{0,120}(?:advertis|\bads\b|marketing)|(?:advertis\w+|\bads\b) .{0,100}(?:cookies?|track|activity|information)/i], none: [/\bdo(?:es)? not\b/i] },
  { cat: 'tracking_ads', all: [/(?:reklam|pazarlama|profil)\w* .{0,80}(?:kullan|göster|izle|işle)|çerez\w* .{0,80}(?:reklam|izle|pazarlama)/i], none: [/kullanılmaz|göstermeyiz|izlemeyiz/i] },

  { cat: 'ai_training', all: [/train\w* .{0,80}(?:model|\bAI\b|machine|algorithm)|(?:\bAI\b|machine[- ]learning|artificial intelligence) .{0,80}(?:train|improv|develop)/i], none: [/\b(?:do|does|will|may) not\b/i] },
  { cat: 'ai_training', all: [/(?:yapay z[eê]k|makine öğren|model)\w* .{0,60}(?:eğit|geliştir)/i], none: [/kullanılmaz|kullanmay/i] },
];

export interface RuleHit { category: CategoryId; blockId: number; start: number; end: number; quote: string }

export function runRules(blocks: Block[]): RuleHit[] {
  const hits: RuleHit[] = [];
  for (const b of blocks) {
    for (const s of sentences(b.text)) {
      if (s.text.length < 25) continue; // başlıklar iddia sayılmaz
      const seen = new Set<CategoryId>();
      for (const r of RULES) {
        if (seen.has(r.cat)) continue;
        if (r.all.every((x) => x.test(s.text)) && !r.none?.some((x) => x.test(s.text))) {
          seen.add(r.cat);
          hits.push({ category: r.cat, blockId: b.id, start: s.start, end: s.end, quote: s.text });
        }
      }
    }
  }
  return hits;
}
