'use client';
import { Reveal } from '@/components/ui/Primitives';

const STEPS = [
  {
    id: 'box1',
    title: 'A screen on the box',
    body: 'The display on the lid shows how many looms are running right now, out of how many, with the time. Anyone walking past knows how the shed is doing.',
    chips: ['Looms running', 'Clock', 'Status grid'],
  },
  {
    id: 'box2',
    title: 'Two lights, one glance',
    body: 'Signal and Health lights on the front plate show the box is up and working. The on/off switch sits right beside them.',
    chips: ['Signal', 'Health', 'On / off'],
  },
  {
    id: 'box3',
    title: 'Power and network, side by side',
    body: 'A 5V DC power input and a LAN port on the same front plate keep the wiring short and tidy.',
    chips: ['5V DC', 'LAN'],
  },
  {
    id: 'box4',
    title: 'One compact box',
    body: 'Display, lights, power and network in one small case with a built-in battery, designed by KGSG to sit in the shed. Every loom’s numbers flow into it.',
    chips: ['Compact case', 'Built-in battery'],
  },
];

/** The TMS box, told in four camera moves around the real 3D box at the end of the aisle. */
export function BoxSteps() {
  return (
    <>
      {STEPS.map((s, i) => (
        <section key={s.id} id={s.id} className="relative flex min-h-[100svh] items-end px-4 pb-10 md:items-center md:px-10 md:pb-0">
          <div className="scrim-left pointer-events-none absolute inset-y-0 left-0 hidden w-[60%] md:block" />
          <div className="relative mx-auto w-full max-w-[1400px]">
            <Reveal className="glass pointer-events-auto max-w-[440px] rounded-[26px] p-6 md:p-8">
              <div className="flex items-center justify-between">
                <span className="eyebrow">The TMS box · {i + 1} of 4</span>
                <span className="flex gap-1" aria-hidden>
                  {STEPS.map((_, j) => (
                    <span key={j} className={`h-1 rounded-full transition-all ${j === i ? 'w-6 bg-thread' : 'w-2 bg-white/20'}`} />
                  ))}
                </span>
              </div>
              <h2 className="display mt-4 text-[36px] text-white md:text-[48px]">{s.title}</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-white/70">{s.body}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {s.chips.map((c) => (
                  <span key={c} className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[12px] text-white/80">
                    {c}
                  </span>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      ))}
    </>
  );
}
