import { dayKey } from '../lib/calc/dates';
import { IconChevronLeft, IconChevronRight } from './Icons';

interface Props {
  month: Date; // any day in the month
  marked: Set<string>; // YYYY-MM-DD
  selected?: string;
  onSelect: (day: string) => void;
  onMonth: (d: Date) => void;
}

export function Calendar({ month, marked, selected, onSelect, onMonth }: Props) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = dayKey(Date.now());
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const count = [...marked].filter((k) => k.startsWith(dayKey(first).slice(0, 7))).length;
  return (
    <div className="rounded-[20px] bg-surface border border-line p-4">
      <div className="flex items-center justify-between">
        <button aria-label="Previous month" className="h-10 w-10 flex items-center justify-center text-accent" onClick={() => onMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><IconChevronLeft /></button>
        <div className="text-center">
          <div className="font-bold text-[17px]">{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</div>
          <div className="text-muted text-[12px]">{count} {count === 1 ? 'workout' : 'workouts'}</div>
        </div>
        <button aria-label="Next month" className="h-10 w-10 flex items-center justify-center text-accent" onClick={() => onMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><IconChevronRight /></button>
      </div>
      <div className="grid grid-cols-7 mt-3 text-center text-[11px] font-bold text-muted uppercase">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1 mt-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const k = dayKey(new Date(month.getFullYear(), month.getMonth(), d));
          const has = marked.has(k);
          const sel = selected === k;
          return (
            <button key={i} onClick={() => onSelect(k)} aria-label={`${k}${has ? ', workout' : ''}`}
              className={`mx-auto h-10 w-10 rounded-full flex flex-col items-center justify-center text-[15px] tnum font-semibold
                ${has ? 'bg-accent text-accent-ink' : k === today ? 'text-accent' : 'text-fg'} ${sel ? 'ring-2 ring-offset-2 ring-offset-surface ring-accent' : ''}`}>
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}
