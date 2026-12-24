// Panel tarafı: panel.js'in kullandığı chrome API parçaları. Sayfa, soldaki iframe'dir.
(() => {
  const style = document.createElement('style');
  style.textContent = 'html{background:#f4f6f4}body{margin-left:calc(100vw - 420px);min-height:100vh}#page{position:fixed;left:0;top:0;border:0;width:calc(100vw - 420px);height:100vh;background:#fff}';
  const frame = document.createElement('iframe');
  frame.id = 'page';
  const show = (u) => { const x = new URL(u, location.href); x.searchParams.set('harness', '1'); frame.src = x.href; };
  show(new URLSearchParams(location.search).get('page') || '/sites/index.html');
  document.head.append(style);
  document.body.append(frame);
  const updated = [];
  const ready = new Promise((r) => frame.addEventListener('load', r, { once: true }));
  frame.addEventListener('load', () => updated.forEach((f) => f(1, { status: 'complete' })));
  const area = () => { const m = new Map(); return { get: async (k) => (m.has(k) ? { [k]: m.get(k) } : {}), set: async (o) => { Object.entries(o).forEach(([k, v]) => m.set(k, v)); }, remove: async (k) => { m.delete(k); }, setAccessLevel: async () => {} }; };
  window.chrome = Object.assign(window.chrome || {}, {
    tabs: {
      query: async () => { await ready; return [{ id: 1, url: frame.contentWindow.location.href }]; },
      sendMessage: (_id, m) => new Promise((ok) => frame.contentWindow.__onMessage(m, {}, ok)),
      update: async (_id, { url }) => show(url),
      onActivated: { addListener() {} },
      onUpdated: { addListener: (f) => updated.push(f) },
    },
    scripting: { executeScript: async () => { throw new Error('düzenekte yok'); } },
    storage: { local: area(), session: area() },
  });
})();
