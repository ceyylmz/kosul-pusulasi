import type { Capture, Finding, Report } from '../core/types.ts';
import type { CaptureReply, FromAgent, HighlightReply, LinksReply, TermsLink, ToAgent, ToContent } from '../messages.ts';
import { AGENT_PORT } from '../messages.ts';
import { analyze } from '../core/pipeline.ts';
import { byId } from '../core/taxonomy.ts';
import { checkSettings, endpoint, headers, openAiCompatible, type LlmSettings } from '../core/llm.ts';
import { safeTermsLink } from '../core/detect.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const main = $('main');

/** Sayfadan ve modelden gelen her şey textContent ile yazılır; innerHTML bu projede kullanılmaz. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: { class?: string; text?: string; cy?: string } = {}, ...kids: (Node | string | null)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (props.class) e.className = props.class;
  if (props.text !== undefined) e.textContent = props.text;
  if (props.cy) e.dataset.cy = props.cy;
  e.append(...kids.filter((k) => k !== null));
  return e;
}
function button(text: string, onClick: () => void, cls = '', cy = '') {
  const b = el('button', { text, class: cls, cy });
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

let settings: LlmSettings | null = null;
let tab: { id: number; url: string } | null = null;
let run = 0; // eski bir analizin sonucu yeni sayfanın üstüne yazılmasın

async function ask<R>(tabId: number, msg: ToContent): Promise<R> {
  try { return await chrome.tabs.sendMessage(tabId, msg) as R; } catch {
    // Sekme uzantıdan önce açılmışsa içerik betiği yoktur.
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    return await chrome.tabs.sendMessage(tabId, msg) as R;
  }
}

async function load(force = false) {
  const me = ++run;
  const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (me !== run) return;
  if (!t?.id || !/^https?:/.test(t.url ?? '')) {
    tab = null;
    main.replaceChildren(el('p', { text: 'Bu sayfa incelenemez. Bir sitenin kullanım koşullarını, gizlilik politikasını veya abonelik şartlarını açın.' }));
    return;
  }
  tab = { id: t.id, url: t.url! };
  let cap: Capture;
  try { cap = (await ask<CaptureReply>(t.id, { type: 'capture' })).capture; } catch {
    if (me === run) main.replaceChildren(el('p', { text: 'Sayfa okunamadı. Sayfayı yenileyip tekrar deneyin.' }));
    return;
  }
  if (me !== run) return;
  if (cap.docType === 'unknown' && !force) return showFinder(t.id);
  const report = await analyze(cap); // tamamen cihazda
  if (me === run) render(report, cap);
}

async function analyzeWithLlm(cap: Capture) {
  if (!settings) { toggleSettings(true); return; }
  const me = ++run;
  const status = el('p', { cy: 'progress', text: 'Yapay zekâ metni okuyor…' });
  main.replaceChildren(status);
  const report = await analyze(cap, {
    llm: openAiCompatible(settings),
    onProgress: (i, n) => { if (me === run && i < n) status.textContent = `Yapay zekâ metni okuyor… Bölüm ${i + 1}/${n}`; },
  });
  if (me === run) render(report, cap);
}

const KIND = { terms: 'Kullanım koşulları', privacy: 'Gizlilik politikası', subscription: 'Abonelik şartları', unknown: 'Belge türü belirlenemedi' };

function render(r: Report, cap: Capture) {
  const out: (Node | null)[] = [
    el('h1', { text: r.title || new URL(r.url).hostname }),
    el('p', { class: 'meta', text: `${KIND[r.docType]} · ${new URL(r.url).hostname} · ${r.mode === 'llm' ? 'yapay zekâ + yerel kurallar' : 'yalnız yerel kurallar'}` }),
    scoreView(r), injectionView(r),
  ];
  if (r.mode === 'local') {
    out.push(el('div', { class: 'ask' },
      button('Yapay zekâ ile incele', () => void analyzeWithLlm(cap), 'main', 'llm'),
      el('p', { text: settings ? `Sayfa metni ${new URL(settings.baseURL).hostname} adresine gönderilir.` : 'Önce kendi API anahtarınızı eklemeniz gerekir. Şu ana kadar hiçbir veri cihazınızdan çıkmadı.' })));
  }
  const groups = new Map<string, Finding[]>();
  for (const f of r.findings) groups.set(f.category, [...(groups.get(f.category) ?? []), f]);
  for (const fs of groups.values()) out.push(categoryView(fs));

  const after = el('div', { class: 'after' });
  if (r.rejected.length) {
    after.append(el('details', { cy: 'rejected' },
      el('summary', { text: `Kanıtlanamadığı için elenen model çıktısı (${r.rejected.length})` }),
      el('ul', {}, ...r.rejected.map((x) => el('li', {}, el('b', { text: x.reason }), ` “${x.quote.slice(0, 160)}”`)))));
  }
  if (r.limits.length) after.append(el('h2', { text: 'Bu raporun sınırları' }), el('ul', { cy: 'limits' }, ...r.limits.map((l) => el('li', { text: l }))));
  out.push(after);
  main.replaceChildren(...out.filter((x) => x !== null));
}

function scoreView(r: Report): HTMLElement {
  if (!r.score) {
    return el('section', { class: 'score', cy: 'no-score' }, el('div', { class: 'none' }, el('div', {},
      el('h2', { text: 'Puan verilmedi' }),
      el('p', { text: 'Güvenilir bir puan için yeterli dayanak yok. Nedeni aşağıda, “Bu raporun sınırları” bölümünde.' }))));
  }
  const { low, high, band } = r.score;
  const sure = el('div', { class: 'sure' }), maybe = el('div', { class: 'maybe' });
  sure.style.width = `${low}%`;
  maybe.style.width = `${high - low}%`;
  return el('section', { class: 'score', cy: 'score' },
    el('div', { class: 'num' }, low === high ? `${low}` : `${low}–${high}`, el('small', { text: ` / 100 · risk: ${band}` })),
    el('div', { class: 'track' }, sure, maybe),
    el('p', { text: low === high ? 'Bütün bulgular doğrulandı.' : `Doğrulanan maddeler ${low} puan. Çizgili kısım, belirsiz maddeler de doğruysa ulaşılacak puan.` }));
}

function injectionView(r: Report): HTMLElement | null {
  const { suspicious, hiddenCount, hiddenChars } = r.injection;
  if (!suspicious.length && !hiddenCount) return null;
  if (!suspicious.length && hiddenChars < 200) return null; // ekran okuyucu etiketleri gibi olağan gizli metin
  return el('section', { class: suspicious.length ? 'warn' : '', cy: 'injection' },
    el('h2', { text: suspicious.length ? 'Sayfada yapay zekâya yazılmış talimat var' : 'Sayfada gizli metin var' }),
    suspicious.length ? el('p', { text: 'Bu cümleler analize alınmadı:' }) : el('p', { text: `${hiddenChars} karakterlik görünmeyen metin analize alınmadı.` }),
    suspicious.length ? el('ul', {}, ...suspicious.slice(0, 5).map((s) => el('li', { text: `“${s.slice(0, 200)}”` }))) : null,
    suspicious.length && hiddenChars ? el('p', { text: `Ayrıca sayfada görünmeyen ${hiddenChars} karakterlik metin de analize alınmadı.` }) : null);
}

const SOURCE = { llm: 'yapay zekâ buldu', rule: 'yerel kural buldu', both: 'yapay zekâ ve yerel kural buldu' };

function categoryView(fs: Finding[]): HTMLElement {
  const cat = byId(fs[0]!.category);
  const best = fs.some((f) => f.status === 'verified') ? 'verified' : 'uncertain';
  const shared = fs.every((f) => f.explanation === fs[0]!.explanation) ? fs[0]!.explanation : null;
  const items = [...fs].sort((a, b) => Number(b.status === 'verified') - Number(a.status === 'verified')).map((f) => {
    const note = el('span', { text: SOURCE[f.source] });
    return el('div', { class: 'item', cy: 'finding' },
      shared ? null : el('p', { class: 'plain', text: f.explanation }),
      el('blockquote', { text: `“${f.quote}”`, cy: 'quote' }),
      f.reasons.length ? el('p', { class: 'why', cy: 'why', text: 'Belirsiz: ' + f.reasons.join(' ') }) : null,
      el('div', { class: 'foot' }, button('Metinde göster', async () => {
        const ok = tab && (await ask<HighlightReply>(tab.id, { type: 'highlight', blockId: f.blockId, start: f.start, end: f.end, quote: f.quote }).catch(() => ({ ok: false }))).ok;
        note.textContent = ok ? 'Sayfada işaretlendi' : 'Sayfa değişmiş; Yenile’ye basın';
      }, '', 'show'), note));
  });
  const box = el('section', { class: 'cat', cy: `cat-${cat.id}` },
    el('div', { class: 'top' }, el('h3', { text: cat.label }), el('span', { class: `chip ${best}`, text: best === 'verified' ? 'doğrulandı' : 'belirsiz' })),
    shared ? el('p', { class: 'plain', text: shared }) : null, ...items.slice(0, 1));
  if (items.length > 1) box.append(el('details', {}, el('summary', { text: `${items.length - 1} alıntı daha` }), ...items.slice(1)));
  return box;
}

/* --- Koşul metni olmayan sayfa: bağlantıyı bul --- */

async function showFinder(tabId: number) {
  const { links } = await ask<LinksReply>(tabId, { type: 'terms-links' }).catch(() => ({ links: [] as TermsLink[] }));
  const status = el('p', { class: 'meta', cy: 'finder-status' });
  const list = el('div', { class: 'bar' });
  const add = (l: TermsLink) => {
    // Sayfadan gelen adres panelde yeniden denetlenir.
    const url = tab && safeTermsLink(l.url, l.label, tab.url);
    if (url) list.append(button(l.label || url, () => void chrome.tabs.update(tabId, { url }), '', 'terms-link'));
  };
  links.forEach(add);
  const agentBtn = button('Yapay zekâ ile ara', () => { agentBtn.disabled = true; void runAgent(tabId, add, (s) => { status.textContent = s; agentBtn.disabled = false; }); }, '', 'agent');
  main.replaceChildren(
    el('h1', { text: 'Bu sayfa koşul metni gibi görünmüyor' }),
    el('p', { text: links.length ? 'Bu sitede şu metinler var:' : 'Sayfada koşul metnine giden belirgin bir bağlantı bulunamadı.' }),
    list, status,
    el('div', { class: 'bar' }, settings ? agentBtn : null, button('Yine de bu sayfayı incele', () => void load(true), '', 'force')));
}

/** page-agent sayfada çalışır; LLM isteklerini anahtarı bilen panel yapar. */
async function runAgent(tabId: number, add: (l: TermsLink) => void, done: (s: string) => void) {
  const s = settings!;
  await chrome.scripting.executeScript({ target: { tabId }, files: ['agent.js'] });
  const port = chrome.tabs.connect(tabId, { name: AGENT_PORT });
  const send = (m: ToAgent) => port.postMessage(m);
  let calls = 0;
  port.onMessage.addListener(async (m: FromAgent) => {
    if (m.type === 'llm-request') {
      if (++calls > 8) { port.disconnect(); done('Ajan çok fazla istek yaptı; durduruldu.'); return; }
      try {
        // Yalnızca model ve mesajlar geçer; adres ve anahtar her zaman ayarlardan gelir.
        const body = { ...JSON.parse(m.body) as object, model: s.model };
        const res = await fetch(endpoint(s), { method: 'POST', headers: headers(s), body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
        send({ type: 'llm-response', id: m.id, status: res.status, body: await res.text() });
      } catch { send({ type: 'llm-response', id: m.id, status: 502, body: '{}' }); }
    } else if (m.type === 'found') { add({ url: m.url, label: m.label }); done('Yapay zekâ bu bağlantıyı önerdi. Açmak için tıklayın.'); }
    else done(m.reason);
  });
  port.onDisconnect.addListener(() => done(''));
  send({ type: 'start', model: s.model });
}

/* --- Ayarlar --- */

function toggleSettings(open = $('settings').hidden) {
  $('settings').hidden = !open;
  $('open-settings').setAttribute('aria-expanded', String(open));
  if (open) $('baseURL').focus();
}
async function readSettings() {
  // İçerik betikleri de storage okuyabilir; anahtarı onlara kapat.
  await Promise.all([chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' }), chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })]);
  const a = (await chrome.storage.local.get('llm')).llm as LlmSettings | undefined;
  const b = (await chrome.storage.session.get('llm')).llm as LlmSettings | undefined;
  settings = b ?? a ?? null;
  if (settings) { $<HTMLInputElement>('baseURL').value = settings.baseURL; $<HTMLInputElement>('model').value = settings.model; $<HTMLInputElement>('apiKey').value = settings.apiKey; $<HTMLInputElement>('remember').checked = !!a; }
}
$('open-settings').addEventListener('click', () => toggleSettings());
$('refresh').addEventListener('click', () => void load());
$('forget').addEventListener('click', async () => {
  await Promise.all([chrome.storage.local.remove('llm'), chrome.storage.session.remove('llm')]);
  settings = null;
  $<HTMLInputElement>('apiKey').value = '';
  void load();
});
$('settings').addEventListener('submit', async (e) => {
  e.preventDefault();
  const s: LlmSettings = { baseURL: $<HTMLInputElement>('baseURL').value.trim(), model: $<HTMLInputElement>('model').value.trim(), apiKey: $<HTMLInputElement>('apiKey').value.trim() };
  const err = checkSettings(s);
  $('settings-error').textContent = err ?? '';
  if (err) return;
  const keep = $<HTMLInputElement>('remember').checked;
  await (keep ? chrome.storage.session : chrome.storage.local).remove('llm');
  await (keep ? chrome.storage.local : chrome.storage.session).set({ llm: s });
  settings = s;
  toggleSettings(false);
  void load();
});

chrome.tabs.onActivated.addListener(() => void load());
chrome.tabs.onUpdated.addListener((id, info) => { if (id === tab?.id && info.status === 'complete') void load(); });
void readSettings().then(() => load());
