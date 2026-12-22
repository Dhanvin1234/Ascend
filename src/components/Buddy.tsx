import type { ReactNode } from 'react';
import type { BuddyLook } from '../db/types';
import { useSettings } from '../hooks/useSettings';

export const SKIN = ['#FFDBC2', '#F3C19D', '#E0A47A', '#C68456', '#9A5E3A', '#6B3F25'];
export const HAIR_COLORS = ['#1E1A2E', '#5A3A22', '#A8642E', '#E8C15A', '#E85D9A', '#8FA6FF'];
export const OUTFITS = ['#FF7A3D', '#FF4D8D', '#9B87FF', '#35C6A8', '#3A8DFF', '#2B2840'];
export const HAIRS: BuddyLook['hair'][] = ['short', 'spiky', 'buzz', 'curly', 'long', 'bun', 'bald'];
export const EXTRAS: BuddyLook['extra'][] = ['none', 'headband', 'cap', 'glasses', 'beard'];
export const DEFAULT_BUDDY: BuddyLook = { skin: 2, hair: 'spiky', hairColor: 0, outfit: 0, extra: 'headband' };

export type Mood = 'happy' | 'hype' | 'flex' | 'chill' | 'wink' | 'mad' | 'proud';

/**
 * The app's cartoon buddy: an original chibi-style character built from parts
 * (skin, hair, hair colour, outfit, extra) with a few moods.
 */
export function Buddy({ mood = 'happy', size = 96, look, bob }: { mood?: Mood; size?: number; look?: BuddyLook; bob?: boolean }) {
  const s = useSettings();
  const L = look ?? s.buddy ?? DEFAULT_BUDDY;
  const skin = SKIN[L.skin] ?? SKIN[2];
  const hair = HAIR_COLORS[L.hairColor] ?? HAIR_COLORS[0];
  const shirt = OUTFITS[L.outfit] ?? OUTFITS[0];
  const shade = 'rgba(0,0,0,.14)';
  const flex = mood === 'flex' || mood === 'proud';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Your buddy, ${mood}`} className={bob ? 'anim-bob' : ''} style={{ overflow: 'visible' }}>
      {/* body */}
      <path d="M26 120 C26 92 40 82 60 82 C80 82 94 92 94 120 Z" fill={shirt} />
      <path d="M48 84 L60 96 L72 84" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {/* arms */}
      {flex ? (
        <g>
          <path d="M92 98 C104 94 108 82 104 70" fill="none" stroke={shirt} strokeWidth="13" strokeLinecap="round" />
          <circle cx="104" cy="66" r="8" fill={skin} />
          <path d="M97 84 C101 78 108 78 110 84" fill="none" stroke={shade} strokeWidth="3" strokeLinecap="round" />
          {mood === 'flex' && <g transform="translate(96 46) rotate(-20)"><rect x="-3" y="0" width="22" height="4" rx="2" fill="#5b5675" /><rect x="-7" y="-5" width="6" height="14" rx="2" fill="#2b2840" /><rect x="15" y="-5" width="6" height="14" rx="2" fill="#2b2840" /></g>}
        </g>
      ) : mood === 'hype' ? (
        <g>
          <path d="M30 98 C18 92 14 78 18 66" fill="none" stroke={shirt} strokeWidth="13" strokeLinecap="round" /><circle cx="18" cy="62" r="8" fill={skin} />
          <path d="M90 98 C102 92 106 78 102 66" fill="none" stroke={shirt} strokeWidth="13" strokeLinecap="round" /><circle cx="102" cy="62" r="8" fill={skin} />
        </g>
      ) : null}
      {/* neck + head */}
      <rect x="52" y="70" width="16" height="14" rx="6" fill={skin} />
      <ellipse cx="60" cy="48" rx="31" ry="30" fill={skin} />
      <ellipse cx="29.5" cy="52" rx="5" ry="7" fill={skin} /><ellipse cx="90.5" cy="52" rx="5" ry="7" fill={skin} />
      {/* hair */}
      <Hair kind={L.hair} color={hair} />
      {/* extra */}
      {L.extra === 'headband' && <g><path d="M30 36 C44 26 76 26 90 36 L90 43 C76 33 44 33 30 43 Z" fill={shirt} /><path d="M86 38 L98 34 L95 44 Z" fill={shirt} /></g>}
      {L.extra === 'cap' && <g><path d="M28 40 C28 18 92 18 92 40 Z" fill={shirt} /><path d="M60 40 L104 42 C104 46 90 47 60 44 Z" fill={shirt} /><path d="M28 40 C28 18 92 18 92 40" fill="none" stroke={shade} strokeWidth="2" /><circle cx="60" cy="20" r="3" fill={shade} /></g>}
      {L.extra === 'beard' && <path d="M34 54 C36 78 50 82 60 82 C70 82 84 78 86 54 C80 66 70 68 60 68 C50 68 40 66 34 54 Z" fill={hair} />}
      {/* face */}
      <Face mood={mood} />
      {L.extra === 'glasses' && <g fill="none" stroke="#1e1a2e" strokeWidth="2.6"><rect x="35" y="42" width="20" height="14" rx="6" fill="rgba(255,255,255,.18)" /><rect x="65" y="42" width="20" height="14" rx="6" fill="rgba(255,255,255,.18)" /><path d="M55 48 L65 48" /></g>}
      {/* cheeks */}
      <ellipse cx="38" cy="60" rx="5" ry="3" fill="#ff6b8b" opacity=".35" /><ellipse cx="82" cy="60" rx="5" ry="3" fill="#ff6b8b" opacity=".35" />
      {mood === 'hype' && <g fill="#FFB03D"><Star x={12} y={30} /><Star x={106} y={26} /><Star x={100} y={6} s={0.7} /></g>}
      {mood === 'mad' && <path d="M94 18 l6 -6 M100 22 l8 -2 M96 12 l2 -8" stroke="#FF4D8D" strokeWidth="3" strokeLinecap="round" />}
      {mood === 'chill' && <text x="88" y="22" fontSize="14" fontWeight="800" fill="#9B87FF">z</text>}
    </svg>
  );
}

function Star({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" />;
}

function Face({ mood }: { mood: Mood }) {
  const ink = '#1e1a2e';
  const eyes =
    mood === 'chill' ? <g stroke={ink} strokeWidth="3" strokeLinecap="round"><path d="M40 50 Q45 53 50 50" fill="none" /><path d="M70 50 Q75 53 80 50" fill="none" /></g>
    : mood === 'wink' ? <g><ellipse className="buddy-eye" cx="45" cy="49" rx="4" ry="5" fill={ink} /><path d="M70 50 Q75 45 80 50" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" /></g>
    : mood === 'hype' || mood === 'proud' ? <g stroke={ink} strokeWidth="3.2" strokeLinecap="round" fill="none"><path d="M40 51 Q45 44 50 51" /><path d="M70 51 Q75 44 80 51" /></g>
    : <g><ellipse className="buddy-eye" cx="45" cy="49" rx="4" ry="5" fill={ink} /><ellipse className="buddy-eye" cx="75" cy="49" rx="4" ry="5" fill={ink} /><circle cx="46.5" cy="47" r="1.4" fill="#fff" /><circle cx="76.5" cy="47" r="1.4" fill="#fff" /></g>;
  const brows = mood === 'mad' ? <g stroke={ink} strokeWidth="3" strokeLinecap="round"><path d="M38 40 L51 44" /><path d="M82 40 L69 44" /></g>
    : mood === 'flex' ? <g stroke={ink} strokeWidth="3" strokeLinecap="round"><path d="M39 40 L50 42" /><path d="M81 40 L70 42" /></g> : null;
  const mouth =
    mood === 'hype' ? <path d="M48 62 Q60 78 72 62 Z" fill="#7a1f3d" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
    : mood === 'mad' ? <path d="M50 67 Q60 61 70 67" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />
    : mood === 'chill' ? <path d="M54 64 Q60 66 66 64" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />
    : mood === 'flex' ? <g><path d="M48 62 Q60 72 72 62 Z" fill="#fff" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" /><path d="M50 64 L70 64" stroke={ink} strokeWidth="1.2" /></g>
    : <path d="M50 62 Q60 71 70 62" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />;
  return <g>{brows}{eyes}{mouth}</g>;
}

function Hair({ kind, color }: { kind: BuddyLook['hair']; color: string }) {
  switch (kind) {
    case 'short': return <path d="M29 46 C26 20 46 14 60 14 C78 14 96 22 91 46 C86 34 74 28 60 30 C46 28 34 34 29 46 Z" fill={color} />;
    case 'spiky': return <path d="M29 46 C28 30 32 24 38 20 L36 10 L46 16 L50 4 L58 14 L66 4 L70 15 L80 8 L80 20 C90 26 93 34 91 46 C86 34 74 30 60 31 C46 30 34 34 29 46 Z" fill={color} />;
    case 'buzz': return <path d="M30 42 C30 24 44 17 60 17 C76 17 90 24 90 42 C82 32 72 29 60 29 C48 29 38 32 30 42 Z" fill={color} opacity=".85" />;
    case 'curly': return <g fill={color}>{[[34, 32], [42, 22], [53, 17], [65, 17], [76, 22], [85, 31], [30, 44], [90, 44], [60, 24]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={10} />)}</g>;
    case 'long': return <path d="M27 50 C22 22 44 14 60 14 C80 14 98 22 93 50 L96 86 L84 84 L86 46 C78 34 70 30 60 30 C50 30 42 34 34 46 L36 84 L24 86 Z" fill={color} />;
    case 'bun': return <g fill={color}><circle cx="60" cy="10" r="11" /><path d="M29 46 C26 22 44 16 60 16 C78 16 96 22 91 46 C86 34 74 30 60 31 C46 30 34 34 29 46 Z" /></g>;
    case 'bald': return <ellipse cx="50" cy="28" rx="10" ry="4" fill="#fff" opacity=".35" />;
  }
}

/** Buddy with a speech bubble. */
export function BuddyTip({ mood = 'happy', children, size = 76, className = '', action }: { mood?: Mood; children: ReactNode; size?: number; className?: string; action?: ReactNode }) {
  return (
    <div className={`flex items-end gap-2 ${className}`}>
      <div className="shrink-0 -mb-1"><Buddy mood={mood} size={size} bob /></div>
      <div className="relative flex-1 rounded-[20px] rounded-bl-md bg-surface-2 border border-line px-4 py-3 text-[15px] leading-snug mb-2">
        {children}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
