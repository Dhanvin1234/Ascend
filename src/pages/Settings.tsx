import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { db } from '../db/db';
import { useSettings, updateSettings } from '../hooks/useSettings';
import { BackupError, downloadBackup, importBackup, parseBackup, summarize, type Backup } from '../lib/backup';
import { formatTime } from '../components/NumInput';
import { Sheet } from '../components/Sheet';
import { Button, Card, Chip, Page, SectionTitle, Segmented } from '../components/ui';
import { IconDownload, IconUpload } from '../components/Icons';
import { addRemindersToCalendar, askNotifications, notifyState, trainingDaysLabel, type NotifyState } from '../lib/reminders';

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

      <SectionTitle>Gym reminders</SectionTitle>
      <Reminders />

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

function Reminders() {
  const s = useSettings();
  const r = s.reminders ?? { enabled: false, time: '18:00' };
  const [notif, setNotif] = useState<NotifyState>(notifyState());
  const [cal, setCal] = useState<string | null>(null);
  return (
    <Card className="p-0 divide-y divide-line">
      <Toggle label="Remind me to train" hint={`On ${trainingDaysLabel(s.weekPlan)}`} value={r.enabled} onChange={(v) => updateSettings({ reminders: { ...r, enabled: v } })} />
      <label className="flex items-center gap-3 min-h-14 px-4">
        <div className="flex-1 font-semibold">Time</div>
        <input type="time" value={r.time} aria-label="Reminder time" onChange={(e) => updateSettings({ reminders: { ...r, time: e.target.value || '18:00' } })}
          className="bg-surface-2 rounded-xl h-10 px-3 font-bold tnum outline-none [color-scheme:dark]" />
      </label>
      <div className="px-4 py-3">
        <Button block className="flex items-center justify-center gap-2" disabled={!r.enabled} onClick={async () => setCal((await addRemindersToCalendar()) ? 'Sent to your Calendar. Tap "Add All" if your phone asks. If you change your split or time, add them again and delete the old ones.' : 'Plan at least one training day first.')}>
          Add reminders to Calendar
        </Button>
        <div className="text-muted text-[12.5px] mt-2">{cal ?? 'Calendar alerts go off even when the app is closed, which is the most reliable way to get pinged on iPhone.'}</div>
      </div>
      <div className="px-4 py-3">
        <Button block variant="secondary" disabled={notif === 'granted' || notif === 'denied' || notif === 'unsupported'} onClick={async () => setNotif(notif === 'needs-install' ? notif : await askNotifications())}>
          {notif === 'granted' ? 'Notifications are on' : notif === 'denied' ? 'Notifications are blocked' : 'Turn on notifications'}
        </Button>
        <div className="text-muted text-[12.5px] mt-2">{notif === 'needs-install' ? 'Add the app to your Home Screen first; iPhone only lets installed web apps send notifications.' : notif === 'denied' ? 'Turn them on in iPhone Settings → Notifications → Potty Off.' : 'You get a nudge when you open the app on a training day and haven\'t trained yet.'}</div>
      </div>
    </Card>
  );
}
