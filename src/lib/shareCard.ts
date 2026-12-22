import { db } from '../db/db';
import type { Workout } from '../db/types';
import { formatDurationWords } from './calc/dates';
import { formatWeight, type Unit } from './calc/units';
import { completedSetCount, workoutVolumeKg } from './calc/volume';

const W = 1080, H = 1350;
import { ACCENT, BG } from './theme';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 64, s / 64);
  ctx.strokeStyle = ACCENT; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(8, 46); ctx.lineTo(32, 20); ctx.lineTo(56, 46); ctx.stroke();
  ctx.globalAlpha = 0.55; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(20, 52); ctx.lineTo(32, 39); ctx.lineTo(44, 52); ctx.stroke();
  ctx.globalAlpha = 1; ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(32, 9, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}

function compactWeight(kg: number, unit: Unit): string {
  const v = unit === 'kg' ? kg : kg * 2.2046226218;
  return v >= 10000 ? `${(v / 1000).toFixed(1)}k ${unit}` : formatWeight(kg, unit);
}

export async function renderShareCard(w: Workout, unit: Unit): Promise<Blob> {
  const exMap = new Map((await db.exercises.bulkGet(w.exercises.map((e) => e.exerciseId))).filter(Boolean).map((e) => [e!.id, e!]));
  const prs = await db.personalRecords.where('workoutId').equals(w.id).toArray();
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const font = (weight: number, size: number) => `${weight} ${size}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif`;

  // Background with peaks
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.85, 0, 50, W * 0.85, 0, 900);
  g.addColorStop(0, 'rgba(255,122,61,0.22)'); g.addColorStop(1, 'rgba(255,122,61,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#12151A';
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H - 130); ctx.lineTo(260, H - 230); ctx.lineTo(420, H - 170); ctx.lineTo(640, H - 290); ctx.lineTo(860, H - 190); ctx.lineTo(W, H - 250); ctx.lineTo(W, H); ctx.fill();
  ctx.strokeStyle = 'rgba(255,122,61,0.35)'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, H - 130); ctx.lineTo(260, H - 230); ctx.lineTo(420, H - 170); ctx.lineTo(640, H - 290); ctx.lineTo(860, H - 190); ctx.lineTo(W, H - 250); ctx.stroke();

  // Header
  drawMark(ctx, 80, 72, 72);
  ctx.fillStyle = '#F2F4F7'; ctx.font = font(800, 52); ctx.fillText('Potty Off', 166, 126);
  ctx.fillStyle = '#8B93A1'; ctx.font = font(600, 32);
  const date = new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  ctx.textAlign = 'right'; ctx.fillText(date, W - 80, 120); ctx.textAlign = 'left';

  ctx.fillStyle = ACCENT; ctx.font = font(800, 30); ctx.fillText('WORKOUT COMPLETE', 80, 250);
  ctx.fillStyle = '#F2F4F7'; ctx.font = font(800, 92); ctx.fillText(fit(ctx, w.name, W - 160), 80, 345);

  // Stats
  const stats: [string, string][] = [
    ['Duration', formatDurationWords((w.endedAt ?? Date.now()) - w.startedAt)],
    ['Volume', compactWeight(workoutVolumeKg(w), unit)],
    ['Sets', String(completedSetCount(w))],
    ['Records', String(new Set(prs.map((p) => p.setId)).size)],
  ];
  const sw = (W - 160 - 3 * 24) / 4;
  stats.forEach(([label, value], i) => {
    const x = 80 + i * (sw + 24);
    roundRect(ctx, x, 400, sw, 170, 32); ctx.fillStyle = '#15181D'; ctx.fill();
    ctx.strokeStyle = '#262B33'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = i === 3 && prs.length ? ACCENT : '#F2F4F7'; ctx.font = font(800, 44);
    ctx.textAlign = 'center'; ctx.fillText(fit(ctx, value, sw - 24), x + sw / 2, 482);
    ctx.fillStyle = '#8B93A1'; ctx.font = font(700, 24); ctx.fillText(label.toUpperCase(), x + sw / 2, 530);
    ctx.textAlign = 'left';
  });

  // Exercises
  let y = 660;
  const prSet = new Set(prs.map((p) => p.setId));
  const list = w.exercises.slice(0, 6);
  for (const we of list) {
    const name = exMap.get(we.exerciseId)?.name ?? '';
    const work = we.sets.filter((s) => s.type !== 'warmup');
    const best = [...work].sort((a, b) => (b.weightKg ?? 0) * (b.reps ?? 1) - (a.weightKg ?? 0) * (a.reps ?? 1))[0];
    const hasPr = we.sets.some((s) => prSet.has(s.id));
    ctx.fillStyle = '#F2F4F7'; ctx.font = font(700, 38);
    ctx.fillText(fit(ctx, `${work.length} × ${name}`, 640), 80, y);
    ctx.fillStyle = hasPr ? ACCENT : '#8B93A1'; ctx.font = font(700, 34); ctx.textAlign = 'right';
    const label = best ? (best.weightKg ? `${formatWeight(best.weightKg, unit)} × ${best.reps}` : best.reps ? `${best.reps} reps` : '') : '';
    ctx.fillText((hasPr ? '★ ' : '') + label, W - 80, y); ctx.textAlign = 'left';
    y += 70;
  }
  if (w.exercises.length > list.length) { ctx.fillStyle = '#8B93A1'; ctx.font = font(600, 30); ctx.fillText(`+${w.exercises.length - list.length} more`, 80, y); }

  ctx.fillStyle = '#8B93A1'; ctx.font = font(600, 26); ctx.textAlign = 'center';
  ctx.fillText('Logged with Potty Off', W / 2, H - 50); ctx.textAlign = 'left';

  return new Promise((res) => canvas.toBlob((b) => res(b!), 'image/png'));
}

export async function shareBlob(blob: Blob, name: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], name, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: 'My workout' }); return 'shared'; }
    catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
