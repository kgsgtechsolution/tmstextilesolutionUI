'use client';
import { useFactory } from '@/lib/store';
import type { LoomStatus } from '@/lib/data/types';
import { STATUS_COLOR, STATUS_LABEL } from '@/lib/data/labels';
import { StatusIcon } from '@/components/ui/StatusIcon';
import { Reveal, SectionLabel, SplitHeading } from '@/components/ui/Primitives';

const ORDER: LoomStatus[] = ['running', 'stopped', 'offline'];

export function Explore() {
  const totals = useFactory((s) => s.snapshot?.totals);
  const filter = useFactory((s) => s.filter);
  const setFilter = useFactory((s) => s.setFilter);

  return (
    <section id="explore" className="relative min-h-[130vh]">
      <div className="sticky top-0 flex min-h-[100svh] items-end px-4 pb-6 pt-24 md:items-center md:px-10 md:pb-0">
        <div className="mx-auto w-full max-w-[1400px]">
          <Reveal className="glass pointer-events-auto w-full max-w-[440px] rounded-[26px] p-5 md:p-7">
            <SectionLabel index="02">Explore the floor</SectionLabel>
            <SplitHeading text="Walk the shed, loom by loom." italicFrom={3} className="display mt-4 text-[32px] text-white sm:text-[38px] md:text-[50px]" />
            <p className="mt-4 hidden text-[14px] leading-relaxed text-white/65 sm:block">
              Twenty looms, each with its own light on top: green running, red stopped. Tap any loom to see its numbers.
            </p>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-white/45">
                <span>Show on the floor</span>
                {filter && (
                  <button type="button" className="normal-case tracking-normal text-thread" onClick={() => setFilter(null)}>
                    Clear
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {ORDER.map((st) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={filter === st}
                    onClick={() => setFilter(filter === st ? null : st)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${filter === st ? 'border-white/40 bg-white/10' : 'border-white/10 hover:border-white/25'}`}
                  >
                    <span className="flex items-center gap-2 text-[13px] text-white/85">
                      <span style={{ color: STATUS_COLOR[st] }}>
                        <StatusIcon status={st} />
                      </span>
                      {STATUS_LABEL[st]}
                    </span>
                    <span className="num text-[15px] font-semibold text-white">{totals ? (st === 'running' ? totals.running + totals.warning : totals[st]) : '–'}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden sm:block">
              <MiniMap />
            </div>
            <details className="group mt-4 sm:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl border border-white/10 px-3 py-2.5 text-[13px] text-white/80">
                Pick a loom from the floor map
                <span className="transition group-open:rotate-180">⌄</span>
              </summary>
              <MiniMap />
            </details>
            <p className="mt-3 text-[12px] text-white/45 sm:hidden">Or tap any loom in the hall above.</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** Tap-friendly map of the halls: the accessible / mobile way to pick a loom. */
export function MiniMap() {
  const looms = useFactory((s) => s.looms);
  const snap = useFactory((s) => s.snapshot);
  const select = useFactory((s) => s.select);
  const hover = useFactory((s) => s.hover);
  const hovered = useFactory((s) => s.hoveredId);
  const filter = useFactory((s) => s.filter);
  const halls = (['A', 'B'] as const).map((h) => looms.filter((l) => l.hall === h));
  return (
    <div className="mt-5">
      <div className="mb-2 text-[11px] uppercase tracking-[0.14em] text-white/45">Floor map</div>
      <div className="grid grid-cols-2 gap-3">
        {halls.map((hall, hi) => (
          <div key={hi}>
            <div className="mb-1.5 font-mono text-[10px] text-white/40">HALL {hi ? 'B' : 'A'}</div>
            <div className="grid grid-cols-2 gap-1">
              {hall
                .slice()
                .sort((a, b) => a.slot - b.slot || a.line - b.line)
                .map((l) => {
                  const st = snap?.looms[l.id]?.status ?? 'running';
                  const dim = filter && st !== filter;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => select(l.id)}
                      onMouseEnter={() => hover(l.id)}
                      onMouseLeave={() => hover(null)}
                      onFocus={() => hover(l.id)}
                      onBlur={() => hover(null)}
                      aria-label={`${l.code}: ${STATUS_LABEL[st]}`}
                      className={`flex items-center justify-between rounded-md border px-1.5 py-1 font-mono text-[10px] transition ${hovered === l.id ? 'border-thread bg-thread/15 text-white' : 'border-white/[0.07] bg-white/[0.03] text-white/70'} ${dim ? 'opacity-30' : ''}`}
                    >
                      {l.code}
                      <span style={{ color: STATUS_COLOR[st] }}>
                        <StatusIcon status={st} size={9} />
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
