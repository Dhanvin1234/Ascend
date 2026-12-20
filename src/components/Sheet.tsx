import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  /** Full height sheet (e.g. pickers). */
  tall?: boolean;
  right?: ReactNode;
}

/** iOS-style bottom sheet with a drag handle; drag down to dismiss. */
export function Sheet({ open, onClose, title, children, tall, right }: Props) {
  const [dy, setDy] = useState(0);
  const start = useRef<number | null>(null);
  useEffect(() => { if (open) setDy(0); }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/60 anim-fade" onClick={onClose} />
      <div
        className={`relative anim-sheet bg-surface rounded-t-[22px] border-t border-line flex flex-col ${tall ? 'h-[92dvh]' : 'max-h-[92dvh]'}`}
        style={{ transform: dy ? `translateY(${dy}px)` : undefined, transition: start.current === null ? 'transform .2s' : undefined }}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="pt-2 pb-1 touch-none"
          onPointerDown={(e) => { start.current = e.clientY; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (start.current !== null) setDy(Math.max(0, e.clientY - start.current)); }}
          onPointerUp={() => { const d = dy; start.current = null; if (d > 110) onClose(); else setDy(0); }}
        >
          <div className="mx-auto h-[5px] w-10 rounded-full bg-line" />
          {(title || right) && (
            <div className="flex items-center justify-between px-5 pt-3 pb-1 min-h-11">
              <div className="text-[19px] font-bold">{title}</div>
              {right}
            </div>
          )}
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 pb-safe">
          <div className="pb-6">{children}</div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
