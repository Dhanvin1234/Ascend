import { TIERS, TIER_COLORS, type Tier } from '../lib/calc/ranks';

/** Original rank badge: a shield with stacked peaks; more peaks for higher tiers. */
export function TierBadge({ tier, size = 64, locked }: { tier: Tier; size?: number; locked?: boolean }) {
  const idx = TIERS.indexOf(tier);
  const c = locked ? '#4A505B' : TIER_COLORS[tier];
  const peaks = Math.min(3, Math.floor(idx / 2) + 1);
  const gid = `tb-${tier}-${locked ? 'l' : 'u'}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label={`${tier} badge`} role="img">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c} stopOpacity="0.35" />
          <stop offset="1" stopColor={c} stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <path d="M32 3 L57 12 V32 C57 46 46 56 32 61 C18 56 7 46 7 32 V12 Z" fill={`url(#${gid})`} stroke={c} strokeWidth="3" strokeLinejoin="round" />
      {idx >= 5 && <path d="M32 3 L57 12 V32 C57 46 46 56 32 61 C18 56 7 46 7 32 V12 Z" fill="none" stroke={c} strokeOpacity=".35" strokeWidth="1" transform="translate(32 32) scale(.82) translate(-32 -32)" />}
      {Array.from({ length: peaks }).map((_, i) => {
        const y = 42 - i * 8;
        return <path key={i} d={`M17 ${y} L32 ${y - 12} L47 ${y}`} fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity={1 - i * 0.22} />;
      })}
      {idx === 6 && <circle cx="32" cy="12.5" r="3" fill={c} />}
      {idx % 2 === 1 && idx < 6 && <circle cx="32" cy="50" r="2.2" fill={c} />}
    </svg>
  );
}
