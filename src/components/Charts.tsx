import { ACCENT } from '../lib/theme';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface Point { x: number; y: number; label?: string }

const axis = { stroke: 'var(--muted)', fontSize: 11, tickLine: false, axisLine: false } as const;

function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function TipBox({ active, payload, unit }: { active?: boolean; payload?: { payload: Point }[]; unit: string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl bg-surface-2 border border-line px-3 py-2 text-[13px] shadow-xl">
      <div className="text-muted">{p.label ?? fmtDate(p.x)}</div>
      <div className="font-bold tnum">{Math.round(p.y * 10) / 10} {unit}</div>
    </div>
  );
}

/** Single-series line over time (time-scaled x). */
export function LineTime({ data, unit, height = 200 }: { data: Point[]; unit: string; height?: number }) {
  if (data.length === 0) return <div className="h-[200px] flex items-center justify-center text-muted text-[14px]">No data yet</div>;
  const ys = data.map((d) => d.y);
  const min = Math.min(...ys), max = Math.max(...ys);
  const pad = Math.max(1, (max - min) * 0.15);
  return (
    <div style={{ height }} role="img" aria-label={`Chart of ${data.length} points, latest ${Math.round(data[data.length - 1].y)} ${unit}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="g-accent" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ACCENT} stopOpacity={0.28} />
              <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="0" />
          <XAxis dataKey="x" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={fmtDate} {...axis} minTickGap={28} />
          <YAxis domain={[Math.floor(min - pad), Math.ceil(max + pad)]} {...axis} width={44} allowDecimals={false} />
          <Tooltip content={<TipBox unit={unit} />} cursor={{ stroke: 'var(--muted)', strokeDasharray: '3 3' }} />
          <Area type="monotone" dataKey="y" stroke={ACCENT} strokeWidth={2} fill="url(#g-accent)"
            dot={data.length <= 20 ? { r: 4, fill: ACCENT, stroke: 'var(--surface)', strokeWidth: 2 } : false}
            activeDot={{ r: 6, fill: ACCENT, stroke: 'var(--surface)', strokeWidth: 2 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Single-series bars with categorical labels on x. */
export function Bars({ data, unit, height = 200 }: { data: Point[]; unit: string; height?: number }) {
  if (data.length === 0) return <div className="h-[200px] flex items-center justify-center text-muted text-[14px]">No data yet</div>;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={8} />
          <YAxis {...axis} width={44} allowDecimals={false} />
          <Tooltip content={<TipBox unit={unit} />} cursor={{ fill: 'var(--surface-2)' }} />
          <Bar dataKey="y" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
