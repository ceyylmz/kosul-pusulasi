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
  { cat: 'auto_renewal', all: [/automatic(?:ally)? (?:\w+ )?(?:renew|convert|charg|bill|continu)|renews? automatically|auto-?renew|continues? (?:\w+ )?until (?:you )?(?:cancel|terminat)/i], none: [/turn(?:ing)? off/i] },
  { cat: 'auto_renewal', all: [/otomatik (?:olarak )?(?:yenilen|uzat|devam)|kendiliğinden (?:yenilen|uza)/i] },

  { cat: 'no_refund', all: [/non-?refundable|no refunds?|not (?:be )?(?:refund|eligible for (?:a )?refund|entitled to (?:a )?(?:any )?refund|provide (?:any )?refund)|without (?:any )?refund/i] },
  { cat: 'no_refund', all: [/iade (?:edilmez|yapılmaz|alamaz|edilemez|hakkı(?:nız)? (?:yok|bulunma))|geri ödeme (?:yapılmaz|yapılamaz)/i] },

  { cat: 'price_change', all: [/\b(?:prices?|fees?|pricing)\b.{0,30}(?:subject to change|(?:may|will|can) (?:change|increase|vary))|\b(?:may|can|will|right to|time to time)\b.{0,40}\b(?:chang|increas|modif|adjust|rais)\w* .{0,60}\b(?:pric\w+|fees?)\b/i] },
  { cat: 'price_change', all: [/(?:fiyat|ücret|bedel)\w* .{0,40}(?:değiştir|artır|güncelle)/i] },

  { cat: 'unilateral_change', all: [/\b(?:chang|modif|updat|revis|amend)\w* .{0,60}\b(?:terms|agreement|polic(?:y|ies)|conditions|statement|notice)\b|\b(?:terms|agreement|policy|notice)\b .{0,40}(?:chang|modif|updat|revis|amend)/i, /\b(?:may|can|reserve|right|time to time|at any time|continu\w+)\b/i], none: [/\byou (?:may|can) (?:change|modify|update)|\bsoftware\b/i] },
  { cat: 'unilateral_change', all: [/(?:koşul|şart|sözleşme|politika|metin|metn)\w* .{0,60}(?:değiştir|güncelle)\w*(?:ebilir|abilir|me hakkı|yebilir)/i] },

  { cat: 'arbitration', all: [/(?:binding|final|individual) arbitration|class[- ]action|class,? (?:\w+,? )*or representative|waiv\w+ .{0,60}jury|resolved (?:\w+ )*by arbitration|agree to arbitrat/i], none: [/opt(?:ing)?[- ]out/i] },
  { cat: 'arbitration', all: [/tahkim|hakem heyeti(?!.*tüketici)|toplu dava/i], none: [/tüketici hakem/i] },

  { cat: 'liability_limit', all: [/\b(?:not|no|nor|never)\b.{0,60}\b(?:liable|liability)\b|\bliability\b.{0,120}\b(?:exceed|limited)\b|excluded from .{0,30}liability/i], none: [/not (?:affect|limit|apply to|exclude) .{0,40}liability|App Provider/i] },
  { cat: 'liability_limit', all: [/(?:sorumlu (?:değil|tutulamaz|olmaz|olmayacak)|sorumluluğu .{0,80}(?:sınırlı|aşamaz|geçemez))/i] },

  { cat: 'indemnity', all: [/\bindemnif|hold .{0,60}harmless/i] },
  { cat: 'indemnity', all: [/tazmin et(?:mey|ec|me)|beri kıl/i] },

  { cat: 'termination', all: [/\b(?:terminate|suspend|disable|deactivate|revoke|close)\b .{0,80}\b(?:accounts?|access|use of|services?|licen[sc]e)\b|\baccounts? on hold\b|(?:suspension|termination) of your (?:account|access)|right to use .{0,40}will terminate/i, COMPANY_MAY], none: [/\byou (?:may|can) (?:\w+ ){0,3}(?:terminate|cancel|close|delete)|liability|upon termination|following termination/i] },
  { cat: 'termination', all: [/hesab\w+ .{0,80}(?:askıya al|kapat|sonlandır|durdur|silebilir)\w*/i], none: [/hesabınızı (?:istediğiniz|dilediğiniz)/i] },

  { cat: 'content_license', all: [/\byou\b.{0,40}\bgrant\b .{0,80}\b(?:licen[sc]es?|right to|rights we)\b|worldwide,? .{0,40}licen[sc]e\b|royalty-free/i], none: [/\bwe (?:hereby )?(?:grant|give)\b|\b[A-Z]\w+ grants you|grants? you\b|authorized to grant/] },
  { cat: 'content_license', all: [/lisans\w* .{0,60}(?:ver(?:ir|miş)|tanı)|telifsiz/i] },

  { cat: 'data_sharing', all: [/\b(?:shar(?:e|ing)|disclos(?:e|ing)|sell|transfer(?:ring)?)\b/i, /\b(?:personal (?:data|information)|your (?:\w+ )?(?:information|data)|(?:any|sensitive|sharing) information|contents of your)\b/i, /\b(?:we|us|our|third part\w+)\b/i], none: [/\b(?:do|does|will|not) (?:not )?(?:\w+ )?(?:sell|shar|disclos)\w* (?:or \w+ )?(?:your|personal|any)|\byou (?:\w+ )?(?:share|disclose|direct)|Confidential Information/i] },
  { cat: 'data_sharing', all: [/(?:merger|acquisition|bankruptcy|sale of assets).{0,250}(?:information|data)|third[- ]party? .{0,80}(?:will|may) receive .{0,60}information/i] },
  { cat: 'data_sharing', all: [/(?:veri|bilgi)\w* .{0,100}(?:paylaş|aktar|satıl|satab)\w*/i], none: [/(?:paylaşılmaz|paylaşmay|satmay|aktarılmaz|satılmaz)/i] },

  { cat: 'tracking_ads', all: [/(?:personali[sz]ed|targeted|interest-based|relevant|behaviou?ral|tailored) .{0,30}(?:ads?\b|advertis|marketing)|\b(?:we|third parties)\b.{0,120}\buse\b.{0,60}(?:cookies|pixel|beacon|tracking tech|analytics)|(?:information|data|interests)\b.{0,80}\b(?:marketing|advertis\w+)|based on .{0,60}\bactivity\b/i], none: [/\b(?:do(?:es)? not|not) (?:\w+ )?(?:sell|share|use|track)|\bopt[- ]out\b/i] },
  { cat: 'tracking_ads', all: [/not .{0,40}(?:respond to|honou?r) .{0,40}(?:DNT|do not track)/i] },
  { cat: 'tracking_ads', all: [/(?:reklam|pazarlama|profil)\w* .{0,80}(?:kullan|göster|izle|işle)|çerez\w* .{0,80}(?:reklam|izle|pazarlama)/i], none: [/kullanılmaz|göstermeyiz|izlemeyiz/i] },

  { cat: 'ai_training', all: [/train\w* .{0,80}(?:model|\bAI\b|machine|algorithm)|(?:\bAI\b|machine[- ]learning|artificial intelligence) .{0,80}(?:train|improv|develop)/i], none: [/\b(?:do|does|will|may) not\b/i] },
  { cat: 'ai_training', all: [/(?:yapay z[eê]k|makine öğren|model)\w* .{0,60}(?:eğit|geliştir)/i], none: [/kullanılmaz|kullanmay/i] },
];

/** Başlıklar ve içindekiler satırları iddia sayılmaz. */
const isHeading = (t: string) => t.length < 25 || t.startsWith('|') || (t.length < 80 && !/[.;:!?)”"]$/.test(t));

/**
 * Kör eval'de (eval/results-local-v1-blind.md) en az 5 tahminde %90 üstü kesinlik
 * veren türler. Yalnızca bunlar model onayı olmadan "doğrulandı" sayılır.
 */
export const TRUSTED_RULES: ReadonlySet<CategoryId> = new Set(['arbitration', 'liability_limit']);

export interface RuleHit { category: CategoryId; blockId: number; start: number; end: number; quote: string }

export function runRules(blocks: Block[]): RuleHit[] {
  const hits: RuleHit[] = [];
  for (const b of blocks) {
    for (const s of sentences(b.text)) {
      if (isHeading(s.text)) continue;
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
