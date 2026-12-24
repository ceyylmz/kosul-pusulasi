import type { CategoryId } from './types.ts';

export interface Category {
  id: CategoryId;
  label: string;
  /** 0-1. Puandaki ağırlık. Editoryal bir karardır, hukuki bir ölçü değildir. */
  weight: number;
  /** Modelsiz modda ve model açıklaması reddedildiğinde gösterilen sabit açıklama. */
  plain: string;
  /** Modele verilen tanım. */
  definition: string;
  /**
   * Kategori kanıtı: alıntı bu kelimelerden en az birini içermiyorsa bulgu
   * "doğrulandı" olamaz, "belirsiz" kalır.
   */
  anchors: RegExp;
}

export const CATEGORIES: Category[] = [
  {
    id: 'auto_renewal', label: 'Otomatik yenileme', weight: 0.3,
    plain: 'Siz iptal etmedikçe abonelik kendiliğinden yenilenir ve ücret alınmaya devam eder.',
    definition: 'Subscription or trial renews or converts to paid automatically unless the user cancels.',
    anchors: /renew|recurring|until (?:you )?cancel|unless (?:you )?cancel|yenilen|iptal ed|düzenli ödeme/i,
  },
  {
    id: 'no_refund', label: 'İade yok', weight: 0.25,
    plain: 'Ödediğiniz para, belirtilen istisnalar dışında geri verilmez.',
    definition: 'Payments are non-refundable or refunds are denied or left to company discretion.',
    anchors: /refund|credits? for|iade|geri öde/i,
  },
  {
    id: 'price_change', label: 'Fiyat değişikliği', weight: 0.15,
    plain: 'Şirket fiyatı sonradan değiştirebilir.',
    definition: 'Company may change prices or fees for an ongoing service.',
    anchors: /pric|fee|charge|fiyat|ücret|bedel/i,
  },
  {
    id: 'unilateral_change', label: 'Tek taraflı değişiklik', weight: 0.15,
    plain: 'Şirket bu metni tek başına değiştirebilir; kullanmaya devam etmeniz kabul sayılabilir.',
    definition: 'Company may modify the terms or policy on its own, or continued use counts as acceptance of changes.',
    anchors: /chang|modif|updat|revis|amend|değiş|güncelle/i,
  },
  {
    id: 'arbitration', label: 'Tahkim / toplu dava yasağı', weight: 0.35,
    plain: 'Anlaşmazlıkta mahkemeye gitme, jüri veya toplu dava hakkınız sınırlanır.',
    definition: 'Mandatory arbitration, class action waiver, or jury trial waiver.',
    anchors: /arbitrat|class[- ]action|class or representative|jury|tahkim|hakem|toplu dava/i,
  },
  {
    id: 'liability_limit', label: 'Sorumluluk sınırı', weight: 0.2,
    plain: 'Zarar görseniz bile şirketin ödeyeceği tutar sınırlanır veya sıfırlanır.',
    definition: 'Company excludes or caps its liability for damages. Plain warranty disclaimers ("as is") do not count.',
    anchors: /liab|damages|sorumlu|zarar|tazmin/i,
  },
  {
    id: 'indemnity', label: 'Şirketi tazmin etme', weight: 0.25,
    plain: 'Kullanımınız yüzünden şirkete dava açılırsa masrafları sizin karşılamanız istenebilir.',
    definition: 'User must indemnify, defend or hold the company harmless.',
    anchors: /indemnif|hold .{0,60}harmless|tazmin|beri kıl/i,
  },
  {
    id: 'termination', label: 'Hesabı kapatma', weight: 0.2,
    plain: 'Şirket hesabınızı kendi kararıyla askıya alabilir veya kapatabilir.',
    definition: 'Company may suspend, restrict or terminate the user account or access at its own decision.',
    anchors: /terminat|suspend|disabl|restrict|remove|discontinu|revoke|cancel|askıya|kapat|sonlandır|fesh|durdur/i,
  },
  {
    id: 'content_license', label: 'İçerik lisansı', weight: 0.2,
    plain: 'Yüklediğiniz içeriği şirketin kullanmasına geniş bir izin vermiş olursunuz.',
    definition: 'User grants the company a broad license over content the user uploads or posts.',
    anchors: /licen[sc]e|right to use|lisans|kullanım hakkı/i,
  },
  {
    id: 'data_sharing', label: 'Verinin üçüncü taraflarla paylaşımı', weight: 0.25,
    plain: 'Kişisel verileriniz başka şirketlerle paylaşılabilir.',
    definition: 'Personal data is shared with, sold or disclosed to third parties, partners, affiliates or acquirers.',
    anchors: /shar|disclos|sell|transfer|third part|paylaş|aktar|üçüncü (?:taraf|kişi)|sat(?:ar|ıl|ab)/i,
  },
  {
    id: 'tracking_ads', label: 'Reklam ve izleme', weight: 0.15,
    plain: 'Davranışlarınız reklam veya profil çıkarma için izlenebilir.',
    definition: 'Personal data, cookies or activity are used for advertising, cross-site tracking or profiling.',
    anchors: /advertis|\bads?\b|marketing|cookie|track|profil|reklam|çerez|izle|pazarlama/i,
  },
  {
    id: 'ai_training', label: 'Yapay zekâ eğitimi', weight: 0.25,
    plain: 'İçeriğiniz veya verileriniz yapay zekâ modeli eğitmek için kullanılabilir.',
    definition: 'User content or data is used to train or improve AI / machine-learning models.',
    anchors: /\bAI\b|artificial intelligence|machine[- ]learning|train|yapay z[eê]k|makine öğren/i,
  },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [CategoryId, ...CategoryId[]];
export const byId = (id: CategoryId): Category => CATEGORIES.find((c) => c.id === id)!;
