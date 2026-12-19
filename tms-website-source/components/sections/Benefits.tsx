'use client';
import { useFactory } from '@/lib/store';
import { TILE, bandOf, shortSpan } from '@/lib/tile';
import { int } from '@/lib/format';
import { DataBadge, Reveal, SplitHeading, useNow } from '@/components/ui/Primitives';

/** Plain-language benefits, each shown with one live number from the sample shed. */
export function Benefits() {
  const looms = useFactory((s) => s.looms);
  const snap = useFactory((s) => s.snapshot);
  const select = useFactory((s) => s.select);
  const now = useNow(1000);
  if (!snap) return <section id="benefits" className="min-h-[110vh]" />;

  const stopped = looms.filter((l) => snap.looms[l.id].status === 'stopped').sort((a, b) => snap.looms[a.id].statusSince - snap.looms[b.id].statusSince)[0];
  const t = snap.totals;
  const pctTarget = t.metersShift / Math.max(1, t.targetMetersShift);
  const beam = looms.filter((l) => snap.looms[l.id].status !== 'offline').sort((a, b) => snap.looms[a.id].beamMetersRemaining - snap.looms[b.id].beamMetersRemaining)[0];
  const beamL = beam ? snap.looms[beam.id] : null;
  const slow = looms
    .filter((l) => ['running', 'warning'].includes(snap.looms[l.id].status))
    .sort((a, b) => snap.looms[a.id].efficiency - snap.looms[b.id].efficiency)
    .slice(0, 3);

  const cards = [
    {
      title: 'Know the moment a loom stops',
      body: 'A stopped loom turns red on every phone. No more walking the shed to find it.',
      visual: stopped ? (
        <button type="button" onClick={() => select(stopped.id)} className="w-full rounded-2xl text-left" style={{ background: TILE.red.bg }}>
          <div className="rounded-t-2xl py-1.5 text-center text-[13px] font-bold text-white" style={{ background: TILE.red.head }}>
            Machine {stopped.code}
          </div>
          <div className="px-4 py-3 text-white">
            <div className="text-[30px] font-extrabold leading-none">STOP</div>
            <div className="mt-1 text-[14px] opacity-90">for {shortSpan(now - snap.looms[stopped.id].statusSince)}</div>
          </div>
        </button>
      ) : (
        <div className="rounded-2xl bg-[#1f9d48] px-4 py-6 text-[18px] font-bold text-white">All looms running</div>
      ),
    },
    {
      title: 'See today’s cloth at a glance',
      body: 'Metres woven this shift, for every loom and the whole shed, without anyone writing it down.',
      visual: (
        <div>
          <div className="num text-[40px] font-bold leading-none text-white">
            {int(t.metersShift)} <span className="text-[18px] font-medium text-white/60">m</span>
          </div>
          <div className="mt-1 text-[13px] text-white/60">woven so far this shift</div>
          <div className="mt-4 h-3 rounded-full bg-white/10">
            <div className="grad-btn h-full rounded-full" style={{ width: `${Math.min(100, pctTarget * 100)}%` }} />
          </div>
          <div className="mt-1.5 text-[13px] text-white/70">{Math.round(pctTarget * 100)}% of the target so far</div>
        </div>
      ),
    },
    {
      title: 'Plan beam changes ahead',
      body: 'See how many metres are left on every beam, and get told before one runs out.',
      visual: beam && beamL && (
        <button type="button" onClick={() => select(beam.id)} className="w-full text-left">
          <div className="text-[15px] text-white">
            Machine <span className="font-bold">{beam.code}</span>
          </div>
          <div className="num mt-1 text-[40px] font-bold leading-none text-[#f6b42c]">
            {int(beamL.beamMetersRemaining)} <span className="text-[18px] font-medium">m left</span>
          </div>
          <div className="mt-4 h-3 rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#f6b42c]" style={{ width: `${Math.max(3, beamL.beamLevel * 100)}%` }} />
          </div>
          <div className="mt-1.5 text-[13px] text-white/70">Keep the next beam ready</div>
        </button>
      ),
    },
    {
      title: 'Find your slowest looms',
      body: 'Looms are sorted by efficiency, so you know where a fitter or weaver is needed first.',
      visual: (
        <ul className="space-y-2">
          {slow.map((l) => {
            const L = snap.looms[l.id];
            return (
              <li key={l.id}>
                <button type="button" onClick={() => select(l.id)} className="flex w-full items-center justify-between rounded-xl bg-white/[0.05] px-3 py-2.5 hover:bg-white/10">
                  <span className="flex items-center gap-2.5 text-[15px] text-white">
                    <span className="h-3.5 w-3.5 rounded-[4px]" style={{ background: TILE[bandOf(L)].bg }} />
                    Machine {l.code}
                  </span>
                  <span className="num text-[16px] font-semibold text-white">{(L.efficiency * 100).toFixed(1)}%</span>
                </button>
              </li>
            );
          })}
        </ul>
      ),
    },
  ];

  return (
    <section id="benefits" className="relative min-h-[110vh] px-4 py-24 md:px-10">
      <div className="mx-auto max-w-[1240px]">
        <Reveal className="m-backing pointer-events-auto max-w-[640px]">
          <div className="eyebrow">Why TMS</div>
          <SplitHeading text="What changes in your shed" italicFrom={3} className="display mt-3 text-[40px] text-white md:text-[60px]" />
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.06} className="glass pointer-events-auto flex flex-col rounded-[26px] p-5">
              <div className="flex min-h-[170px] flex-col justify-center">{c.visual}</div>
              <h3 className="mt-5 text-[19px] font-semibold leading-snug text-white">{c.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-white/65">{c.body}</p>
            </Reveal>
          ))}
        </div>
        <div className="mt-5">
          <DataBadge />
        </div>
      </div>
    </section>
  );
}
