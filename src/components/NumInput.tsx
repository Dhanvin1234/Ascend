import { useEffect, useRef, useState } from 'react';

interface Props {
  value: number | undefined;
  onCommit: (v: number | undefined) => void;
  placeholder?: string;
  decimal?: boolean;
  className?: string;
  ariaLabel: string;
  /** Parse/format as m:ss */
  time?: boolean;
}

export function formatTime(sec: number | undefined): string {
  if (sec === undefined) return '';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function parse(str: string, time?: boolean, decimal?: boolean): number | undefined {
  const s = str.trim().replace(',', '.');
  if (!s) return undefined;
  if (time) {
    if (s.includes(':')) {
      const [m, sec] = s.split(':');
      const v = (parseInt(m, 10) || 0) * 60 + (parseInt(sec, 10) || 0);
      return v > 0 ? v : undefined;
    }
    const v = parseInt(s, 10);
    return v > 0 ? v : undefined;
  }
  const v = decimal ? parseFloat(s) : parseInt(s, 10);
  return Number.isFinite(v) && v >= 0 ? v : undefined;
}

export function NumInput({ value, onCommit, placeholder, decimal, className = '', ariaLabel, time }: Props) {
  const fmt = (v: number | undefined) => (v === undefined ? '' : time ? formatTime(v) : String(v));
  const [text, setText] = useState(fmt(value));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setText(fmt(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      aria-label={ariaLabel}
      inputMode={time ? 'numeric' : decimal ? 'decimal' : 'numeric'}
      enterKeyHint="next"
      value={text}
      placeholder={placeholder}
      onFocus={(e) => { focused.current = true; e.target.select(); }}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => { focused.current = false; const v = parse(text, time, decimal); onCommit(v); setText(fmt(v)); }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
      className={`h-10 w-full rounded-[10px] bg-surface-2 text-center font-semibold tnum outline-none placeholder:text-muted/60 focus:ring-2 focus:ring-accent ${className}`}
    />
  );
}
