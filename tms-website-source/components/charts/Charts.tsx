'use client';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';

/**
 * Hand-built SVG charts. Light-weight (no chart library), crisp at any DPR,
 * dark-surface palette validated for CVD separation, hover layer on every mark.
 */

export const SERIES = ['#338ced', '#00a888', '#9887ef']; // validated order on #0d1220
const GRID = 'rgba(255,255,255,0.07)';
const AXIS = 'rgba(255,255,255,0.45)';

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function Tip({ x, y, children, w }: { x: number; y: number; children: ReactNode; w: number }) {
  const left = Math.min(Math.max(8, x + 12), Math.max(8, w - 170));
  return (
    <div
      className="pointer-events-none absolute z-10 min-w-[120px] rounded-lg border border-white/10 bg-[#070b11]/95 px-2.5 py-1.5 text-[11px] text-white shadow-xl"
      style={{ left, top: Math.max(0, y - 46) }}
    >
      {children}
    </div>
  );
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

/* ── Area / line with optional target ────────────────────────────────── */
export function AreaChart({
  data,
  height = 180,
  color = SERIES[0],
  target,
  yFormat = (v) => v.toFixed(0),
  xFormat = (v) => String(v),
  label,
  yMin,
  yMax,
  area = true,
}: {
  data: { x: number; y: number }[];
  height?: number;
  color?: string;
  target?: number;
  yFormat?: (v: number) => string;
  xFormat?: (v: number) => string;
  label: string;
  yMin?: number;
  yMax?: number;
  area?: boolean;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId().replace(/:/g, '');
  const pad = { l: 40, r: 10, t: 10, b: 22 };
  const iw = Math.max(10, w - pad.l - pad.r);
  const ih = height - pad.t - pad.b;
  const lo = yMin ?? 0;
  const hi = yMax ?? niceMax(Math.max(...data.map((d) => d.y), target ?? 0) * 1.08);
  const sx = (i: number) => pad.l + (i / Math.max(1, data.length - 1)) * iw;
  const sy = (v: number) => pad.t + ih - ((v - lo) / (hi - lo)) * ih;
  const path = useMemo(() => {
    if (!data.length || !w) return '';
    // monotone-ish smoothing via cardinal spline
    const pts = data.map((d, i) => [sx(i), sy(d.y)]);
    let p = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const cx = (x0 + x1) / 2;
      p += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }
    return p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, w, hi, lo]);
  const ticks = [lo, lo + (hi - lo) / 2, hi];

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {w > 0 && (
        <svg
          width={w}
          height={height}
          role="img"
          aria-label={label}
          onPointerMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left - pad.l) / iw) * (data.length - 1));
            setHover(Math.max(0, Math.min(data.length - 1, i)));
          }}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.38" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={sy(t)} y2={sy(t)} stroke={GRID} />
              <text x={pad.l - 8} y={sy(t) + 3.5} textAnchor="end" fontSize="10" fill={AXIS} className="num">
                {yFormat(t)}
              </text>
            </g>
          ))}
          {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((i) => (
            <text key={i} x={sx(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} fontSize="10" fill={AXIS}>
              {data[i] && xFormat(data[i].x)}
            </text>
          ))}
          {area && <path d={`${path} L${sx(data.length - 1)},${sy(lo)} L${sx(0)},${sy(lo)} Z`} fill={`url(#${gid})`} />}
          <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
          {target != null && (
            <g>
              <line x1={pad.l} x2={w - pad.r} y1={sy(target)} y2={sy(target)} stroke="rgba(255,255,255,0.55)" strokeDasharray="4 4" />
              <text x={w - pad.r} y={sy(target) - 5} textAnchor="end" fontSize="10" fill="rgba(255,255,255,0.7)">
                Target {yFormat(target)}
              </text>
            </g>
          )}
          {hover != null && data[hover] && (
            <g>
              <line x1={sx(hover)} x2={sx(hover)} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,0.3)" />
              <circle cx={sx(hover)} cy={sy(data[hover].y)} r={4.5} fill={color} stroke="#0b1018" strokeWidth={2} />
            </g>
          )}
        </svg>
      )}
      {hover != null && data[hover] && (
        <Tip x={sx(hover)} y={sy(data[hover].y)} w={w}>
          <div className="text-white/55">{xFormat(data[hover].x)}</div>
          <div className="num font-medium">{yFormat(data[hover].y)}</div>
        </Tip>
      )}
    </div>
  );
}

/* ── Ring gauge (single value) ───────────────────────────────────────── */
export function Ring({ value, size = 76, stroke = 7, color = SERIES[0], label, children }: { value: number; size?: number; stroke?: number; color?: string; label: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * Math.max(0, Math.min(1, value))} ${c}`}
          style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/* ── Bullet bar: actual vs target ────────────────────────────────────── */
export function Bullet({ actual, target, max, color = SERIES[0], label, format = (v: number) => v.toFixed(0) }: { actual: number; target: number; max?: number; color?: string; label: string; format?: (v: number) => string }) {
  const m = max ?? Math.max(actual, target) * 1.15;
  const ahead = actual >= target;
  return (
    <div role="img" aria-label={`${label}: ${format(actual)} of ${format(target)} target`}>
      <div className="relative h-3 w-full rounded-full bg-white/[0.06]">
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(actual / m) * 100}%`, background: color, transition: 'width .8s cubic-bezier(.2,.8,.2,1)' }} />
        <div className="absolute -inset-y-1 w-[2px] rounded bg-white" style={{ left: `${(target / m) * 100}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-white/55">
        <span className="num">
          <span className="text-white">{format(actual)}</span> actual
        </span>
        <span className="num">
          {format(target)} target · <span className={ahead ? 'text-run' : 'text-warn'}>{ahead ? '▲' : '▼'} {Math.abs(((actual - target) / Math.max(1, target)) * 100).toFixed(1)}%</span>
        </span>
      </div>
    </div>
  );
}

/* ── Grouped vertical bars: shift actual vs target ───────────────────── */
export function ShiftBars({ rows, height = 150, format = (v: number) => v.toFixed(0), current }: { rows: { label: string; actual: number; target: number }[]; height?: number; format?: (v: number) => string; current?: string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...rows.map((r) => Math.max(r.actual, r.target))) * 1.1);
  const pad = { t: 18, b: 22 };
  const ih = height - pad.t - pad.b;
  const gw = w / rows.length;
  const bw = Math.min(46, gw * 0.42);
  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label="Shift production versus target">
          <line x1={0} x2={w} y1={pad.t + ih} y2={pad.t + ih} stroke={GRID} />
          {rows.map((r, i) => {
            const x = gw * i + gw / 2 - bw / 2;
            const h = (r.actual / max) * ih;
            const ty = pad.t + ih - (r.target / max) * ih;
            return (
              <g key={r.label} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
                <rect x={gw * i} y={0} width={gw} height={height} fill="transparent" />
                <path d={roundTop(x, pad.t + ih - h, bw, h, 4)} fill={SERIES[i % 3]} opacity={hover == null || hover === i ? 1 : 0.45} />
                <line x1={x - 6} x2={x + bw + 6} y1={ty} y2={ty} stroke="#fff" strokeWidth={2} />
                <text x={x + bw / 2} y={pad.t + ih - h - 6} textAnchor="middle" fontSize="11" fill="#fff" className="num">
                  {format(r.actual)}
                </text>
                <text x={x + bw / 2} y={height - 6} textAnchor="middle" fontSize="11" fill={AXIS}>
                  {r.label}
                  {current === r.label ? ' · now' : ''}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {hover != null && (
        <Tip x={gw * hover + gw / 2} y={30} w={w}>
          <div className="text-white/55">Shift {rows[hover].label}</div>
          <div className="num">
            {format(rows[hover].actual)} / {format(rows[hover].target)} target
          </div>
        </Tip>
      )}
    </div>
  );
}

function roundTop(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0) return '';
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

/* ── Horizontal bars (Pareto / ranking) ──────────────────────────────── */
export function HBars({ rows, color = SERIES[0], format = (v: number) => v.toFixed(0), label }: { rows: { label: string; value: number; note?: string }[]; color?: string; format?: (v: number) => string; label: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-2" aria-label={label}>
      {rows.map((r) => (
        <li key={r.label} className="group grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3 text-[12px]" title={r.note}>
          <span className="truncate text-white/70">{r.label}</span>
          <span className="relative h-2 rounded-full bg-white/[0.05]">
            <span className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 group-hover:brightness-125" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
          </span>
          <span className="num text-white">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/* ── Sequential heatmap (rows × columns) ─────────────────────────────── */
export const SEQ_RAMP = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
export function seq(v: number, lo = 0.6, hi = 0.95) {
  const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  // dark surface: high = light (most salient), low = deep
  return SEQ_RAMP[SEQ_RAMP.length - 1 - Math.round(t * (SEQ_RAMP.length - 1))];
}

export function Heatmap({ rows, cols, label }: { rows: { label: string; values: number[] }[]; cols: string[]; label: string }) {
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);
  return (
    <div className="relative" role="img" aria-label={label}>
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: `3.2rem repeat(${cols.length}, minmax(0,1fr))` }} onPointerLeave={() => setHover(null)}>
        {rows.map((r, ri) => (
          <div key={r.label} className="contents">
            <div className="num pr-2 text-right font-mono text-[10px] leading-[14px] text-white/50">{r.label}</div>
            {r.values.map((v, ci) => (
              <div
                key={ci}
                className="h-[14px] rounded-[3px] outline-offset-0 transition-[outline] hover:outline hover:outline-2 hover:outline-white"
                style={{ background: seq(v) }}
                onPointerEnter={() => setHover({ r: ri, c: ci })}
              />
            ))}
          </div>
        ))}
        <div />
        {cols.map((c, i) => (
          <div key={i} className="pt-1 text-center text-[9px] text-white/40">
            {i % 3 === 0 ? c : ''}
          </div>
        ))}
      </div>
      {hover && (
        <div className="pointer-events-none absolute right-0 top-0 rounded-lg border border-white/10 bg-[#070b11]/95 px-2.5 py-1.5 text-[11px]">
          <span className="font-mono">{rows[hover.r].label}</span> · {cols[hover.c]} · <span className="num">{(rows[hover.r].values[hover.c] * 100).toFixed(1)}%</span>
        </div>
      )}
    </div>
  );
}

export function SeqLegend({ lo = '60%', hi = '95%' }: { lo?: string; hi?: string }) {
  return (
    <div className="flex items-center gap-2 text-[10px] text-white/55">
      <span>{lo}</span>
      <span className="flex h-2 w-28 overflow-hidden rounded-full">
        {[...SEQ_RAMP].reverse().map((c) => (
          <span key={c} className="flex-1" style={{ background: c }} />
        ))}
      </span>
      <span>{hi}</span>
    </div>
  );
}

/* ── 24 h event timeline (stops) ─────────────────────────────────────── */
export function Timeline({ start, events, label, color = '#ef4b4c' }: { start: number; events: { t: number; durationMin: number; label: string }[]; label: string; color?: string }) {
  const span = 24 * 3_600_000;
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="relative" role="img" aria-label={label}>
      <div className="relative h-7 rounded-md bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.05)_0,rgba(255,255,255,0.05)_1px,transparent_1px,transparent_calc(100%/24))]">
        <div className="absolute inset-0 rounded-md bg-run/15" />
        {events.map((e, i) => (
          <button
            key={i}
            type="button"
            aria-label={e.label}
            className="absolute inset-y-0 min-w-[3px] rounded-[2px] focus:outline-none"
            style={{ left: `${((e.t - start) / span) * 100}%`, width: `${Math.max(0.35, ((e.durationMin * 60000) / span) * 100)}%`, background: color, opacity: hover == null || hover === i ? 1 : 0.5 }}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-white/40">
        <span>−24 h</span>
        <span>−12 h</span>
        <span>now</span>
      </div>
      {hover != null && (
        <div className="pointer-events-none absolute -top-9 rounded-lg border border-white/10 bg-[#070b11]/95 px-2 py-1 text-[11px]" style={{ left: `min(calc(${((events[hover].t - start) / span) * 100}% ), calc(100% - 170px))` }}>
          {events[hover].label}
        </div>
      )}
    </div>
  );
}

/* ── Sparkline (no axes) ─────────────────────────────────────────────── */
export function Sparkline({ values, color = SERIES[0], height = 28, label }: { values: number[]; color?: string; height?: number; label: string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${(i / (values.length - 1)) * w},${height - 2 - ((v - lo) / Math.max(1e-6, hi - lo)) * (height - 4)}`).join(' ');
  return (
    <div ref={ref} style={{ height }} role="img" aria-label={label}>
      {w > 0 && (
        <svg width={w} height={height}>
          <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}
