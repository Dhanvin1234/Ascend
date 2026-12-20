import { useState } from 'react';
import type { Exercise } from '../db/types';
import { db } from '../db/db';
import { ExerciseList } from '../components/ExerciseList';
import { ExerciseForm } from '../components/ExerciseForm';
import { ExerciseDetail } from '../components/ExerciseDetail';
import { Sheet } from '../components/Sheet';
import { Button, Page } from '../components/ui';
import { IconPlus } from '../components/Icons';

export default function Library() {
  const [viewing, setViewing] = useState<Exercise | null>(null);
  const [editing, setEditing] = useState<Exercise | 'new' | null>(null);
  return (
    <Page
      title="Exercises"
      back="Profile"
      right={<button className="press h-11 w-11 flex items-center justify-center text-accent" aria-label="New exercise" onClick={() => setEditing('new')}><IconPlus /></button>}
    >
      <ExerciseList onSelect={setViewing} />
      <Sheet open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name}>
        {viewing && <ExerciseDetail ex={viewing} />}
        {viewing?.isCustom && (
          <div className="flex gap-3 mt-6">
            <Button variant="secondary" className="flex-1" onClick={() => { setEditing(viewing); setViewing(null); }}>Edit</Button>
            <Button variant="danger" className="flex-1" onClick={async () => { await db.exercises.delete(viewing.id); setViewing(null); }}>Delete</Button>
          </div>
        )}
      </Sheet>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'New exercise' : 'Edit exercise'} tall>
        {editing && <ExerciseForm initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </Page>
  );
}
