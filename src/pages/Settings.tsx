import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { db } from '../db/db';
import { useSettings, updateSettings } from '../hooks/useSettings';
import { BackupError, downloadBackup, importBackup, parseBackup, summarize, type Backup } from '../lib/backup';
import { formatTime } from '../components/NumInput';
import { Sheet } from '../components/Sheet';
import { Button, Card, Chip, Page, SectionTitle, Segmented } from '../components/ui';
import { IconDownload, IconUpload } from '../components/Icons';

const REST = [30, 45, 60, 90, 120, 150, 180, 240, 300];

function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex items-center gap-3 min-h-14 px-4 py-2">
      <div className="flex-1"><div className="font-semibold">{label}</div>{hint && <div className="text-muted text-[13px]">{hint}</div>}</div>
      <input type="checkbox" role="switch" checked={value} onChange={(e) => onChange(e.target.checked)}
        className="appearance-none w-[51px] h-[31px] rounded-full bg-surface-2 relative transition-colors checked:bg-accent cursor-pointer
          before:content-[''] before:absolute before:top-[2px] before:left-[2px] before:w-[27px] before:h-[27px] before:rounded-full before:bg-white before:shadow before:transition-transform checked:before:translate-x-[20px]" />
    </label>
  );
}

export default function Settings() {
  const s = useSettings();
  const lastBackup = useLiveQuery(async () => (await db.meta.get('lastBackup'))?.value as number | undefined, []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const plates = s.unit === 'kg' ? s.platesKg : s.platesLb;
  const allPlates = s.unit === 'kg' ? [50, 25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5] : [55, 45, 35, 25, 15, 10, 5, 2.5, 1.25];

  async function onFile(f: File | undefined) {
    if (!f) return;
    try { setPending(parseBackup(await f.text())); }
    catch (e) { setMsg(e instanceof BackupError ? e.message : 'Could not read that file.'); }
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <Page back="Profile" title="Settings">
      <SectionTitle>Units</SectionTitle>
      <Segmented value={s.unit} onChange={(unit) => updateSettings({ unit })} options={[{ value: 'kg', label: 'Kilograms (kg)' }, { value: 'lb', label: 'Pounds (lb)' }]} />
      <div className="text-muted text-[13px] mt-2">Your history is stored in kg and converted, so switching never changes your data.</div>

      <SectionTitle>Workout</SectionTitle>
      <Card className="p-4">
        <div className="font-semibold mb-2">Default rest timer</div>
        <div className="flex flex-wrap gap-2">{REST.map((r) => <Chip key={r} active={s.defaultRestSec === r} onClick={() => updateSettings({ defaultRestSec: r })}>{formatTime(r)}</Chip>)}</div>
        <div className="font-semibold mt-5 mb-2">Weekly goal</div>
        <div className="flex flex-wrap gap-2">{[1, 2, 3, 4, 5, 6, 7].map((g) => <Chip key={g} active={s.weeklyGoal === g} onClick={() => updateSettings({ weeklyGoal: g })}>{g}×</Chip>)}</div>
        <div className="font-semibold mt-5 mb-2">Barbell</div>
        <div className="flex flex-wrap gap-2">{[20, 15, 10].map((b) => <Chip key={b} active={s.barWeightKg === b} onClick={() => updateSettings({ barWeightKg: b })}>{s.unit === 'kg' ? `${b} kg` : `${b === 20 ? 45 : b === 15 ? 35 : 25} lb`}</Chip>)}</div>
        <div className="font-semibold mt-5 mb-2">Plates you have ({s.unit})</div>
        <div className="flex flex-wrap gap-2">
          {allPlates.map((p) => (
            <Chip key={p} active={plates.includes(p)} onClick={() => {
              const next = plates.includes(p) ? plates.filter((x) => x !== p) : [...plates, p].sort((a, b) => b - a);
              if (next.length) void updateSettings(s.unit === 'kg' ? { platesKg: next } : { platesLb: next });
            }}>{p}</Chip>
          ))}
        </div>
      </Card>

      <SectionTitle>Feel</SectionTitle>
      <Segmented value={s.theme} onChange={(theme) => updateSettings({ theme })} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'system', label: 'System' }]} />
      <Card className="p-0 divide-y divide-line mt-3">
        <Toggle label="Sounds" hint="Rest timer chime, set ticks and records" value={s.sound} onChange={(v) => updateSettings({ sound: v })} />
        <Toggle label="Haptics" hint="Taps and timer buzz where your phone allows" value={s.haptics} onChange={(v) => updateSettings({ haptics: v })} />
      </Card>

      <SectionTitle>Backup</SectionTitle>
      <Card>
        <div className="text-[15px]">Your data lives only on this phone. Export a backup file regularly and keep it in Files or iCloud Drive.</div>
        <div className="text-muted text-[13px] mt-1">{lastBackup ? `Last export ${new Date(lastBackup).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'No export yet.'}</div>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <Button className="flex items-center justify-center gap-2" disabled={busy} onClick={async () => { setBusy(true); try { await downloadBackup(); } finally { setBusy(false); } }}><IconDownload size={18} />Export</Button>
          <Button variant="secondary" className="flex items-center justify-center gap-2" onClick={() => fileRef.current?.click()}><IconUpload size={18} />Import</Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={(e) => onFile(e.target.files?.[0])} />
      </Card>

      <div className="text-center text-muted text-[12px] mt-10">Potty Off · offline-first · no account, no tracking</div>

      <Sheet open={!!pending} onClose={() => setPending(null)} title="Import backup">
        {pending && (() => {
          const sum = summarize(pending);
          return (
            <div>
              <div className="text-[15px]">This file has <b>{sum.workouts}</b> workouts, <b>{sum.routines}</b> routines, <b>{sum.bodyWeights}</b> body-weight entries and <b>{sum.customExercises}</b> custom exercises{pending.exportedAt ? `, exported ${new Date(pending.exportedAt).toLocaleDateString()}` : ''}.</div>
              <div className="space-y-3 mt-5">
                <Button block disabled={busy} onClick={async () => { setBusy(true); await importBackup(pending, 'merge'); setBusy(false); setPending(null); setMsg('Backup merged into your data.'); }}>Merge with my data</Button>
                <Button block variant="danger" disabled={busy} onClick={async () => { setBusy(true); await importBackup(pending, 'replace'); setBusy(false); setPending(null); setMsg('Your data was replaced with the backup.'); }}>Replace all my data</Button>
              </div>
            </div>
          );
        })()}
      </Sheet>
      <Sheet open={!!msg} onClose={() => setMsg(null)} title="Backup">
        <div className="text-[15px]">{msg}</div>
        <Button block className="mt-4" onClick={() => setMsg(null)}>OK</Button>
      </Sheet>
    </Page>
  );
}
