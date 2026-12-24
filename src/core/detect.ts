import type { DocType } from './types.ts';
import { foldTr } from './normalize.ts';

const KIND: [DocType, RegExp][] = [
  ['privacy', /privacy|gizlilik|kvkk|aydınlatma|aydinlatma|cookie[- ]?polic|çerez/i],
  ['subscription', /subscription[- ]?terms|billing[- ]?terms|abonelik|üyelik (?:koşul|sözleşme)|uyelik|mesafeli[- ]sat/i],
  ['terms', /terms|\btos\b|\beula\b|conditions|user[- ]agreement|legal\/|kullan[ıi]m[- ](?:ko[şs]ul|[şs]art)|hizmet[- ](?:ko[şs]ul|[şs]art)|s[öo]zle[şs]me/i],
];

const BODY = /\b(?:terms|agreement|personal (?:data|information)|liab\w+|third part\w+|govern\w+|subscription|kullanıcı|koşul\w*|sözleşme\w*|kişisel veri\w*|sorumlu\w*|abonelik\w*)\b/gi;

/** Sayfa türünü yalnızca yerel sinyallerle belirler: adres, başlık, gövde metni. */
export function detect(p: { url: string; title: string; heading: string; text: string }): DocType {
  let path = '';
  try { const u = new URL(p.url); path = decodeURIComponent(u.pathname); } catch { /* geçersiz adres */ }
  for (const [kind, re] of KIND) {
    const hits = [path, p.title, p.heading].filter((s) => re.test(foldTr(s))).length;
    const words = p.text.length / 6 || 1;
    const density = (foldTr(p.text).match(BODY) ?? []).length / words;
    // En az bir başlık/adres sinyali VE uzun, hukuki kelime yoğunluğu olan bir gövde gerekir.
    if (hits >= 1 && p.text.length > 600 && (density > 0.008 || hits >= 2)) return kind;
  }
  return 'unknown';
}

export const TERMS_LINK = /terms|conditions|privacy|legal|subscription|agreement|\btos\b|koşul|şart|sözleşme|gizlilik|kvkk|aydınlatma|abonelik|üyelik|kosul|sart|sozlesme/i;

/** Yalnızca http(s) ve aynı ana alan adına giden, koşul metni gibi görünen bağlantılar kabul edilir. */
export function safeTermsLink(href: string, label: string, pageUrl: string): string | null {
  let u: URL, page: URL;
  try { page = new URL(pageUrl); u = new URL(href, page); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password) return null;
  if (u.hostname !== page.hostname && !u.hostname.endsWith('.' + base(page.hostname)) && u.hostname !== base(page.hostname)) return null;
  let path = u.pathname;
  try { path = decodeURIComponent(path); } catch { /* ham yolu kullan */ }
  if (!TERMS_LINK.test(label) && !TERMS_LINK.test(path)) return null;
  return u.href;
}

function base(host: string): string {
  if (/^[\d.]+$/.test(host) || !host.includes('.')) return host;
  const p = host.split('.');
  // com.tr, co.uk gibi iki parçalı son ekler
  const n = p.length > 2 && p.at(-1)!.length === 2 && /^(?:com|co|org|net|gov|edu|gen|web|av|k12|bel|ac)$/.test(p.at(-2)!) ? 3 : 2;
  return p.slice(-n).join('.');
}
