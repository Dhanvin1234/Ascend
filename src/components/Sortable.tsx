import { useRef, useState, type ReactNode } from 'react';
import { haptic } from '../lib/haptics';
import { IconGrip } from './Icons';

interface Props<T> {
  items: T[];
  keyOf: (t: T) => string;
  render: (t: T, handle: ReactNode, index: number) => ReactNode;
  onReorder: (next: T[]) => void;
  gap?: number;
}

/** Vertical drag-to-reorder list. Drag by the grip handle (touch or mouse). */
export function Sortable<T>({ items, keyOf, render, onReorder, gap = 12 }: Props<T>) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const [drag, setDrag] = useState<{ from: number; dy: number; startY: number; to: number } | null>(null);

  const heights = () => refs.current.map((r) => (r?.getBoundingClientRect().height ?? 0) + gap);

  function targetIndex(from: number, dy: number) {
    const h = heights();
    let to = from;
    let acc = 0;
    if (dy > 0) {
      for (let i = from + 1; i < items.length; i++) { acc += h[i]; if (dy > acc - h[i] / 2) to = i; else break; }
    } else {
      for (let i = from - 1; i >= 0; i--) { acc += h[i]; if (-dy > acc - h[i] / 2) to = i; else break; }
    }
    return to;
  }

  const shiftFor = (i: number) => {
    if (!drag || i === drag.from) return 0;
    const h = heights()[drag.from];
    if (drag.from < drag.to && i > drag.from && i <= drag.to) return -h;
    if (drag.from > drag.to && i < drag.from && i >= drag.to) return h;
    return 0;
  };

  return (
    <div className="flex flex-col" style={{ gap }}>
      {items.map((it, i) => {
        const handle = (
          <span
            className="touch-none cursor-grab text-muted h-11 w-9 flex items-center justify-center shrink-0"
            aria-label="Drag to reorder"
            onPointerDown={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              haptic(10);
              setDrag({ from: i, dy: 0, startY: e.clientY, to: i });
            }}
            onPointerMove={(e) => {
              if (!drag || drag.from !== i) return;
              const dy = e.clientY - drag.startY;
              const to = targetIndex(i, dy);
              if (to !== drag.to) haptic(5);
              setDrag({ ...drag, dy, to });
            }}
            onPointerUp={() => {
              if (drag && drag.from !== drag.to) {
                const next = [...items];
                const [m] = next.splice(drag.from, 1);
                next.splice(drag.to, 0, m);
                onReorder(next);
              }
              setDrag(null);
            }}
            onPointerCancel={() => setDrag(null)}
          >
            <IconGrip size={20} />
          </span>
        );
        const dragging = drag?.from === i;
        return (
          <div
            key={keyOf(it)}
            ref={(el) => { refs.current[i] = el; }}
            style={{
              transform: `translateY(${dragging ? drag!.dy : shiftFor(i)}px)`,
              transition: dragging ? 'none' : 'transform .18s ease',
              zIndex: dragging ? 10 : undefined,
              position: 'relative',
            }}
            className={dragging ? 'scale-[1.02] shadow-2xl' : ''}
          >
            {render(it, handle, i)}
          </div>
        );
      })}
    </div>
  );
}
