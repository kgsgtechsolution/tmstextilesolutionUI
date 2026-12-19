'use client';
import { Reveal, SplitHeading } from '@/components/ui/Primitives';
import { LogoMark } from '@/components/ui/Logo';
import { useFactory } from '@/lib/store';

export function HowItWorks() {
  const t = useFactory((s) => s.snapshot?.totals);
  const n = useFactory((s) => s.looms.length);
  return (
    <section id="how" className="relative min-h-[130vh] px-4 py-24 md:px-10">
      <div className="mx-auto max-w-[1400px]">
        <Reveal className="glass-soft pointer-events-auto max-w-[560px] rounded-[26px] p-6 md:p-7">
          <div className="eyebrow">How it works</div>
          <SplitHeading text="From every loom to every phone" italicFrom={3} className="display mt-4 text-[38px] text-white md:text-[54px]" />
          <p className="mt-4 text-[15px] leading-relaxed text-white/70">
            The light pulses running along the floor are each loom&rsquo;s numbers travelling to the TMS box at the end of the aisle. Red pulses come from stopped looms; offline looms go quiet.
          </p>
        </Reveal>

        <Reveal className="glass pointer-events-auto mt-[42vh] rounded-[28px] p-5 md:p-8" delay={0.05}>
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <Step
              title="Your looms"
              body="Each loom already keeps its own efficiency, speed, cloth, stops and warp. TMS reads those numbers from the machine itself."
              art={
                <div className="flex flex-col gap-1.5">
                  {['#1f9d48', '#e2621b', '#c9373b', '#1f9d48'].map((c, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-md border border-white/10 bg-[#0d141e] px-2 py-1.5">
                      <span className="h-2 w-10 rounded-sm bg-white/25" />
                      <span className="h-2 w-2 rounded-full" style={{ background: c, boxShadow: `0 0 8px ${c}` }} />
                    </div>
                  ))}
                </div>
              }
            />
            <Flow />
            <Step
              title="The TMS box"
              body="Sits in the shed, gathers every loom’s numbers and shows how many are running on its own screen."
              art={
                <div className="rounded-2xl border border-white/10 bg-[#24272c] p-3 shadow-[0_10px_40px_-10px_rgba(47,107,255,.7)]">
                  <div className="flex items-center gap-2">
                    <LogoMark size={18} />
                    <span className="font-display text-[16px] font-extrabold text-white/85">TMS</span>
                  </div>
                  <div className="num mt-2 rounded-md bg-black px-2 py-1 font-display text-[22px] font-extrabold text-[#3bff7a]">
                    {t ? t.running + t.warning : '–'}
                    <span className="text-[13px] text-[#9dffbf]">/{n}</span>
                  </div>
                </div>
              }
            />
            <Flow />
            <Step
              title="Every phone"
              body="The owner and each weaver log in to the TMS app and see their looms live, in their own language."
              art={
                <div className="flex gap-2">
                  {[0, 1].map((p) => (
                    <div key={p} className="grid h-[74px] w-[40px] grid-cols-2 content-start gap-[2px] rounded-[8px] border-2 border-[#4d5563] bg-[#e6e9ee] p-[3px]">
                      {['#1f9d48', '#e2621b', '#1f9d48', '#c9373b', '#d39a12', '#1f9d48', '#2b8a89', '#1f9d48'].map((c, i) => (
                        <span key={i} className="h-[7px] rounded-[1px]" style={{ background: c }} />
                      ))}
                    </div>
                  ))}
                </div>
              }
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Step({ title, body, art }: { title: string; body: string; art: React.ReactNode }) {
  return (
    <div className="text-center md:text-left">
      <div className="flex h-[110px] items-center justify-center md:justify-start">{art}</div>
      <div className="mt-3 text-[16px] font-semibold text-white">{title}</div>
      <p className="mt-1 text-[13px] leading-relaxed text-white/60">{body}</p>
    </div>
  );
}

function Flow() {
  return (
    <svg className="mx-auto hidden h-3 w-20 md:block" viewBox="0 0 80 4" aria-hidden>
      <line x1="0" x2="80" y1="2" y2="2" stroke="rgba(95,224,255,0.25)" strokeWidth="1" />
      <line x1="0" x2="80" y1="2" y2="2" stroke="#5fe0ff" strokeWidth="2" strokeDasharray="3 9" className="flow-dash2" />
    </svg>
  );
}
