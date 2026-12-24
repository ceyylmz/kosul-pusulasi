import type { Capture, DocType } from './core/types.ts';

export type ToContent =
  | { type: 'capture' }
  | { type: 'highlight'; blockId: number; start: number; end: number; quote: string }
  | { type: 'terms-links' };

export interface TermsLink { label: string; url: string }
export interface CaptureReply { capture: Capture }
export interface LinksReply { links: TermsLink[] }
export interface HighlightReply { ok: boolean }

/** İçerik betiği -> arka plan: yalnızca rozet için. */
export interface DetectedMessage { type: 'detected'; docType: DocType }

export const AGENT_PORT = 'terms-agent';
/** Panel <-> sayfadaki page-agent. API anahtarı bu kanaldan hiçbir zaman geçmez. */
export type FromAgent =
  | { type: 'llm-request'; id: number; body: string }
  | { type: 'found'; url: string; label: string }
  | { type: 'not-found'; reason: string };
export type ToAgent = { type: 'start'; model: string } | { type: 'llm-response'; id: number; status: number; body: string };
