'use client';
import { useMemo, useState } from 'react';
import { useFactory } from '@/lib/store';
import { BAND_ORDER, TILE, bandOf, toTile, type TileBand } from '@/lib/tile';
import { LoomTile } from './LoomTile';
import { useNow } from './Primitives';

export type SortKey = 'machine' | 'efficiency' | 'stop';

/**
 * A live replica of the TMS app's Dashboard tab, driven by the same feed as
 * the 3D hall. Tapping a tile flies the camera to that loom and opens its card.
 */
export function PhoneDashboard({ sort = 'machine', filter, onFilter, scale = 1 }: { sort?: SortKey; filter?: TileBand | null; onFilter?: (b: TileBand | null) => void; scale?: number }) {
  const looms = useFactory((s) => s.looms);
  const snap = useFactory((s) => s.snapshot);
  const select = useFactory((s) => s.select);
  const [localFilter, setLocalFilter] = useState<TileBand | null>(null);
  const f = filter !== undefined ? filter : localFilter;
  const setF = onFilter ?? setLocalFilter;
  const now = useNow(1000);

  const tiles = useMemo(() => {
    if (!snap) return [];
    const list = looms.map((l) => toTile(l, snap.looms[l.id], now));
    if (sort === 'efficiency') list.sort((a, b) => (snap.looms[b.id].status === 'running' || snap.looms[b.id].status === 'warning' ? snap.looms[b.id].efficiency : -1) - (snap.looms[a.id].status === 'running' || snap.looms[a.id].status === 'warning' ? snap.looms[a.id].efficiency : -1));
    if (sort === 'stop') list.sort((a, b) => snap.looms[b.id].downtimeMinShift - snap.looms[a.id].downtimeMinShift);
    return list;
  }, [looms, snap, now, sort]);

  if (!snap) return <div className="mx-auto aspect-[9/19.5] animate-pulse rounded-[48px] bg-white/5" style={{ width: `min(${300 * scale}px, 76vw)` }} />;
  const counts = BAND_ORDER.map((b) => ({ b, n: looms.filter((l) => bandOf(snap.looms[l.id]) === b).length }));
  const running = looms.filter((l) => ['running', 'warning'].includes(snap.looms[l.id].status)).length;
  const live = looms.filter((l) => snap.looms[l.id].status !== 'offline');
  const eff = live.reduce((a, l) => a + snap.looms[l.id].efficiency, 0) / Math.max(1, live.length);
  const prod = looms.reduce((a, l) => a + snap.looms[l.id].metersShift, 0);
  const rpmL = looms.filter((l) => snap.looms[l.id].rpm > 0);
  const rpm = rpmL.reduce((a, l) => a + snap.looms[l.id].rpm, 0) / Math.max(1, rpmL.length);
  const clock = new Date(now);
  const shown = tiles.filter((t) => !f || t.band === f);

  return (
    <div className="relative mx-auto" style={{ width: `min(${300 * scale}px, 76vw)` }}>
      {/* titanium frame, real phone proportions (≈ 9 : 19.5) */}
      <div className="aspect-[9/19.5] rounded-[48px] bg-[linear-gradient(140deg,#8a93a3_0%,#2b3039_22%,#14171d_50%,#4d5563_78%,#1c2027_100%)] p-[4px] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.85)]">
        <span className="absolute -left-[3px] top-[22%] h-12 w-[3px] rounded-l bg-[#4d5563]" aria-hidden />
        <span className="absolute -right-[3px] top-[28%] h-16 w-[3px] rounded-r bg-[#4d5563]" aria-hidden />
        <div className="relative flex h-full flex-col overflow-hidden rounded-[44px] border-[5px] border-black bg-[#f4f6f9] text-[#17202e]">
          <div className="flex shrink-0 items-center justify-between px-6 pb-1 pt-2.5 text-[11px] font-semibold">
            <span className="num">
              {String(clock.getHours()).padStart(2, '0')}:{String(clock.getMinutes()).padStart(2, '0')}
            </span>
            <span className="absolute left-1/2 top-1.5 h-[20px] w-[78px] -translate-x-1/2 rounded-full bg-black" />
            <span className="flex items-center gap-1">
              <svg width="14" height="9" viewBox="0 0 14 9" aria-hidden>
                <rect x="0" y="6" width="2" height="3" rx=".5" fill="#17202e" />
                <rect x="4" y="4" width="2" height="5" rx=".5" fill="#17202e" />
                <rect x="8" y="2" width="2" height="7" rx=".5" fill="#17202e" />
                <rect x="12" y="0" width="2" height="9" rx=".5" fill="#17202e" />
              </svg>
              <span className="h-[9px] w-[18px] rounded-[3px] border border-[#17202e] p-[1px]">
                <span className="block h-full w-3/4 rounded-[1px] bg-[#17202e]" />
              </span>
            </span>
          </div>
          <div className="flex shrink-0 gap-1 overflow-x-auto px-2 pb-1.5 pt-1 text-[10.5px] no-scrollbar">
            {['Dashboard', 'Beams', 'Reports', 'Weavers', 'Setup'].map((t, i) => (
              <span key={t} className={`shrink-0 rounded-md px-2 py-1 ${i === 0 ? 'bg-[#17202e] font-semibold text-white' : 'text-[#4d5563]'}`}>
                {t}
              </span>
            ))}
          </div>
          <div className="flex shrink-0 gap-1 overflow-x-auto px-2 pb-1.5 no-scrollbar">
            <button type="button" onClick={() => setF(null)} className={`num shrink-0 rounded-md border px-2 py-1 text-[10.5px] font-bold ${!f ? 'border-[#17202e] bg-white' : 'border-[#cfd5de] bg-white/70'}`}>
              {(eff * 100).toFixed(2)}%
            </button>
            {counts.map(({ b, n }) => (
              <button
                key={b}
                type="button"
                aria-pressed={f === b}
                aria-label={`${TILE[b].label}: ${n} looms`}
                onClick={() => setF(f === b ? null : b)}
                className="num min-w-[26px] shrink-0 rounded-md px-2 py-1 text-[10.5px] font-bold text-white"
                style={{ background: TILE[b].bg, outline: f === b ? '2px solid #17202e' : 'none', outlineOffset: 1 }}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-3 content-start gap-1 overflow-y-auto px-1.5 pb-2 no-scrollbar" data-lenis-prevent>
            {shown.map((t) => (
              <LoomTile key={t.id} t={t} size={0.62} onClick={() => select(t.id)} />
            ))}
          </div>
          <div className="num grid shrink-0 grid-cols-4 border-t border-[#dfe3ea] bg-white px-2 py-2 text-center text-[9px] font-semibold">
            <span>
              Run {running}/{looms.length}
            </span>
            <span>Eff {(eff * 100).toFixed(1)}%</span>
            <span>Prod {Math.round(prod)} m</span>
            <span>RPM {Math.round(rpm)}</span>
          </div>
          <div className="shrink-0 bg-white pb-1.5 pt-1"><div className="mx-auto h-1 w-24 rounded-full bg-[#17202e]" /></div>
        </div>
      </div>
    </div>
  );
}

/** Live alert cards that float beside the phone (longest stop, lowest warp). */
export function PhoneAlerts() {
  const looms = useFactory((s) => s.looms);
  const snap = useFactory((s) => s.snapshot);
  const now = useNow(1000);
  if (!snap) return null;
  const stopped = looms.filter((l) => snap.looms[l.id].status === 'stopped').sort((a, b) => snap.looms[a.id].statusSince - snap.looms[b.id].statusSince)[0];
  const lowWarp = looms.filter((l) => snap.looms[l.id].status !== 'offline').sort((a, b) => snap.looms[a.id].beamMetersRemaining - snap.looms[b.id].beamMetersRemaining)[0];
  return (
    <>
      {stopped && (
        <div className="absolute -left-6 top-[38%] z-10 hidden w-[200px] rounded-2xl bg-white px-3.5 py-2.5 text-[#17202e] shadow-2xl md:block lg:-left-24">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#c9373b]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#c9373b]" /> Machine stopped
          </div>
          <div className="mt-0.5 text-[13px] font-semibold">
            Machine {stopped.code}, {Math.max(0, Math.floor((now - snap.looms[stopped.id].statusSince) / 60000))} min
          </div>
        </div>
      )}
      {lowWarp && (
        <div className="absolute -right-4 bottom-[18%] z-10 hidden w-[210px] rounded-2xl border border-white/10 bg-[#0b1220] px-3.5 py-2.5 text-white shadow-2xl md:block lg:-right-16">
          <div className="text-[11px] font-semibold text-[#f6b42c]">Beam running out</div>
          <div className="mt-0.5 text-[13px] font-semibold">
            Machine {lowWarp.code}: {Math.round(snap.looms[lowWarp.id].beamMetersRemaining)} m left
          </div>
        </div>
      )}
    </>
  );
}
