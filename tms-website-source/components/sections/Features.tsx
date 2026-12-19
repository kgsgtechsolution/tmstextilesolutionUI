'use client';
import { useFactory } from '@/lib/store';
import { Reveal, SplitHeading } from '@/components/ui/Primitives';

/** "Beyond the dashboard": the parts of TMS that run behind the tiles, as a sideways tour. */
export function Features() {
  const looms = useFactory((s) => s.looms);
  const snap = useFactory((s) => s.snapshot);
  const beams = snap
    ? looms
        .filter((l) => snap.looms[l.id].status !== 'offline')
        .map((l) => ({ code: l.code, m: Math.round(snap.looms[l.id].beamMetersRemaining), lvl: snap.looms[l.id].beamLevel }))
        .sort((a, b) => b.m - a.m)
    : [];
  const beamRows = beams.length ? [beams[Math.floor(beams.length / 2)], beams[0], beams[beams.length - 1]] : [];
  const eff = snap
    ? looms
        .filter((l) => snap.looms[l.id].status !== 'offline')
        .slice(2, 7)
        .map((l) => ({ code: 'MC-' + l.code.slice(1), v: snap.looms[l.id].efficiency * 100 }))
        .sort((a, b) => b.v - a.v)
    : [];
  const longStop = snap ? looms.filter((l) => snap.looms[l.id].status === 'stopped')[0] : undefined;

  const cards = [
    {
      t: 'Beams that track themselves',
      d: 'TMS spots a new beam on its own: the metres left on the loom jump up. Tap the line to add quality, yarn, party and width, then watch every beam run down.',
      ui: (
        <div className="space-y-2">
          {beamRows.map((b) => (
            <div key={b.code} className="grid grid-cols-[2rem_1fr_3.6rem] items-center gap-2 font-mono text-[11px]">
              <span className="text-white/70">{b.code}</span>
              <span className="h-2 rounded-full bg-white/10">
                <span className="block h-full rounded-full" style={{ width: `${Math.max(3, b.lvl * 100)}%`, background: b.m < 150 ? '#f6b42c' : '#3ee07a' }} />
              </span>
              <span className={`text-right ${b.m < 150 ? 'text-[#f6b42c]' : 'text-white'}`}>{b.m} m</span>
            </div>
          ))}
          {beamRows[2] && <div className="mt-2 rounded-md bg-[#1f9d48]/20 px-2 py-1.5 text-[11px] text-[#7ff0b0]">New beam found on {beamRows[2].code}</div>}
        </div>
      ),
    },
    {
      t: 'Reports for any shift',
      d: 'Shift efficiency, stoppage, timeline, by weaver and by quality, for any date and shift. Print them or save as PDF, with your factory logo on top.',
      ui: (
        <div>
          <div className="mb-2 flex flex-wrap gap-1 text-[10px]">
            {['Shift efficiency', 'Stoppage', 'Timeline', 'By weaver', 'By quality'].map((x, i) => (
              <span key={x} className={`rounded px-1.5 py-0.5 ${i === 0 ? 'bg-white text-ink' : 'bg-white/10 text-white/70'}`}>
                {x}
              </span>
            ))}
          </div>
          {eff.map((e) => (
            <div key={e.code} className="grid grid-cols-[2.6rem_1fr_2.2rem] items-center gap-2 py-[3px] font-mono text-[10.5px]">
              <span className="text-white/65">{e.code}</span>
              <span className="h-1.5 rounded-full bg-white/10">
                <span className="block h-full rounded-full bg-[#45d6f2]" style={{ width: `${e.v}%` }} />
              </span>
              <span className="text-right text-white">{e.v.toFixed(1)}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      t: 'Weavers and their machines',
      d: 'Type a weaver’s name, tap their machines, save. It carries over to the next days until you change it.',
      ui: (
        <div>
          <div className="mb-2 rounded-md border border-white/15 bg-black/30 px-2 py-1.5 text-[12px] text-white">Ramesh</div>
          <div className="grid grid-cols-5 gap-1">
            {Array.from({ length: 15 }, (_, i) => (
              <span key={i} className={`rounded py-1 text-center font-mono text-[10.5px] ${[0, 1, 2, 3, 8].includes(i) ? 'bg-[#2a8cff] text-white' : 'bg-white/[0.07] text-white/60'}`}>
                {String(i + 1).padStart(2, '0')}
              </span>
            ))}
          </div>
        </div>
      ),
    },
    {
      t: 'Alerts you set yourself',
      d: 'Get told when a machine stands longer than you allow, or when a beam is down to its last metres. Set either to 0 to turn it off.',
      ui: (
        <div className="space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between rounded-md bg-white/[0.06] px-2 py-1.5 text-white/75">
            Alert when a machine stands for <span className="rounded bg-white px-1.5 font-semibold text-ink">10 min</span>
          </div>
          <div className="flex items-center justify-between rounded-md bg-white/[0.06] px-2 py-1.5 text-white/75">
            Alert when the beam has only <span className="rounded bg-white px-1.5 font-semibold text-ink">150 m left</span>
          </div>
          <div className="rounded-md bg-[#c9373b] px-2 py-1.5 font-semibold text-white">● Machine {longStop?.code ?? '009'} has stood 10 min</div>
        </div>
      ),
    },
    {
      t: 'The right view for each person',
      d: 'Owners see everything. A weaver can log in and see only their own machines.',
      ui: (
        <div className="space-y-1.5 text-[11px]">
          {[
            ['Owner', 'Everything', 'All machines'],
            ['Weaver', 'Own machines', '1–4, 9'],
            ['Weaver', 'Own machines', '10–15'],
          ].map(([a, b, c], i) => (
            <div key={i} className="flex items-center justify-between rounded-md bg-white/[0.06] px-2 py-1.5">
              <span>
                <span className="block font-semibold text-white">{a}</span>
                <span className="text-white/50">{b}</span>
              </span>
              <span className="text-[#45d6f2]">{c}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      t: 'Tiles the way your shed reads',
      d: 'Group and sort the tiles, pick how many columns, and choose what each tile shows and how big.',
      ui: (
        <div className="space-y-1.5 text-[11px]">
          {['Efficiency %', 'Shift cloth (m)', 'Warp left (m)', 'Stops (count / min)'].map((x, i) => (
            <div key={x} className="flex items-center justify-between rounded-md bg-white/[0.06] px-2 py-1.5">
              <span className="flex items-center gap-1.5 text-white/80">
                <span className="grid h-3.5 w-3.5 place-items-center rounded-[3px] bg-[#2a8cff] text-[9px] text-white">✓</span>
                {x}
              </span>
              <span className="flex gap-0.5">
                {['S', 'M', 'L'].map((z, j) => (
                  <span key={z} className={`rounded px-1.5 ${j === (i === 0 ? 2 : 1) ? 'bg-white text-ink' : 'bg-white/10 text-white/60'}`}>
                    {z}
                  </span>
                ))}
              </span>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <section id="features" className="relative min-h-[110vh] py-24">
      <div className="mx-auto max-w-[1400px] px-4 md:px-10">
        <Reveal className="glass-soft pointer-events-auto max-w-[560px] rounded-[26px] p-6 md:p-7">
          <div className="eyebrow">Beyond the dashboard</div>
          <SplitHeading text="Everything a weaving shed keeps track of, in one app" italicFrom={6} className="display mt-4 text-[34px] text-white md:text-[50px]" />
          <p className="mt-4 text-[15px] text-white/65">Scroll on, or swipe, through the parts of TMS that run behind the tiles.</p>
        </Reveal>
      </div>
      <div className="pointer-events-auto mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-6 no-scrollbar md:px-10" data-lenis-prevent-wheel>
        {cards.map((c, i) => (
          <Reveal key={c.t} delay={i * 0.05} className="glass w-[300px] shrink-0 snap-start rounded-[24px] p-5 md:w-[340px]">
            <div className="min-h-[150px] rounded-2xl border border-white/[0.07] bg-[#070c14]/80 p-3.5">{c.ui}</div>
            <div className="mt-4 text-[17px] font-semibold text-white">{c.t}</div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">{c.d}</p>
          </Reveal>
        ))}
        <div className="w-4 shrink-0" />
      </div>
      <p className="px-4 text-[11px] text-white/40 md:px-10">Screens drawn with sample values.</p>
    </section>
  );
}
