import type { BuddyLook } from '../db/types';
import { Buddy, DEFAULT_BUDDY, EXTRAS, HAIRS, HAIR_COLORS, OUTFITS, SKIN } from './Buddy';
import { haptic } from '../lib/haptics';

const EXTRA_LABEL: Record<BuddyLook['extra'], string> = { none: 'None', headband: 'Headband', cap: 'Cap', glasses: 'Glasses', beard: 'Beard' };

/** Build-your-buddy controls. Controlled: pass the look and get changes back. */
export function BuddyEditor({ look = DEFAULT_BUDDY, onChange }: { look?: BuddyLook; onChange: (l: BuddyLook) => void }) {
  const set = (p: Partial<BuddyLook>) => { haptic(5); onChange({ ...look, ...p }); };
  return (
    <div>
      <div className="flex justify-center"><div className="rounded-full bg-gradient-to-b from-violet/25 to-transparent p-3"><Buddy look={look} mood="happy" size={150} bob /></div></div>
      <Label>Skin</Label>
      <div className="flex gap-2.5">{SKIN.map((c, i) => <Swatch key={c} color={c} on={look.skin === i} label={`Skin tone ${i + 1}`} onClick={() => set({ skin: i })} />)}</div>
      <Label>Hair</Label>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
        {HAIRS.map((h) => (
          <button key={h} aria-label={`Hair ${h}`} aria-pressed={look.hair === h} onClick={() => set({ hair: h })}
            className={`shrink-0 rounded-2xl p-1 border-2 ${look.hair === h ? 'border-accent bg-accent/10' : 'border-transparent bg-surface-2'}`}>
            <Buddy look={{ ...look, hair: h, extra: look.extra === 'cap' ? 'none' : look.extra }} size={56} />
          </button>
        ))}
      </div>
      <Label>Hair colour</Label>
      <div className="flex gap-2.5">{HAIR_COLORS.map((c, i) => <Swatch key={c} color={c} on={look.hairColor === i} label={`Hair colour ${i + 1}`} onClick={() => set({ hairColor: i })} />)}</div>
      <Label>Outfit</Label>
      <div className="flex gap-2.5">{OUTFITS.map((c, i) => <Swatch key={c} color={c} on={look.outfit === i} label={`Outfit colour ${i + 1}`} onClick={() => set({ outfit: i })} />)}</div>
      <Label>Extra</Label>
      <div className="flex flex-wrap gap-2">
        {EXTRAS.map((e) => (
          <button key={e} aria-pressed={look.extra === e} onClick={() => set({ extra: e })}
            className={`h-10 px-4 rounded-full text-[14px] font-semibold border ${look.extra === e ? 'bg-accent text-accent-ink border-transparent' : 'bg-surface-2 border-line'}`}>{EXTRA_LABEL[e]}</button>
        ))}
      </div>
    </div>
  );
}

function Label({ children }: { children: string }) {
  return <div className="text-[12px] font-bold uppercase tracking-[.1em] text-muted mt-5 mb-2">{children}</div>;
}

function Swatch({ color, on, onClick, label }: { color: string; on: boolean; onClick: () => void; label: string }) {
  return (
    <button aria-label={label} aria-pressed={on} onClick={onClick}
      className={`h-10 w-10 rounded-full border-[3px] transition-transform ${on ? 'border-fg scale-110' : 'border-transparent'}`} style={{ background: color }} />
  );
}
