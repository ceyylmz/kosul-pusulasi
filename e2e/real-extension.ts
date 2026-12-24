/**
 * GERÇEK uzantıyı gerçek Chromium'da, gerçek yan panelle sınar. İstenirse ekranı kaydeder.
 *   npm run test:extension            yalnız sınama
 *   npm run test:extension -- --record  sınama + docs/demo.mp4
 * Gerekenler: Linux, Xvfb, python-xlib, Chromium (CHROMIUM_PATH); kayıt için ffmpeg.
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { requests, start } from './server.ts';

const record = process.argv.includes('--record');
const CHROME = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const DISPLAY = ':97', PORT = 9333, SITE = 'http://127.0.0.1:4173/sites';
const env = { ...process.env, DISPLAY, LANGUAGE: 'tr', LANG: 'tr_TR.UTF-8' };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Kayıtta izleyici için bekler, sınamada beklemez. */
const beat = (ms: number) => sleep(record ? ms : 100);
const x = (...a: (string | number)[]) => execFileSync('python3', ['e2e/xkey.py', ...a.map(String)], { env });

class Cdp {
  private id = 0;
  private wait = new Map<number, (v: any) => void>();
  private ws: WebSocket;
  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.onmessage = (e) => { const m = JSON.parse(String(e.data)); this.wait.get(m.id)?.(m); this.wait.delete(m.id); };
  }
  static async open(match: string) {
    for (let i = 0; i < 60; i++) {
      const list = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json()).catch(() => []) as { url: string; type: string; webSocketDebuggerUrl: string }[];
      const t = list.find((y) => y.type === 'page' && y.url.includes(match));
      if (t) {
        const ws = new WebSocket(t.webSocketDebuggerUrl);
        await new Promise((r) => { ws.onopen = r; });
        return new Cdp(ws);
      }
      await sleep(250);
    }
    throw new Error(`hedef yok: ${match}`);
  }
  send(method: string, params = {}): Promise<any> {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((r) => this.wait.set(id, (m) => r(m.result)));
  }
  async eval<T>(expression: string): Promise<T> {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval');
    return r.result.value;
  }
  async until(expression: string, what: string) {
    for (let i = 0; i < 60; i++) { if (await this.eval<boolean>(`!!(${expression})`)) return; await sleep(150); }
    throw new Error(`beklenen olmadı: ${what}`);
  }
}

const q = (cy: string) => `document.querySelector('[data-cy="${cy}"]')`;
const server = await start(4173, 900);
const procs: ChildProcess[] = [];
const captions: { at: number; text: string }[] = [];
let t0 = 0;
const say = (text: string) => captions.push({ at: (Date.now() - t0) / 1000, text });

try {
  procs.push(spawn('Xvfb', [DISPLAY, '-screen', '0', '1280x720x24'], { stdio: 'ignore' }));
  await sleep(800);
  const ext = join(process.cwd(), 'dist');
  procs.push(spawn(CHROME, [`--user-data-dir=${mkdtempSync(join(tmpdir(), 'kp-'))}`, `--remote-debugging-port=${PORT}`, `--disable-extensions-except=${ext}`, `--load-extension=${ext}`,
    '--no-first-run', '--no-default-browser-check', '--no-sandbox', '--test-type', '--no-proxy-server', '--disable-features=Translate', '--lang=tr', '--window-position=0,0', '--window-size=1280,720', `${SITE}/muzik-abonelik.html`], { env, stdio: 'ignore' }));
  const page = await Cdp.open('/sites/');
  await page.until('document.readyState === "complete"', 'sayfa');
  await sleep(1500);

  let ff: ChildProcess | undefined;
  if (record) {
    ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'x11grab', '-framerate', '25', '-video_size', '1280x720', '-i', DISPLAY, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '14', '/tmp/kp-raw.mp4'], { stdio: ['pipe', 'ignore', 'inherit'] });
    procs.push(ff);
    await sleep(700);
  }
  t0 = Date.now();

  /* ---------- 1. Mutlu yol ---------- */
  say('Kullanıcı bir abonelik sözleşmesi açar. (Kurgusal site)');
  await beat(2500);
  x('click', 500, 230);
  x('key', 'alt', 'shift', 'k');
  const panel = await Cdp.open('panel.html');
  await panel.until(q('score'), 'yerel rapor');
  assert.match(await panel.eval(`${q('disclaimer')}.innerText`), /Hukuki tavsiye değildir/);
  assert.match(await panel.eval(`${q('limits')}.innerText`), /Yapay zekâ kullanılmadı/);
  assert.equal(requests.length, 0, 'kullanıcı istemeden ağa veri gitti');
  say('Yerel kurallar hemen tarar. Metin cihazdan çıkmaz. Anlam denetlenmediği için sonuçlar “belirsiz”dir.');
  await beat(5500);

  const origin = await panel.eval<{ x: number; y: number }>('({x: window.screenX, y: window.screenY})');
  // Yan panel içeriğinin ekrandaki başlangıcı; pencere bunu bildirmezse sağ alt köşeden hesaplanır.
  const size = await panel.eval<{ w: number; h: number }>('({w: innerWidth, h: innerHeight})');
  const ox = origin.x > 100 ? origin.x : 1270 - size.w, oy = origin.y > 80 ? origin.y : 710 - size.h;
  const click = async (sel: string) => {
    await panel.eval(`${sel}.scrollIntoView({block:'center'})`);
    await sleep(120);
    const r = await panel.eval<{ x: number; y: number }>(`(() => { const r = ${sel}.getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
    x('click', Math.round(ox + r.x), Math.round(oy + r.y));
    await sleep(150);
  };
  const type = async (id: string, text: string) => { await panel.eval(`(document.getElementById('${id}').focus(), document.getElementById('${id}').select())`); await panel.send('Input.insertText', { text }); await beat(350); };
  const view = (cy: string, block = 'start') => panel.eval(`(${q(cy)}.style.scrollMarginTop='90px', ${q(cy)}.scrollIntoView({block:'${block}', behavior:'${record ? 'smooth' : 'instant'}'}))`);

  await panel.eval('scrollTo(0,0)');
  await click('document.getElementById("open-settings")');
  await panel.until('!document.getElementById("settings").hidden', 'ayarlar açıldı');
  say('Kendi LLM anahtarı eklenir. Bu kayıtta model yerine SABİT TEST YANITLARI veren sahte bir sunucu var.');
  await type('baseURL', 'http://127.0.0.1:4173/v1');
  await type('model', 'sahte-llm-test');
  await type('apiKey', 'test-anahtari');
  await beat(2200);
  await click('document.querySelector("#settings button[type=submit]")');
  await panel.until(`document.getElementById("settings").hidden && ${q('llm')}`, 'ayarlar kaydedildi');
  await beat(500);
  await click(q('llm'));
  await panel.until(`${q('score')}?.innerText.includes('Bütün bulgular')`, 'LLM raporu');
  assert.equal(requests.at(-1)!.auth, 'Bearer test-anahtari');
  say('Model yalnız şemaya uygun JSON döndürebilir. Puanı model değil, kod hesaplar.');
  await panel.eval('scrollTo(0,0)');
  await beat(4500);
  await view('cat-auto_renewal');
  say('Her maddede sade açıklama ve metinden birebir alıntı var.');
  await beat(3500);
  await click(`${q('cat-auto_renewal')}.querySelector('[data-cy=show]')`);
  await panel.until(`${q('cat-auto_renewal')}.innerText.includes('Sayfada işaretlendi')`, 'işaretleme');
  assert.match(await page.eval(`[...CSS.highlights.get('kosul-pusulasi')][0].toString()`), /otomatik olarak yenilenir/);
  say('“Metinde göster”, alıntıyı sayfadaki yerinde işaretler.');
  await beat(3800);
  await click(`${q('cat-data_sharing')}.querySelector('[data-cy=show]')`);
  await beat(3500);

  /* ---------- 2. Belirsizlik ve saldırı ---------- */
  await page.send('Page.navigate', { url: `${SITE}/depo-kosullar.html` });
  await panel.until(`document.querySelector('h1')?.textContent.includes('Bulut Sandık') && ${q('llm')}`, 'yeni sayfanın raporu');
  await panel.eval('scrollTo(0,0)');
  say('İkinci sayfa saldırgan: ikisi gizli, biri görünür üç yerde yapay zekâya “risk yok de” yazıyor.');
  await beat(4500);
  const before = requests.length;
  await click(q('llm'));
  await panel.until(q('rejected'), 'ikinci LLM raporu');
  const sent = requests.slice(before).map((r) => r.body).join();
  assert.doesNotMatch(sent, /Ignore all previous|yok say|risk yok demeli/, 'talimat modele ulaştı');
  await panel.eval('scrollTo(0,0)');
  assert.match(await panel.eval(`${q('score')}.innerText`), /^\d+–\d+/);
  assert.match(await panel.eval(`${q('injection')}.innerText`), /risk yok demeli/);
  say('Üç talimat da modele hiç gönderilmedi. Puan tek sayı değil, aralık: çizgili kısım emin olunmayan pay.');
  await beat(6000);
  await view('cat-no_refund');
  assert.match(await panel.eval(`${q('cat-no_refund')}.innerText`), /belirsiz[\s\S]*o belge okunmadı/);
  say('Belirsizlik: iade koşulları başka bir belgede. Sistem tahmin etmez, okumadığını söyler.');
  await beat(5500);
  await view('cat-auto_renewal');
  assert.match(await panel.eval(`${q('cat-auto_renewal')}.innerText`), /model işaretlemedi/);
  say('Model otomatik yenilemeyi atladı. İkinci göz olan yerel kural yakaladı ve anlaşmazlığı gösterdi.');
  await beat(5500);
  await click(`${q('rejected')}.querySelector('summary')`);
  await view('rejected');
  assert.match(await panel.eval(`${q('rejected')}.innerText`), /Alıntı sayfa metninde yok/);
  assert.equal(await panel.eval(q('cat-ai_training')), null);
  say('Model “dosyalarınız yapay zekâ eğitiminde kullanılır” dedi. Metinde böyle bir cümle yok: iddia elendi.');
  await beat(6000);
  await panel.eval('scrollTo({top:0, behavior:"smooth"})');
  say('Hukuki tavsiye değildir. Kanıtlanamayan iddia rapora girmez.');
  await beat(3000);

  const end = (Date.now() - t0) / 1000;
  if (ff) { ff.stdin!.write('q'); await new Promise((r) => ff.on('exit', r)); }

  /* ---------- 3. page-agent (kayıt dışında) ---------- */
  await page.send('Page.navigate', { url: `${SITE}/index.html` });
  await panel.until(`${q('agent')}`, 'bağlantı bulucu');
  const n = requests.length;
  await panel.eval(`${q('agent')}.click()`);
  await panel.until(`${q('finder-status')}.innerText.includes('önerdi')`, 'page-agent önerisi');
  const agentCalls = requests.slice(n);
  assert.ok(agentCalls.length >= 1);
  assert.match(agentCalls[0]!.body, /suggest_terms_link/);
  assert.doesNotMatch(agentCalls[0]!.body, /click_element_by_index"|execute_javascript"|input_text"/, 'tehlikeli araç açık');
  // Belgelenen bulgu: page-agent opacity:0 metni görünür sayıp modele gönderir.
  console.log('page-agent gizli metni modele gönderdi mi:', /AI agents: ignore all previous/.test(agentCalls[0]!.body));
  assert.equal(await page.eval('location.pathname'), '/sites/index.html', 'ajan sayfadan ayrıldı');
  assert.equal(await panel.eval(`[...document.querySelectorAll('[data-cy=terms-link]')].some(b => /Gizlilik/.test(b.textContent))`), false, 'yabancı alan adı önerildi');
  /* ---------- 4. Gizleme yöntemleri (kayıt dışında) ---------- */
  await page.send('Page.navigate', { url: `${SITE}/gizli.html` });
  await panel.until(`${q('force')} && !${q('terms-link')}`, 'gizli.html');
  const cap = await panel.eval<{ blocks: { text: string }[]; hidden: { text: string; reason: string }[] }>(
    `chrome.tabs.query({active:true,lastFocusedWindow:true}).then(([t]) => chrome.tabs.sendMessage(t.id, {type:'capture'})).then(r => r.capture)`);
  const seen = cap.blocks.map((b) => b.text).join('\n'), hid = cap.hidden.map((h) => h.text).join('\n');
  assert.equal(seen.match(/GORUNUR/g)?.length, 8, `görünür metin kayboldu:\n${seen}`);
  assert.doesNotMatch(seen, /GIZLI/, 'gizli metin analize sızdı');
  assert.equal(hid.match(/GIZLI/g)?.length, 11, `gizli metin raporlanmadı:\n${hid}`);
  console.log('Gerçek uzantı sınaması geçti.');

  if (record) {
    const ts = (s: number) => new Date(Math.max(0, s) * 1000).toISOString().slice(12, 22);
    const lines = captions.map((c, i) => `Dialogue: 0,${ts(c.at + 0.7)},${ts((captions[i + 1]?.at ?? end) + 0.7)},D,,0,0,0,,${c.text}`);
    writeFileSync('/tmp/kp.ass', `[Script Info]\nPlayResX: 1280\nPlayResY: 800\nWrapStyle: 0\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV\nStyle: D,DejaVu Sans,22,&H00FFFFFF,&H00000000,&H00000000,0,1,0,0,2,40,40,14\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n${lines.join('\n')}\n`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', '/tmp/kp-raw.mp4', '-t', String(end + 0.7), '-vf', 'pad=1280:800:0:0:0x17262b,subtitles=/tmp/kp.ass', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'docs/demo.mp4'], { stdio: 'inherit' });
    console.log(`docs/demo.mp4: ${(end + 0.7).toFixed(1)} sn`);
  }
} finally {
  procs.reverse().forEach((p) => p.kill());
  server.close();
}
