import type { Block, Capture, HiddenText } from '../core/types.ts';
import { detect } from '../core/detect.ts';

const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'IFRAME', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON']);
const CHROME = new Set(['NAV', 'HEADER', 'FOOTER']);

/** Bloktaki her karakterin DOM'daki yeri; "metinde göster" için. */
interface Located { nodes: Text[]; node: number[]; offset: number[] }
let located: Located[] = [];
let last: Block[] = [];

function rgb(c: string): [number, number, number, number] | null {
  const m = c.match(/^rgba?\(([^)]+)\)$/);
  if (!m) return null;
  const [r = 0, g = 0, b = 0, a = 1] = m[1]!.split(/[,/\s]+/).filter(Boolean).map(Number);
  return [r, g, b, a];
}
const lum = ([r, g, b]: number[]) => {
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
};

function background(el: Element): number[] | null {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.backgroundImage !== 'none') return null; // karar verilemez
    const c = rgb(s.backgroundColor);
    if (!c) return null;
    if (c[3] > 0.9) return c;
    if (c[3] > 0) return null;
  }
  return [255, 255, 255];
}

/**
 * Metnin KULLANICIYA görünüp görünmediği. page-agent'ın kendi süzgeci yalnızca
 * boyut, visibility ve display'e bakar; saydam, minik, ekran dışı ve arka planla
 * aynı renkteki metni görünür sayar. Bu yüzden burada ayrı bir denetim var.
 */
function hiddenReason(el: Element): string | null {
  const s = getComputedStyle(el);
  if (s.display === 'none') return 'display:none';
  if (s.visibility !== 'visible') return 'visibility:hidden';
  if (Number(s.opacity) < 0.1) return 'saydam';
  if (parseFloat(s.fontSize) < 4) return 'okunamayacak kadar küçük';
  if (/inset\((?:50|100)%/.test(s.clipPath) || /rect\(0(?:px)?[, ]+0(?:px)?[, ]+0(?:px)?[, ]+0(?:px)?\)|rect\(1px, 1px, 1px, 1px\)/.test(s.clip)) return 'kırpılmış';
  if (s.display !== 'contents') {
    if (!el.checkVisibility()) return 'kapalı bölüm'; // kapalı <details>, content-visibility
    const r = el.getBoundingClientRect();
    if (s.overflow !== 'visible' && (r.width <= 2 || r.height <= 2)) return 'kırpılmış';
    if (r.width > 0 && (r.right + scrollX < 0 || r.bottom + scrollY < 0)) return 'ekran dışında';
  }
  return null;
}
function invisibleColor(el: Element): boolean {
  const c = rgb(getComputedStyle(el).color), b = background(el);
  if (!c) return false;
  if (c[3] < 0.1) return true;
  if (!b) return false;
  const [x, y] = [lum(c), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05) < 1.15;
}

function root(): Element {
  const all = document.body.innerText.length || 1;
  for (const sel of ['main', '[role=main]', 'article']) {
    const el = document.querySelectorAll<HTMLElement>(sel);
    if (el.length === 1 && el[0]!.innerText.length > all * 0.5) return el[0]!;
  }
  return document.body;
}

export function capture(): Capture {
  const blocks: Block[] = [];
  const hidden: HiddenText[] = [];
  located = [];
  let text = '';
  let loc: Located = { nodes: [], node: [], offset: [] };

  const flush = () => {
    if (text.endsWith(' ')) { text = text.slice(0, -1); loc.node.pop(); loc.offset.pop(); }
    if (text) { blocks.push({ id: blocks.length, text }); located.push(loc); }
    text = '';
    loc = { nodes: [], node: [], offset: [] };
  };
  const push = (n: Text) => {
    const idx = loc.nodes.push(n) - 1;
    for (let i = 0; i < n.data.length; i++) {
      let ch = n.data[i]!;
      if (/\s/.test(ch)) { if (!text || text.endsWith(' ')) continue; ch = ' '; }
      text += ch; loc.node.push(idx); loc.offset.push(i);
    }
  };

  const top = root();
  const walk = (el: Element, why: string | null) => {
    if (SKIP.has(el.tagName.toUpperCase()) || (el !== top && top === document.body && CHROME.has(el.tagName))) return;
    why ??= hiddenReason(el);
    const inline = /^(?:inline|contents)/.test(getComputedStyle(el).display);
    if (!inline) flush();
    let colorHidden: boolean | null = null;
    const closed = el instanceof HTMLDetailsElement && !el.open;
    for (const c of el.childNodes) {
      if (closed && !(c instanceof Element) && !why) { if (c.textContent?.trim()) hidden.push({ text: c.textContent.trim(), reason: 'kapalı bölüm' }); }
      else if (c instanceof Element) walk(c, why);
      else if (c instanceof Text) {
        if (!c.data.trim()) { if (!why) push(c); continue; }
        const reason = why ?? ((colorHidden ??= invisibleColor(el)) ? 'arka planla aynı renk' : null);
        if (!reason) { push(c); continue; }
        const t = c.data.replace(/\s+/g, ' ').trim();
        const prev = hidden.at(-1);
        if (prev && prev.reason === reason) prev.text += ' ' + t;
        else hidden.push({ text: t, reason });
      }
    }
    if (el.tagName === 'BR' || !inline) flush();
  };
  walk(top, null);
  flush();

  last = blocks;
  const heading = document.querySelector('h1')?.textContent ?? '';
  return {
    url: location.href, title: document.title || heading,
    docType: detect({ url: location.href, title: document.title, heading, text: blocks.map((b) => b.text).join('\n') }),
    blocks, hidden,
  };
}

export function highlight(blockId: number, start: number, end: number, quote: string): boolean {
  // Sayfa yakalamadan sonra değiştiyse yanlış yeri göstermek yerine başarısız ol.
  if (last[blockId]?.text.slice(start, end) !== quote) return false;
  const l = located[blockId]!;
  const a = l.nodes[l.node[start]!], b = l.nodes[l.node[end - 1]!];
  if (!a?.isConnected || !b?.isConnected) return false;
  const range = document.createRange();
  try { range.setStart(a, l.offset[start]!); range.setEnd(b, l.offset[end - 1]! + 1); } catch { return false; }
  if (range.toString().replace(/\s+/g, ' ').trim() !== quote.trim()) return false;
  if (!document.getElementById('kosul-pusulasi-style')) {
    const st = document.createElement('style');
    st.id = 'kosul-pusulasi-style';
    st.textContent = '::highlight(kosul-pusulasi){background:#ffd84d;color:#1b1b1b}';
    document.head.append(st);
  }
  CSS.highlights.set('kosul-pusulasi', new Highlight(range));
  a.parentElement?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  return true;
}
