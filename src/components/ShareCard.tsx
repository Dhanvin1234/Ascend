import { useState } from 'react';
import { db } from '../db/db';
import { useSettings } from '../hooks/useSettings';
import { renderShareCard, shareBlob } from '../lib/shareCard';
import { Button } from './ui';
import { Sheet } from './Sheet';
import { IconShare } from './Icons';

export function ShareButton({ workoutId }: { workoutId: string }) {
  const { unit } = useSettings();
  const [img, setImg] = useState<{ url: string; blob: Blob } | null>(null);
  async function open() {
    const w = await db.workouts.get(workoutId);
    if (!w) return;
    const blob = await renderShareCard(w, unit);
    setImg({ url: URL.createObjectURL(blob), blob });
  }
  return (
    <>
      <Button block className="flex items-center justify-center gap-2" onClick={open}><IconShare size={18} />Share summary card</Button>
      <Sheet open={!!img} onClose={() => { if (img) URL.revokeObjectURL(img.url); setImg(null); }} title="Share">
        {img && (
          <div>
            <img src={img.url} alt="Workout summary card" className="w-full rounded-2xl border border-line" />
            <Button block className="mt-4 flex items-center justify-center gap-2" onClick={() => shareBlob(img.blob, 'ascend-workout.png')}><IconShare size={18} />Share or save image</Button>
          </div>
        )}
      </Sheet>
    </>
  );
}
