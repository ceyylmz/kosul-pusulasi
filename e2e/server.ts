/** Test sunucusu: kurgusal siteler, sahte LLM ve Cypress düzeneği. Uzantıya dahil değildir. */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, normalize } from 'node:path';
import { reply } from './fake-llm.ts';

const TYPES: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' };
export const requests: { url: string; auth: string; body: string }[] = [];

export function start(port = 4173, delay = 700) {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const send = (code: number, type: string, data: string | Buffer) => {
      res.writeHead(code, { 'Content-Type': `${type}; charset=utf-8`, 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' });
      res.end(data);
    };
    if (req.method === 'OPTIONS') return send(204, 'text/plain', '');
    if (url.pathname === '/v1/chat/completions') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        requests.push({ url: url.pathname, auth: req.headers.authorization ?? '', body });
        setTimeout(() => send(200, 'application/json', JSON.stringify(reply(JSON.parse(body)))), delay);
      });
      return;
    }
    try {
      // Cypress düzeneği: gerçek panel.js ve content.js, küçük bir chrome API taklidiyle.
      if (url.pathname === '/harness') {
        const html = readFileSync('dist/panel.html', 'utf8').replace('href="panel.css"', 'href="/dist/panel.css"')
          .replace('<script type="module" src="panel.js">', '<script src="/harness/shim.js"></script><script type="module" src="/dist/panel.js">');
        return send(200, 'text/html', html);
      }
      const path = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
      if (!/^\/(?:sites|harness|dist)\//.test(path)) return send(404, 'text/plain', 'yok');
      const file = path.startsWith('/dist/') ? `.${path}` : `./e2e${path}`;
      const type = TYPES[extname(file)] ?? 'text/plain';
      if (type === 'image/png') return send(200, type, readFileSync(file));
      let text = readFileSync(file, 'utf8');
      if (type === 'text/html' && url.searchParams.has('harness')) text += '<script src="/harness/page-shim.js"></script><script src="/dist/content.js"></script>';
      send(200, type, text);
    } catch { send(404, 'text/plain', 'yok'); }
  });
  return new Promise<typeof server>((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

if (process.argv[1]?.endsWith('server.ts')) await start().then(() => console.log('http://127.0.0.1:4173'));
