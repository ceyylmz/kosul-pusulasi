import { capture, highlight } from './capture.ts';
import { safeTermsLink, TERMS_LINK } from '../core/detect.ts';
import type { CaptureReply, DetectedMessage, HighlightReply, LinksReply, TermsLink, ToContent } from '../messages.ts';

const w = window as unknown as { __kosulPusulasi?: boolean };
if (!w.__kosulPusulasi) {
  w.__kosulPusulasi = true;

  const announce = () => {
    const msg: DetectedMessage = { type: 'detected', docType: capture().docType };
    chrome.runtime.sendMessage(msg).catch(() => { /* arka plan uykuda veya uzantı yenilendi */ });
  };
  announce();
  setTimeout(announce, 2500); // metni sonradan yükleyen siteler

  chrome.runtime.onMessage.addListener((m: ToContent, _s, reply: (r: CaptureReply | HighlightReply | LinksReply) => void) => {
    if (m.type === 'capture') reply({ capture: capture() });
    else if (m.type === 'highlight') reply({ ok: highlight(m.blockId, m.start, m.end, m.quote) });
    else if (m.type === 'terms-links') {
      const seen = new Map<string, TermsLink>();
      for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
        const label = (a.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
        const url = TERMS_LINK.test(label) ? safeTermsLink(a.href, label, location.href) : null;
        if (url && !seen.has(url)) seen.set(url, { label, url });
      }
      reply({ links: [...seen.values()].slice(0, 6) });
    }
  });
}
