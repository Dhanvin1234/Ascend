import { db } from '../db/db';
import type { Settings } from '../db/types';
import { dayKey } from './calc/dates';
import { DAY_SHORT, plannedFor, todayIndex } from './weekPlan';

const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** Lines for the nudge. Picked by date so it changes day to day. */
export const NUDGES = [
  (w: string) => `${w} day. Get yo ahh in the gym.`,
  (w: string) => `${w} is waiting. The weights won't lift themselves.`,
  (w: string) => `It's ${w} day. Future you is watching. Go.`,
  (w: string) => `No excuses today. ${w}. Let's climb.`,
  (w: string) => `${w} day. Shoes on, keys, out the door.`,
];
export const nudgeFor = (workout: string, d = new Date()) => NUDGES[(d.getDate() + d.getMonth()) % NUDGES.length](workout);

const pad = (n: number) => String(n).padStart(2, '0');
const esc = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/** A calendar file with one weekly repeating event (with an alert) per training day of the split. */
export function buildIcs(s: Pick<Settings, 'weekPlan' | 'reminders'>, names: Map<string, string>, appUrl: string, now = new Date()): string {
  const [hh, mm] = (s.reminders?.time ?? '18:00').split(':').map(Number);
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Potty Off//Gym reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Potty Off gym'];
  (s.weekPlan ?? []).forEach((rid, day) => {
    if (!rid) return;
    const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((day - todayIndex(now) + 7) % 7), hh, mm);
    const name = names.get(rid) ?? 'Workout';
    const start = `${first.getFullYear()}${pad(first.getMonth() + 1)}${pad(first.getDate())}T${pad(hh)}${pad(mm)}00`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:potty-off-${BYDAY[day]}@gym`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      'DURATION:PT1H',
      `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[day]}`,
      `SUMMARY:${esc(`🏋️ ${name} day`)}`,
      `DESCRIPTION:${esc(`${nudgeFor(name, first)}\nOpen Potty Off: ${appUrl}`)}`,
      `URL:${appUrl}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${name} day. Get yo ahh in the gym.`)}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export function trainingDaysLabel(weekPlan: (string | null)[] | undefined): string {
  const days = (weekPlan ?? []).map((r, i) => (r ? DAY_SHORT[i] : null)).filter(Boolean);
  return days.length ? days.join(', ') : 'no days yet';
}

/** Opens the calendar file. iPhone shows "Add All" to put the repeating reminders in the Calendar app. */
export async function addRemindersToCalendar(): Promise<boolean> {
  const s = await db.settings.get('settings');
  if (!s || !(s.weekPlan ?? []).some(Boolean)) return false;
  const names = new Map((await db.routines.toArray()).map((r) => [r.id, r.name]));
  const ics = buildIcs(s, names, location.origin + location.pathname);
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'potty-off-gym-reminders.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export type NotifyState = 'unsupported' | 'needs-install' | 'default' | 'granted' | 'denied';
export function notifyState(): NotifyState {
  if (!('Notification' in window)) {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    return ios ? 'needs-install' : 'unsupported';
  }
  return Notification.permission as NotifyState;
}

export async function askNotifications(): Promise<NotifyState> {
  if (!('Notification' in window)) return notifyState();
  try { await Notification.requestPermission(); } catch { /* ignore */ }
  return notifyState();
}

export interface Nudge { workout: string; text: string; time: string }

/** Today's nudge when a workout is planned, not done yet, and the reminder time has passed. */
export async function pendingNudge(now = new Date()): Promise<Nudge | null> {
  const s = await db.settings.get('settings');
  if (!s?.reminders?.enabled) return null;
  const rid = plannedFor(s, dayKey(now));
  if (!rid) return null;
  const [hh, mm] = s.reminders.time.split(':').map(Number);
  if (now.getHours() * 60 + now.getMinutes() < hh * 60 + mm) return null;
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const done = await db.workouts.where('startedAt').aboveOrEqual(start.getTime()).count();
  if (done > 0) return null;
  const workout = (await db.routines.get(rid))?.name ?? 'Workout';
  return { workout, text: nudgeFor(workout, now), time: s.reminders.time };
}

/** Shows a phone notification for today's nudge, once per day, if notifications are allowed. */
export async function notifyIfDue(): Promise<void> {
  const n = await pendingNudge();
  if (!n || notifyState() !== 'granted') return;
  const key = `ascend.nudged.${dayKey(new Date())}`;
  if (localStorage.getItem(key)) return;
  localStorage.setItem(key, '1');
  const reg = await navigator.serviceWorker?.getRegistration();
  const opts: NotificationOptions = { body: n.text, icon: `${import.meta.env.BASE_URL}icons/icon-192.png`, tag: 'gym-nudge' };
  if (reg) await reg.showNotification(`🏋️ ${n.workout} day`, opts);
  else new Notification(`🏋️ ${n.workout} day`, opts);
}

export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
