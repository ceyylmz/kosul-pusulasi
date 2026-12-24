export type CategoryId =
  | 'auto_renewal' | 'no_refund' | 'price_change' | 'unilateral_change'
  | 'arbitration' | 'liability_limit' | 'indemnity' | 'termination'
  | 'content_license' | 'data_sharing' | 'tracking_ads' | 'ai_training';

export type DocType = 'terms' | 'privacy' | 'subscription' | 'unknown';

/** Sayfadan yakalanan bir metin bloğu (paragraf, liste maddesi, başlık...). */
export interface Block { id: number; text: string }

/** Kullanıcının göremediği, bu yüzden analize ALINMAYAN metin. */
export interface HiddenText { text: string; reason: string }

export interface Capture {
  url: string;
  title: string;
  docType: DocType;
  blocks: Block[];
  hidden: HiddenText[];
}

export type Status = 'verified' | 'uncertain';
export type Source = 'llm' | 'rule' | 'both';

export interface Finding {
  category: CategoryId;
  quote: string;
  blockId: number;
  /** Bloğun içindeki karakter aralığı. Alıntı her zaman block.text.slice(start, end) değeridir. */
  start: number;
  end: number;
  explanation: string;
  status: Status;
  source: Source;
  /** "Belirsiz" ise nedenleri; boşsa doğrulanmıştır. */
  reasons: string[];
}

export interface Rejected { category: string; quote: string; reason: string }

/** low: yalnız doğrulanan bulgular. high: belirsizler de doğruysa. */
export interface Score { low: number; high: number; band: string }

export interface Report {
  url: string;
  title: string;
  docType: DocType;
  mode: 'llm' | 'local';
  /** null: güvenilir puan verilemiyor. Nedeni `limits` içinde yazar. */
  score: Score | null;
  findings: Finding[];
  rejected: Rejected[];
  injection: { hiddenCount: number; hiddenChars: number; suspicious: string[] };
  /** Modelin gerçekten okuduğu metnin oranı (0-1). */
  coverage: number;
  limits: string[];
}
