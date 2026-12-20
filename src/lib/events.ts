import type { PrHit } from './calc/prs';

type PrEvent = { exerciseName: string; hits: PrHit[] };
type Listener = (e: PrEvent) => void;
const listeners = new Set<Listener>();

export function onPr(l: Listener) { listeners.add(l); return () => { listeners.delete(l); }; }
export function emitPr(e: PrEvent) { listeners.forEach((l) => l(e)); }
