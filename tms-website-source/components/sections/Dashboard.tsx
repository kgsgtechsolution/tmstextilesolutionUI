'use client';
import { useState } from 'react';
import { useFactory } from '@/lib/store';
import { BAND_ORDER, TILE, bandOf, type TileBand } from '@/lib/tile';
import { PhoneAlerts, PhoneDashboard, type SortKey } from '@/components/ui/PhoneDashboard';
import { DataBadge, Reveal, SplitHeading } from '@/components/ui/Primitives';

export function Dashboard() {
  const [sort, setSort] = useState<SortKey>('machine');
  const [filter, setFilter] = useState<TileBand | null>(null);
  const looms = useFactory((s) => s.looms);
  const snap = useFactory((s) => s.snapshot);

  return (
    <section id="dashboard" className="relative min-h-[120vh] px-4 py-24 md:px-10">
      <div className="scrim-left pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[1fr_400px]">
        <Reveal className="m-backing pointer-events-auto">
          <div className="eyebrow">The TMS app</div>
          <SplitHeading text="The dashboard your shed runs on" italicFrom={4} className="display mt-4 text-[40px] text-white md:text-[60px]" />
          <p className="mt-5 max-w-[520px] text-[16px] leading-relaxed text-white/70">
            Every loom is a tile, and its colour tells you how it&rsquo;s doing before you read a number. Tap a count to see only those looms, or sort them here. Tap any tile and the camera flies to that loom in the shed.
          </p>

          <div className="mt-7">
            <div className="mb-2 text-[12px] text-white/50">Sort the tiles by</div>
            <div className="inline-flex rounded-full border border-white/15 bg-black/30 p-1">
              {(
                [
                  ['machine', 'Machine'],
                  ['efficiency', 'Efficiency'],
                  ['stop', 'Stop time'],
                ] as [SortKey, string][]
              ).map(([k, l]) => (
                <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)} className={`rounded-full px-4 py-2 text-[13px] transition ${sort === k ? 'grad-btn text-white' : 'text-white/70 hover:text-white'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid max-w-[460px] grid-cols-2 gap-2 sm:grid-cols-3">
            {BAND_ORDER.map((b) => {
              const n = snap ? looms.filter((l) => bandOf(snap.looms[l.id]) === b).length : 0;
              return (
                <button
                  key={b}
                  type="button"
                  aria-pressed={filter === b}
                  onClick={() => setFilter(filter === b ? null : b)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-[13px] transition ${filter === b ? 'border-white/50 bg-white/10' : 'border-white/10 bg-black/20 hover:border-white/25'}`}
                >
                  <span className="flex items-center gap-2 text-white/85">
                    <span className="h-3 w-3 rounded-[3px]" style={{ background: TILE[b].bg }} />
                    {TILE[b].label}
                  </span>
                  <span className="num font-semibold text-white">{n}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-6 text-[14px] text-white/60">
            In English, <span lang="gu">ગુજરાતી</span>, <span lang="hi">हिन्दी</span>, <span lang="mr">मराठी</span> and <span lang="ta">தமிழ்</span>.
          </p>
        </Reveal>

        <Reveal className="pointer-events-auto relative" delay={0.1}>
          <PhoneDashboard sort={sort} filter={filter} onFilter={setFilter} />
          <PhoneAlerts />
          <div className="mt-4 flex justify-center">
            <DataBadge />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
