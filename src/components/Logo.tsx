/** Ascend mark: two stacked chevrons forming a peak. Original artwork. */
export function LogoMark({ size = 32, color = '#C6F432' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 46 L32 20 L56 46" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 52 L32 39 L44 52" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />
      <circle cx="32" cy="9" r="4" fill={color} />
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
