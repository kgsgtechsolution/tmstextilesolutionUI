'use client';
import { useFactory } from '@/lib/store';
import { BAND_ORDER, TILE, bandOf } from '@/lib/tile';
import { Reveal, SplitHeading } from '@/components/ui/Primitives';

/** Top-down view: every loom glows on the floor in its app tile colour. */
export function Overview() {
  const looms = useFactory((s) => s.looms);
  const snap = useFactory((s) => s.snapshot);
  return (
    <section id="overview" className="relative min-h-[120vh] px-4 py-24 md:px-10">
      <div className="mx-auto max-w-[1240px]">
        <Reveal className="glass pointer-events-auto max-w-[460px] rounded-[26px] p-6 md:p-7">
          <div className="eyebrow">The whole shed at a glance</div>
          <SplitHeading text="Same colours as the app" italicFrom={2} className="display mt-3 text-[36px] text-white md:text-[50px]" />
          <p className="mt-4 text-[15.5px] leading-relaxed text-white/70">From above, each loom glows in its tile colour. One look tells you where the shed is doing well and where it needs help.</p>
          <ul className="mt-6 grid grid-cols-2 gap-2">
            {BAND_ORDER.map((b) => (
              <li key={b} className="flex items-center justify-between rounded-xl bg-white/[0.05] px-3 py-2.5 text-[14px]">
                <span className="flex items-center gap-2 text-white/85">
                  <span className="h-3.5 w-3.5 rounded-[4px]" style={{ background: TILE[b].bg }} />
                  {TILE[b].label}
                </span>
                <span className="num font-semibold text-white">{snap ? looms.filter((l) => bandOf(snap.looms[l.id]) === b).length : '–'}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
