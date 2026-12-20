import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import type { Folder, Routine } from '../db/types';
import { useActiveWorkout } from '../hooks/useActiveWorkout';
import { startWorkout } from '../lib/workout';
import { createFolder, deleteFolder, deleteRoutine, duplicateRoutine, moveRoutine, renameFolder, reorderFolders, reorderRoutines } from '../lib/routines';
import { unlockAudio } from '../lib/sound';
import { Button, Chip, Page, SectionTitle } from '../components/ui';
import { Sheet } from '../components/Sheet';
import { Sortable } from '../components/Sortable';
import { IconCopy, IconEdit, IconFolder, IconMore, IconPlay, IconPlus, IconTrash } from '../components/Icons';
import ActiveWorkout from './ActiveWorkout';
import { WeekPlan } from '../components/WeekPlan';

export default function WorkoutTab() {
  const active = useActiveWorkout();
  if (active === undefined) return null;
  if (active) return <ActiveWorkout workout={active} />;
  return <StartWorkout />;
}

function StartWorkout() {
  const nav = useNavigate();
  const folders = useLiveQuery(() => db.folders.orderBy('order').toArray(), []) ?? [];
  const routines = useLiveQuery(() => db.routines.orderBy('order').toArray(), []) ?? [];
  const exNames = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e.name])), []);
  const [preview, setPreview] = useState<Routine | null>(null);
  const [menu, setMenu] = useState<Routine | null>(null);
  const [folderMenu, setFolderMenu] = useState<Folder | null>(null);
  const [folderName, setFolderName] = useState<{ id?: string; name: string } | null>(null);
  const [confirmDel, setConfirmDel] = useState<Routine | null>(null);

  const loose = routines.filter((r) => !r.folderId || !folders.some((f) => f.id === r.folderId));
  const groups: { folder?: Folder; rs: Routine[] }[] = [
    ...(loose.length ? [{ rs: loose }] : []),
    ...folders.map((f) => ({ folder: f, rs: routines.filter((r) => r.folderId === f.id) })),
  ];

  const begin = (r?: Routine) => { unlockAudio(); void startWorkout(r); };

  return (
    <Page
      title="Workout"
      right={
        <>
          <button className="press h-11 w-11 flex items-center justify-center text-accent" aria-label="New folder" onClick={() => setFolderName({ name: '' })}><IconFolder /></button>
          <button className="press h-11 w-11 flex items-center justify-center text-accent" aria-label="New routine" onClick={() => nav('/routine/new')}><IconPlus /></button>
        </>
      }
    >
      <Button block className="h-14 flex items-center justify-center gap-2" onClick={() => begin()}><IconPlay size={18} />Start empty workout</Button>
      <WeekPlan />
      <div className="text-[13px] uppercase tracking-[.08em] font-bold text-muted mt-8 -mb-4">All workouts</div>
      {groups.map((g) => (
        <div key={g.folder?.id ?? 'loose'}>
          <SectionTitle right={g.folder && (
            <button aria-label="Folder options" className="h-8 w-10 -mr-2 flex items-center justify-center text-muted" onClick={() => setFolderMenu(g.folder!)}><IconMore size={20} /></button>
          )}>
            <span className="inline-flex items-center gap-2"><IconFolder size={15} />{g.folder?.name ?? 'My routines'}</span>
          </SectionTitle>
          {g.rs.length === 0 ? (
            <button onClick={() => nav(`/routine/new?folder=${g.folder?.id ?? ''}`)} className="press w-full rounded-[20px] border border-dashed border-line h-16 text-muted text-[15px]">+ Add a routine</button>
          ) : (
            <Sortable
              items={g.rs}
              keyOf={(r) => r.id}
              onReorder={(next) => reorderRoutines(next.map((r) => r.id))}
              render={(r, handle) => (
                <div className="flex items-center rounded-[20px] bg-surface border border-line pl-1 pr-1">
                  {handle}
                  <button className="flex-1 min-w-0 text-left py-3.5" onClick={() => setPreview(r)}>
                    <div className="font-bold text-[17px] truncate">{r.name}</div>
                    <div className="text-muted text-[14px] mt-0.5 line-clamp-2">{r.exercises.map((e) => exNames?.get(e.exerciseId) ?? e.exerciseId).join(', ') || 'No exercises yet'}</div>
                  </button>
                  <button aria-label="Routine options" className="h-11 w-11 flex items-center justify-center text-muted" onClick={() => setMenu(r)}><IconMore /></button>
                </div>
              )}
            />
          )}
        </div>
      ))}

      <Sheet open={!!preview} onClose={() => setPreview(null)} title={preview?.name}>
        {preview && (
          <div>
            {preview.notes && <div className="text-muted text-[15px] mb-3">{preview.notes}</div>}
            <div className="space-y-2">
              {preview.exercises.map((e, i) => {
                const work = e.sets.filter((s) => s.type !== 'warmup');
                return (
                  <div key={i} className="flex justify-between gap-3 py-1">
                    <span className="font-semibold">{exNames?.get(e.exerciseId)}</span>
                    <span className="text-muted tnum shrink-0">{work.length} × {work[0]?.targetReps || '–'}</span>
                  </div>
                );
              })}
            </div>
            <Button block className="mt-6 h-14 flex items-center justify-center gap-2" onClick={() => { begin(preview); setPreview(null); }}>
              <IconPlay size={18} />Start workout
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name}>
        {menu && (
          <div className="space-y-2">
            <MenuBtn icon={<IconEdit />} label="Edit routine" onClick={() => { nav(`/routine/${menu.id}`); setMenu(null); }} />
            <MenuBtn icon={<IconCopy />} label="Duplicate" onClick={async () => { await duplicateRoutine(menu); setMenu(null); }} />
            <div className="text-[13px] font-bold uppercase tracking-[.08em] text-muted pt-3 pb-1">Move to folder</div>
            <div className="flex flex-wrap gap-2">
              <Chip active={!menu.folderId} onClick={async () => { await moveRoutine(menu.id, undefined); setMenu(null); }}>None</Chip>
              {folders.map((f) => <Chip key={f.id} active={menu.folderId === f.id} onClick={async () => { await moveRoutine(menu.id, f.id); setMenu(null); }}>{f.name}</Chip>)}
            </div>
            <Button block variant="danger" className="mt-4 flex items-center justify-center gap-2" onClick={() => { setConfirmDel(menu); setMenu(null); }}><IconTrash size={18} />Delete routine</Button>
          </div>
        )}
      </Sheet>

      <Sheet open={!!confirmDel} onClose={() => setConfirmDel(null)} title={`Delete "${confirmDel?.name}"?`}>
        <div className="text-muted">Past workouts started from it stay in your history.</div>
        <div className="flex gap-3 mt-5">
          <Button variant="secondary" className="flex-1" onClick={() => setConfirmDel(null)}>Cancel</Button>
          <Button variant="danger" className="flex-1" onClick={async () => { await deleteRoutine(confirmDel!.id); setConfirmDel(null); }}>Delete</Button>
        </div>
      </Sheet>

      <Sheet open={!!folderMenu} onClose={() => setFolderMenu(null)} title={folderMenu?.name}>
        {folderMenu && (
          <div className="space-y-2">
            <MenuBtn icon={<IconEdit />} label="Rename folder" onClick={() => { setFolderName({ id: folderMenu.id, name: folderMenu.name }); setFolderMenu(null); }} />
            <MenuBtn icon={<IconPlus />} label="Add routine to folder" onClick={() => { nav(`/routine/new?folder=${folderMenu.id}`); setFolderMenu(null); }} />
            <MenuBtn label="Move folder up" onClick={async () => { const ids = folders.map((f) => f.id); const i = ids.indexOf(folderMenu.id); if (i > 0) { [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; await reorderFolders(ids); } setFolderMenu(null); }} />
            <MenuBtn label="Move folder down" onClick={async () => { const ids = folders.map((f) => f.id); const i = ids.indexOf(folderMenu.id); if (i < ids.length - 1) { [ids[i + 1], ids[i]] = [ids[i], ids[i + 1]]; await reorderFolders(ids); } setFolderMenu(null); }} />
            <Button block variant="danger" className="mt-3" onClick={async () => { await deleteFolder(folderMenu.id); setFolderMenu(null); }}>Delete folder (keeps routines)</Button>
          </div>
        )}
      </Sheet>

      <Sheet open={!!folderName} onClose={() => setFolderName(null)} title={folderName?.id ? 'Rename folder' : 'New folder'}>
        {folderName && (
          <div>
            <input autoFocus value={folderName.name} onChange={(e) => setFolderName({ ...folderName, name: e.target.value })} placeholder="Folder name" aria-label="Folder name"
              className="w-full h-12 rounded-xl bg-surface-2 px-4 outline-none" />
            <Button block className="mt-4" disabled={!folderName.name.trim()} onClick={async () => {
              if (folderName.id) await renameFolder(folderName.id, folderName.name.trim()); else await createFolder(folderName.name.trim());
              setFolderName(null);
            }}>Save</Button>
          </div>
        )}
      </Sheet>
    </Page>
  );
}

function MenuBtn({ icon, label, onClick }: { icon?: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="press w-full flex items-center gap-3 min-h-12 px-4 rounded-xl bg-surface-2 font-semibold text-left">
      {icon && <span className="text-accent">{icon}</span>}{label}
    </button>
  );
}
