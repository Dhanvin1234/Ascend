import { ACCENT, ACCENT_RGB } from '../lib/theme';
import type { Muscle } from '../db/types';
import { heatLevel } from '../lib/calc/volume';

type Shape = { m: Muscle | null; d?: string; e?: [number, number, number, number]; mirror?: boolean };

// Original stylised figure, viewBox 0 0 100 200. Left-side shapes are mirrored to the right.
const FRONT: Shape[] = [
  { m: null, e: [50, 13, 8, 9.5] },
  { m: 'neck', d: 'M45 21 h10 v6 h-10 Z' },
  { m: 'traps', d: 'M45 27 L38 30 L44 31 Z', mirror: true },
  { m: 'shoulders', d: 'M37 30 Q27 30 25 40 Q29 43 34 41 Q36 35 37 30 Z', mirror: true },
  { m: 'chest', d: 'M49 31 L38 31 Q34 38 36 46 Q43 50 49 47 Z', mirror: true },
  { m: 'biceps', d: 'M25 43 Q22 51 23 59 L29 58 Q31 50 33 43 Z', mirror: true },
  { m: 'forearms', d: 'M23 61 Q19 70 18 80 L23 81 Q27 71 29 61 Z', mirror: true },
  { m: null, e: [20.5, 85, 3, 4] },
  { m: 'abs', d: 'M43.5 49 h6 v8 h-6 Z M43.5 58.5 h6 v8 h-6 Z M43.5 68 h6 v9 h-6 Z', mirror: true },
  { m: 'obliques', d: 'M37 48 Q41 50 42 50 L42 78 Q38 74 37 66 Q35 56 37 48 Z', mirror: true },
  { m: 'abductors', d: 'M37 80 Q34 86 35 94 L38 92 L41 80 Z', mirror: true },
  { m: 'quads', d: 'M41 82 Q36 94 37 124 Q42 128 47 124 Q48 104 49 84 Z', mirror: true },
  { m: 'adductors', d: 'M49 84 L49 108 Q47 100 46 92 Z', mirror: true },
  { m: null, e: [42, 130, 4, 4] },
  { m: 'calves', d: 'M38 136 Q36 150 39 168 L43 168 Q46 150 45 136 Z', mirror: true },
  { m: null, d: 'M38 172 h7 l1 6 h-10 Z', mirror: true },
];

const BACK: Shape[] = [
  { m: null, e: [50, 13, 8, 9.5] },
  { m: 'neck', d: 'M45 21 h10 v5 h-10 Z' },
  { m: 'traps', d: 'M50 26 L38 31 L44 34 L50 48 L56 34 L62 31 Z' },
  { m: 'shoulders', d: 'M37 30 Q27 30 25 40 Q29 43 34 41 Q36 35 37 30 Z', mirror: true },
  { m: 'back', d: 'M43 35 L49 47 L49 54 L40 50 Q38 42 43 35 Z', mirror: true },
  { m: 'lats', d: 'M36 42 Q34 56 40 70 L48 70 L48 57 L39 52 Z', mirror: true },
  { m: 'triceps', d: 'M25 43 Q22 51 23 59 L29 58 Q31 50 33 43 Z', mirror: true },
  { m: 'forearms', d: 'M23 61 Q19 70 18 80 L23 81 Q27 71 29 61 Z', mirror: true },
  { m: null, e: [20.5, 85, 3, 4] },
  { m: 'lowerBack', d: 'M42 71 h7.5 v10 h-7.5 Z', mirror: true },
  { m: 'abductors', d: 'M37 80 Q34 86 35 94 L38 92 L41 80 Z', mirror: true },
  { m: 'glutes', d: 'M42 82 Q36 84 37 96 Q42 101 49 98 L49 82 Z', mirror: true },
  { m: 'hamstrings', d: 'M38 99 Q36 112 38 126 Q43 129 47 126 Q49 112 49 100 Q43 102 38 99 Z', mirror: true },
  { m: null, e: [42, 131, 4, 3.5] },
  { m: 'calves', d: 'M37 135 Q34 146 38 160 L45 160 Q48 146 45 135 Z', mirror: true },
  { m: null, d: 'M39 163 h5 v9 h-5 Z M38 172 h7 l1 6 h-10 Z', mirror: true },
];

const FILL = ['var(--surface-2)', `rgba(${ACCENT_RGB},.32)`, `rgba(${ACCENT_RGB},.62)`, ACCENT];

function Figure({ shapes, sets, label }: { shapes: Shape[]; sets: Partial<Record<Muscle, number>>; label: string }) {
  return (
    <svg viewBox="0 0 100 182" className="h-full" role="img" aria-label={label}>
      {shapes.map((s, i) => {
        const fill = s.m ? FILL[heatLevel(sets[s.m])] : 'var(--surface-2)';
        const stroke = 'var(--surface)';
        const el = (k: string, mirror = false) => {
          const t = mirror ? 'translate(100 0) scale(-1 1)' : undefined;
          return s.e ? <ellipse key={k} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} fill={fill} stroke={stroke} strokeWidth={0.8} transform={t} />
            : <path key={k} d={s.d} fill={fill} stroke={stroke} strokeWidth={0.8} strokeLinejoin="round" transform={t} />;
        };
        const mirror = s.mirror || (s.e && s.e[0] !== 50);
        return <g key={i}>{el('a')}{mirror && el('b', true)}</g>;
      })}
    </svg>
  );
}

export function BodyMap({ sets, height = 230 }: { sets: Partial<Record<Muscle, number>>; height?: number }) {
  return (
    <div>
      <div className="flex justify-center gap-2" style={{ height }}>
        <div className="flex flex-col items-center"><Figure shapes={FRONT} sets={sets} label="Front muscles" /><span className="text-muted text-[11px] font-semibold uppercase tracking-wider">Front</span></div>
        <div className="flex flex-col items-center"><Figure shapes={BACK} sets={sets} label="Back muscles" /><span className="text-muted text-[11px] font-semibold uppercase tracking-wider">Back</span></div>
      </div>
      <div className="flex items-center justify-center gap-3 mt-4 text-[12px] text-muted">
        {['None', '1–3', '4–9', '10+'].map((l, i) => (
          <span key={l} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-[4px]" style={{ background: FILL[i] }} />{l}</span>
        ))}
        <span>sets</span>
      </div>
    </div>
  );
}
