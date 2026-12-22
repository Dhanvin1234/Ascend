import { BG } from '../lib/theme';
import { TIERS, TIER_COLORS, type Tier } from '../lib/calc/ranks';

/**
 * Original Ascend rank crest: a faceted hexagon with a mountain glyph that grows with the tier,
 * division pips underneath (III = 1 pip … I = 3 pips), and a glow plus shimmer at the top tiers.
 */
export function TierBadge({ tier, size = 64, locked, division, glow }: { tier: Tier; size?: number; locked?: boolean; division?: 'I' | 'II' | 'III'; glow?: boolean }) {
  const idx = TIERS.indexOf(tier);
  const c = locked ? '#4A505B' : TIER_COLORS[tier];
  const id = `rb-${tier}-${locked ? 'l' : 'u'}-${size}`;
  const pips = division === 'I' ? 3 : division === 'II' ? 2 : division === 'III' ? 1 : 0;
  const hex = 'M32 4 L56 17 V43 L32 56 L8 43 V17 Z';
  const top = idx >= 5 && !locked;
  return (
    <svg width={size} height={size} viewBox="0 0 64 68" aria-label={`${tier}${division ? ` ${division}` : ''} badge`} role="img" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c} stopOpacity=".55" />
          <stop offset=".55" stopColor={c} stopOpacity=".16" />
          <stop offset="1" stopColor={BG} stopOpacity=".9" />
        </linearGradient>
        <linearGradient id={`${id}-m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor={c} />
        </linearGradient>
        <radialGradient id={`${id}-g`}><stop offset="0" stopColor={c} stopOpacity=".55" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}-c`}><path d={hex} /></clipPath>
        <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      {(glow || top) && !locked && <circle cx="32" cy="30" r="34" fill={`url(#${id}-g)`} className={top ? 'rank-breathe' : ''} />}
      <path d={hex} fill={`url(#${id}-f)`} stroke={c} strokeWidth="2.5" strokeLinejoin="round" />
      {!locked && <path d="M32 4 L56 17 V27 C44 20 22 22 8 30 V17 Z" fill="url(#sheen)" opacity=".5" />}
      {/* facets */}
      <path d="M32 4 V30 M8 17 L32 30 L56 17" stroke={c} strokeOpacity=".25" strokeWidth="1" fill="none" />
      {idx >= 3 && !locked && <path d="M32 9 L51 19.5 V40.5 L32 51 L13 40.5 V19.5 Z" fill="none" stroke={c} strokeOpacity=".45" strokeWidth="1" />}
      {/* mountain glyph: bigger and more peaks as you climb */}
      <g clipPath={`url(#${id}-c)`}>
        {idx >= 2 && <path d="M10 46 L22 32 L28 38 L36 27 L54 46 Z" fill={c} fillOpacity=".22" />}
        <path d={idx >= 4 ? 'M14 46 L26 30 L32 36 L40 22 L52 46 Z' : idx >= 1 ? 'M16 46 L28 31 L34 37 L40 30 L50 46 Z' : 'M18 46 L32 32 L46 46 Z'} fill={`url(#${id}-m)`} opacity={locked ? 0.35 : 1} />
        {idx >= 4 && !locked && <path d="M40 22 L36.5 28 L40 26.5 L43.5 28 Z" fill="#fff" />}
        {top && <rect x="-30" y="0" width="16" height="70" fill="#fff" opacity=".18" transform="skewX(-20)" className="rank-shimmer" />}
      </g>
      {idx === 6 && !locked && <path d="M32 0 L34 5 L39 5.5 L35 8.5 L36.5 13 L32 10.5 L27.5 13 L29 8.5 L25 5.5 L30 5 Z" fill={c} stroke="#0b0d10" strokeWidth=".8" />}
      {pips > 0 && (
        <g>
          {Array.from({ length: 3 }).map((_, i) => (
            <path key={i} d={`M${23 + i * 9} 62 l3 -3 l3 3`} fill="none" stroke={i < pips && !locked ? c : '#3a3f48'} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </g>
      )}
    </svg>
  );
}
