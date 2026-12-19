'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useFactory } from '@/lib/store';
import { STOP_LABEL } from '@/lib/data/labels';
import { int } from '@/lib/format';
import { TILE, bandOf, shortSpan } from '@/lib/tile';
import { DataBadge, useNow } from './Primitives';

/** Machine card: the few numbers a mill owner reads, in plain words. */
export function LoomPanel() {
  const selectedId = useFactory((s) => s.selectedId);
  const isMobile = useFactory((s) => s.isMobile);
  const select = useFactory((s) => s.select);

  return (
    <AnimatePresence>
      {selectedId && (
        <>
          <motion.button
            key="scrim"
            type="button"
            aria-label="Close machine card"
            className="fixed inset-0 z-40 cursor-default bg-black/30 md:pointer-events-none md:bg-transparent"
            onClick={() => select(null)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-label="Machine card"
            className={
              isMobile
                ? 'panel-solid fixed inset-x-0 bottom-0 z-50 max-h-[78vh] overflow-y-auto rounded-t-[26px] pb-6'
                : 'panel-solid fixed right-4 top-20 z-50 max-h-[calc(100vh-6rem)] w-[min(400px,calc(100vw-2rem))] overflow-y-auto rounded-[26px] no-scrollbar'
            }
            initial={isMobile ? { y: '100%' } : { x: 440, opacity: 0 }}
            animate={isMobile ? { y: 0 } : { x: 0, opacity: 1 }}
            exit={isMobile ? { y: '100%' } : { x: 440, opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 260 }}
            drag={isMobile ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120) select(null);
            }}
            data-lenis-prevent
          >
            {isMobile && <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/25" />}
            <Body id={selectedId} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Body({ id }: { id: string }) {
  const info = useFactory((s) => s.looms.find((l) => l.id === id));
  const live = useFactory((s) => s.snapshot?.looms[id]);
  const looms = useFactory((s) => s.looms);
  const select = useFactory((s) => s.select);
  const now = useNow(1000);
  if (!info || !live) return null;

  const idx = looms.findIndex((l) => l.id === id);
  const go = (d: number) => select(looms[(idx + d + looms.length) % looms.length].id);
  const band = TILE[bandOf(live)];
  const stopped = live.status === 'stopped';
  const offline = live.status === 'offline';
  const headline = offline ? 'Offline' : stopped ? 'Stopped' : 'Running';
  const detail = offline
    ? 'No reading from this loom'
    : stopped
      ? `for ${shortSpan(now - live.statusSince)}${live.stopReason ? ` · ${STOP_LABEL[live.stopReason]}` : ''}`
      : `for ${shortSpan(now - live.statusSince)}`;
  const pct = live.metersShift / Math.max(1, live.targetMetersShift);
  const beamDays = live.beamEtaHours != null ? live.beamEtaHours / 24 : null;
  const beamText = beamDays == null ? '' : beamDays < 1 ? `about ${Math.max(1, Math.round(live.beamEtaHours!))} hours left` : `about ${Math.round(beamDays)} days left`;
  const beamLow = live.beamMetersRemaining < 150;

  return (
    <div className="px-5 pb-6 pt-4 md:px-6 md:pt-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[13px] text-white/55">Machine</div>
          <div className="font-display text-[40px] font-bold leading-none text-white">{info.code}</div>
          <div className="mt-1 text-[14px] text-white/60">{info.fabric}</div>
        </div>
        <div className="flex items-center gap-1">
          <IconBtn label="Previous machine" onClick={() => go(-1)} d="M10 3 5 8l5 5" />
          <IconBtn label="Next machine" onClick={() => go(1)} d="M6 3l5 5-5 5" />
          <IconBtn label="Close" onClick={() => select(null)} d="M4 4l8 8M12 4l-8 8" />
        </div>
      </div>

      <div className="mt-4 rounded-2xl px-4 py-3.5 text-white" style={{ background: band.bg }}>
        <div className="text-[24px] font-bold leading-tight">{headline}</div>
        <div className="text-[14px] opacity-90">{detail}</div>
        {live.warning && !offline && !stopped && <div className="mt-1 text-[13px] font-medium">{live.warning}</div>}
      </div>

      {!offline && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Big label="Efficiency" value={`${(live.efficiency * 100).toFixed(1)}%`} />
            <Big label="Cloth this shift" value={`${live.metersShift.toFixed(1)} m`} />
            <Big label="Speed" value={stopped ? '—' : `${live.rpm} rpm`} />
            <Big label="Stops this shift" value={`${live.stopsShift}`} sub={`${Math.round(live.downtimeMinShift)} min in total`} />
          </div>

          <div className="card mt-2.5 p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-[14px] text-white/70">Warp left on beam</span>
              <span className={`num text-[20px] font-bold ${beamLow ? 'text-[#f6b42c]' : 'text-white'}`}>{int(live.beamMetersRemaining)} m</span>
            </div>
            <div className="mt-2.5 h-2.5 rounded-full bg-white/10">
              <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(3, live.beamLevel * 100)}%`, background: beamLow ? '#f6b42c' : '#1f9d48' }} />
            </div>
            <div className="mt-1.5 text-[13px] text-white/60">{beamLow ? 'Change the beam soon' : beamText}</div>
          </div>

          <div className="card mt-2.5 p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-[14px] text-white/70">Cloth vs target</span>
              <span className="num text-[20px] font-bold text-white">{Math.round(pct * 100)}%</span>
            </div>
            <div className="mt-2.5 h-2.5 rounded-full bg-white/10">
              <div className="grad-btn h-full rounded-full" style={{ width: `${Math.min(100, pct * 100)}%` }} />
            </div>
            <div className="mt-1.5 text-[13px] text-white/60">{pct >= 1 ? 'Ahead of target' : 'of the target for this shift so far'}</div>
          </div>
        </>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <DataBadge />
        <span className="text-right text-[12px] text-white/40">Sample numbers</span>
      </div>
    </div>
  );
}

function Big({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card px-3.5 py-3">
      <div className="text-[13px] text-white/55">{label}</div>
      <div className="num mt-1 text-[24px] font-bold leading-tight text-white">{value}</div>
      {sub && <div className="text-[12px] text-white/50">{sub}</div>}
    </div>
  );
}

function IconBtn({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/80 transition hover:border-thread/60 hover:text-white">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d} />
      </svg>
    </button>
  );
}
