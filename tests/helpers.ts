import type { Capture } from '../src/core/types.ts';
import type { Llm } from '../src/core/llm.ts';

export const FILLER = Array.from({ length: 8 }, (_, i) =>
  `Section ${i + 1} describes how the service works and what you can expect of it when you open the application on your phone or in your browser.`);
export const RISKY = [
  'Your subscription automatically renews each month until you cancel it in your settings.',
  'We may suspend or terminate your account at any time without notice.',
  'You agree to resolve any dispute through binding arbitration and waive your right to a jury trial.',
  'We do not sell your personal information to anyone.',
];
export const cap = (lines: string[] = [...FILLER, ...RISKY]): Capture => ({
  url: 'https://example.com/terms', title: 'Terms', docType: 'terms', hidden: [], blocks: lines.map((text, id) => ({ id, text })),
});
export const says = (findings: unknown): Llm => async () => JSON.stringify({ findings });
export const claim = (o: object = {}) => ({ category: 'auto_renewal', quote: RISKY[0], explanation_tr: 'İptal etmezseniz her ay yenilenir.', uncertainty: 'none', ...o });
