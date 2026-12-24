import { expect, it } from 'vitest';
import { openAiCompatible } from '../src/core/llm.ts';

const s = { baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/', model: 'm', apiKey: 'k' };
const ok = () => new Response(JSON.stringify({ choices: [{ message: { content: '{"findings":[]}' } }] }));

it('dakika sınırında bekleyip yeniden dener; adresteki sondaki eğik çizgi sorun olmaz', async () => {
  const replies = [new Response('', { status: 429 }), new Response('', { status: 429 }), ok()];
  const urls: string[] = [], waits: number[] = [];
  const llm = openAiCompatible(s, async (u) => { urls.push(String(u)); return replies.shift()!; }, async (ms) => { waits.push(ms); });
  expect(await llm('', '')).toBe('{"findings":[]}');
  expect(waits).toEqual([5000, 20000]);
  expect(urls[0]).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
});
it('json_schema reddedilirse json_object dener, sınır dolduysa açık hata verir', async () => {
  const formats: string[] = [];
  const llm = openAiCompatible(s, async (_u, i) => { const f = JSON.parse(String(i!.body)).response_format.type; formats.push(f); return f === 'json_schema' ? new Response('', { status: 400 }) : ok(); });
  await llm('', '');
  expect(formats).toEqual(['json_schema', 'json_object']);
  await expect(openAiCompatible(s, async () => new Response('', { status: 429 }), async () => {})('', '')).rejects.toThrow(/sınırı doldu/);
});
