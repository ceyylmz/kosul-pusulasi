import { readFileSync } from 'node:fs';
import type { Block, Capture, CategoryId } from '../src/core/types.ts';
import { CATEGORY_IDS } from '../src/core/taxonomy.ts';
import { normalize } from '../src/core/normalize.ts';

export interface Gold { category: CategoryId; blockId: number; optional: boolean; key: string }
export interface Doc { id: string; title: string; path: string; docType: Capture['docType']; set: 'gelistirme' | 'ayrilmis' }

export const sources = JSON.parse(readFileSync('eval/sources.json', 'utf8')) as { repo: string; commit: string; docs: Doc[] };

const plain = (s: string) => s
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\\([.#_*\-[\]()])/g, '$1')
  .replace(/^\s*(?:#{1,6}|[*+-]|\d+\.)\s+/, '').replace(/[*_]{1,3}(?=\S)|(?<=\S)[*_]{1,3}/g, '').trim();

export function loadCapture(d: Doc): Capture {
  const blocks: Block[] = readFileSync(`eval/texts/${d.id}.md`, 'utf8').split('\n')
    .filter((l) => l.trim() && !/^\s*(?:[=\-*]\s*){3,}$/.test(l))
    .map((l, id) => ({ id, text: plain(l) })).filter((b) => b.text);
  return { url: `https://github.com/${sources.repo}/blob/${sources.commit}/${encodeURI(d.path)}`, title: d.title, docType: d.docType, blocks, hidden: [] };
}

export function loadGold(cap: Capture, id: string): Gold[] {
  const all = readFileSync('eval/gold.txt', 'utf8');
  const part = all.split(/^\[/m).find((p) => p.startsWith(`${id}]`));
  if (!part) throw new Error(`gold yok: ${id}`);
  return part.split('\n').slice(1).filter((l) => l.trim() && !l.startsWith('#')).flatMap((l) => {
    const optional = l.startsWith('?');
    const [cat, key] = l.replace(/^\?\s*/, '').split(' | ').map((s) => s.trim()) as [CategoryId, string];
    if (!CATEGORY_IDS.includes(cat)) throw new Error(`${id}: kategori hatalı: ${l}`);
    const k = normalize(key).text;
    const hits = cap.blocks.filter((b) => normalize(b.text).text.includes(k));
    if (optional ? hits.length < 1 : hits.length !== 1) throw new Error(`${id}: "${key}" ${hits.length} paragrafta geçiyor (1 olmalı)`);
    return hits.map((h) => ({ category: cat, blockId: h.id, optional, key }));
  });
}
