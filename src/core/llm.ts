import { jsonSchema } from './schema.ts';

export interface LlmSettings { baseURL: string; model: string; apiKey: string }
export type Llm = (system: string, user: string) => Promise<string>;

export function checkSettings(s: LlmSettings): string | null {
  let u: URL;
  try { u = new URL(s.baseURL); } catch { return 'API adresi geçerli değil.'; }
  const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  if (u.protocol !== 'https:' && !(local && u.protocol === 'http:')) return 'API adresi https ile başlamalı.';
  if (/page-ag-testing|page-agent.*\.fcapp\.run/i.test(u.hostname)) return 'page-agent demo LLM’i yalnızca deneme içindir. Kendi anahtarınızı kullanın.';
  if (!s.model.trim()) return 'Model adı boş olamaz.';
  if (!s.apiKey.trim() && !local) return 'API anahtarı boş olamaz.';
  return null;
}

export const endpoint = (s: LlmSettings) => `${s.baseURL.replace(/\/+$/, '')}/chat/completions`;
export const headers = (s: LlmSettings) => ({
  'Content-Type': 'application/json',
  ...(s.apiKey ? { Authorization: `Bearer ${s.apiKey}` } : {}),
});

/** OpenAI uyumlu istemci. Analiz çağrısında araç (tool) tanımı yoktur: model yalnızca JSON üretebilir. */
export function openAiCompatible(s: LlmSettings, fetchFn: typeof fetch = fetch): Llm {
  const err = checkSettings(s);
  if (err) throw new Error(err);
  return async (system, user) => {
    const call = (response_format: unknown) => fetchFn(endpoint(s), {
      method: 'POST',
      headers: headers(s),
      signal: AbortSignal.timeout(120_000),
      body: JSON.stringify({
        model: s.model,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format,
      }),
    });
    let res = await call({ type: 'json_schema', json_schema: { name: 'tos_findings', strict: true, schema: jsonSchema } });
    // Sağlayıcı json_schema desteklemiyorsa json_object'e düş. Şema denetimi yine bizde yapılır.
    if (res.status === 400 || res.status === 422) res = await call({ type: 'json_object' });
    if (!res.ok) throw new Error(res.status === 401 ? 'API anahtarı reddedildi (401).' : `LLM isteği başarısız (HTTP ${res.status}).`);
    const data = await res.json() as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? '';
  };
}
