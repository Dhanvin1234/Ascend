import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconChevronLeft } from './Icons';
import { haptic } from '../lib/haptics';

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; block?: boolean };

export function Button({ variant = 'primary', block, className = '', onClick, ...p }: BtnProps) {
  const styles = {
    primary: 'bg-accent text-accent-ink font-bold',
    secondary: 'bg-surface-2 text-fg font-semibold',
    ghost: 'bg-transparent text-accent font-semibold',
    danger: 'bg-danger/15 text-danger font-semibold',
  }[variant];
  return (
    <button
      {...p}
      onClick={(e) => { haptic(8); onClick?.(e); }}
      className={`press min-h-12 rounded-2xl px-5 text-[16px] disabled:opacity-40 ${styles} ${block ? 'w-full' : ''} ${className}`}
    />
  );
}

/** Screen with a large iOS-style title; optional back button. */
export function Page({ title, back, right, children, subtitle }: { title?: ReactNode; back?: boolean | string; right?: ReactNode; children: ReactNode; subtitle?: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="anim-page min-h-full">
      <header className="pt-safe px-5 sticky top-0 z-20 bg-bg/90 backdrop-blur-xl">
        <div className="flex items-center justify-between min-h-11">
          {back ? (
            <button className="press -ml-2 flex items-center text-accent text-[17px] min-h-11 pr-3" onClick={() => nav(-1)}>
              <IconChevronLeft size={26} />
              <span>{typeof back === 'string' ? back : 'Back'}</span>
            </button>
          ) : <span />}
          <div className="flex items-center gap-1">{right}</div>
        </div>
        {title && <h1 className="text-[32px] leading-tight font-extrabold tracking-tight pb-2">{title}</h1>}
        {subtitle && <div className="text-muted -mt-1 pb-3 text-[15px]">{subtitle}</div>}
      </header>
      <div className="px-5 pb-36">{children}</div>
    </div>
  );
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={`rounded-[20px] bg-surface border border-line p-4 ${onClick ? 'press cursor-pointer' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between mt-7 mb-3">
      <h2 className="text-[13px] uppercase tracking-[.08em] font-bold text-muted">{children}</h2>
      {right}
    </div>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button
      onClick={() => { haptic(5); onClick?.(); }}
      className={`press shrink-0 h-9 px-4 rounded-full text-[14px] font-semibold border ${active ? 'bg-accent text-accent-ink border-accent' : 'bg-surface border-line text-fg'}`}
    >
      {children}
    </button>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center py-14 px-6">
      {icon && <div className="text-muted mb-4">{icon}</div>}
      <div className="text-[18px] font-bold">{title}</div>
      {text && <div className="text-muted mt-1 text-[15px]">{text}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Row({ children, onClick, right }: { children: ReactNode; onClick?: () => void; right?: ReactNode }) {
  return (
    <div onClick={onClick} className={`flex items-center gap-3 min-h-14 px-4 py-2 ${onClick ? 'press cursor-pointer' : ''}`}>
      <div className="flex-1 min-w-0">{children}</div>
      {right}
    </div>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => { haptic(5); onChange(o.value); }}
          className={`flex-1 h-9 rounded-lg text-[14px] font-semibold transition-colors ${o.value === value ? 'bg-accent text-accent-ink' : 'text-muted'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
