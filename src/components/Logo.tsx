import { ACCENT } from '../lib/theme';
/** Ascend mark: two stacked chevrons forming a peak. Original artwork. */
export function LogoMark({ size = 32, color }: { size?: number; color?: string }) {
  const id = `lg-${size}`;
  const c = color ?? `url(#${id})`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFB03D" /><stop offset=".55" stopColor={ACCENT} /><stop offset="1" stopColor="#FF4D8D" /></linearGradient></defs>
      <path d="M8 46 L32 20 L56 46" fill="none" stroke={c} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 52 L32 39 L44 52" fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />
      <circle cx="32" cy="9" r="4" fill={c} />
    </svg>
  );
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-2">
      <LogoMark size={26} />
      <span className="text-[22px] font-extrabold tracking-tight">Potty Off</span>
    </div>
  );
}
