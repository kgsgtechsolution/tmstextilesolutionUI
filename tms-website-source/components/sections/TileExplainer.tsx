'use client';
import { useState } from 'react';
import { useFactory } from '@/lib/store';
import { BAND_ORDER, TILE, toTile } from '@/lib/tile';
import { LoomTile } from '@/components/ui/LoomTile';
import { Reveal, SplitHeading, useNow } from '@/components/ui/Primitives';

const PARTS: { k: string; t: string; d: string }[] = [
  { k: 'no', t: 'Machine number', d: 'Which loom this is, on top of the tile.' },
  { k: 'quality', t: 'Beam and quality', d: 'The fabric quality on the loom, from the beam details you enter.' },
  { k: 'cloth', t: 'Cloth this shift', d: 'Metres woven since the shift began.' },
  { k: 'eff', t: 'Efficiency', d: 'The machine’s own efficiency figure for the shift. A stopped loom shows STOP here.' },
  { k: 'speed', t: 'Speed', d: 'Current rpm while it runs; the efficiency moves here when it stops.' },
  { k: 'time', t: 'Running or stopped time', d: 'How long since its last change: m minutes, h hours, d days, and + for at least this long.' },
  { k: 'stops', t: 'Stops', d: 'How many times it stopped this shift, and for how many minutes in all.' },
  { k: 'warp', t: 'Warp left', d: 'Metres left on the beam. A white box means change the beam; OVER means it has run past.' },
  { k: 'reading', t: 'Reading time', d: 'When the loom last reported, so a stale reading is easy to spot.' },
];

export function TileExplainer() {
  const [hl, setHl] = useState<string | null>(null);
  const info = useFactory((s) => s.looms.find((l) => l.code === '008'));
  const live = useFactory((s) => (info ? s.snapshot?.looms[info.id] : undefined));
  const select = useFactory((s) => s.select);
  const now = useNow(1000);
  const left = PARTS.slice(0, 5);
  const right = PARTS.slice(5);

  return (
    <section id="tile" className="relative min-h-[120vh] px-4 py-24 md:px-10">
      <div className="relative mx-auto max-w-[1300px]">
        <Reveal className="glass pointer-events-auto rounded-[30px] p-6 md:p-10">
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <div>
              <div className="eyebrow">Read a loom in one look</div>
              <SplitHeading text="Everything a weaver needs, on one tile" italicFrom={5} className="display mt-4 text-[36px] text-white md:text-[52px]" />
            </div>
            <p className="self-end text-[15px] leading-relaxed text-white/65">
              Point at any part of the tile, or any line beside it, to see what it tells you. You choose which of these each tile shows, and how big. This tile is machine 008 on the floor behind &mdash; live.
            </p>
          </div>

          <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1fr_300px_1fr]">
            <List items={left} hl={hl} setHl={setHl} />
            <div className="mx-auto w-full max-w-[300px]" onMouseLeave={() => setHl(null)}>
              {info && live && <LoomTile t={toTile(info, live, now)} size={1.75} highlight={hl} onClick={() => select(info.id)} />}
              <div className="mt-3 text-center text-[11px] text-white/45">Tap the tile to fly to the loom</div>
            </div>
            <List items={right} hl={hl} setHl={setHl} />
          </div>

          <div className="mt-10">
            <div className="mb-3 text-[13px] font-medium text-white">Tile colours</div>
            <div className="grid grid-cols-3 gap-1 overflow-hidden rounded-xl sm:grid-cols-6">
              {BAND_ORDER.map((b) => (
                <div key={b} className="px-3 py-2.5 text-[12px] font-semibold text-white" style={{ background: TILE[b].bg }}>
                  {TILE[b].label}
                </div>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-white/45">Efficiency bands as the app sets them; stopped and offline looms take red and grey whatever their efficiency.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function List({ items, hl, setHl }: { items: typeof PARTS; hl: string | null; setHl: (k: string | null) => void }) {
  return (
    <ul className="space-y-1">
      {items.map((p) => (
        <li key={p.k}>
          <button
            type="button"
            onMouseEnter={() => setHl(p.k)}
            onMouseLeave={() => setHl(null)}
            onFocus={() => setHl(p.k)}
            onBlur={() => setHl(null)}
            onClick={() => setHl(hl === p.k ? null : p.k)}
            className={`w-full rounded-xl px-3 py-2.5 text-left transition ${hl === p.k ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'}`}
          >
            <div className="text-[14px] font-semibold text-white">{p.t}</div>
            <div className="text-[12.5px] leading-relaxed text-white/55">{p.d}</div>
          </button>
        </li>
      ))}
    </ul>
  );
}
