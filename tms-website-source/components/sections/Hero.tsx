'use client';
import { motion } from 'framer-motion';
import { useFactory } from '@/lib/store';
import { scrollToId } from '@/components/Providers';
import { DataBadge, Num } from '@/components/ui/Primitives';
import { int } from '@/lib/format';

const ease = [0.16, 1, 0.3, 1] as const;

export function Hero() {
  const ready = useFactory((s) => s.sceneReady || s.mode3d === 'static');
  const t = useFactory((s) => s.snapshot?.totals);
  const n = useFactory((s) => s.looms.length);
  const delay = (d: number) => ({ duration: 1.1, delay: 0.25 + d, ease });

  return (
    <section id="hero" className="relative flex min-h-[100svh] flex-col justify-end">
      <div className="scrim-bottom pointer-events-none absolute inset-x-0 bottom-0 h-full md:h-[80%]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-[#050b16]/90 to-transparent md:hidden" />
      <div className="scrim-left pointer-events-none absolute inset-y-0 left-0 hidden w-[70%] md:block" />

      <div className="relative mx-auto w-full max-w-[1400px] px-5 pb-10 pt-24 md:px-10 md:pb-14">
        <div className="grid items-end gap-10 lg:grid-cols-[1fr_360px]">
          <div className="pointer-events-auto max-w-[860px]">
            <motion.div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-[12px] text-white/80 backdrop-blur" initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : {}} transition={delay(0)}>
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-run opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-run" />
              </span>
              TMS Textile Solution · Texotron Monitoring System
            </motion.div>
            <h1 className="display mt-5 text-[12vw] text-white sm:text-[60px] md:text-[80px] lg:text-[96px]" aria-label="Every loom in your shed, live on your phone.">
              {['Every loom in', 'your shed,'].map((line, i) => (
                <span key={line} className="block overflow-hidden pb-[0.04em]" aria-hidden>
                  <motion.span className="block" initial={{ y: '105%' }} animate={ready ? { y: 0 } : {}} transition={delay(0.08 * i)}>
                    {line}
                  </motion.span>
                </span>
              ))}
              <span className="block overflow-hidden pb-[0.08em]" aria-hidden>
                <motion.span className="grad-text block" initial={{ y: '105%' }} animate={ready ? { y: 0 } : {}} transition={delay(0.18)}>
                  live on your phone.
                </motion.span>
              </span>
            </h1>
            <motion.p className="mt-6 max-w-[600px] text-[16px] leading-relaxed text-white/75 md:text-[18px]" initial={{ opacity: 0, y: 16 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={delay(0.35)}>
              TMS is a textile loom monitoring system. It reads each loom&rsquo;s own efficiency, rpm, cloth, stops and warp left. One box in the shed, one live dashboard for everyone.
            </motion.p>
            <motion.div className="mt-8 flex flex-wrap items-center gap-3" initial={{ opacity: 0, y: 16 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={delay(0.45)}>
              <button type="button" onClick={() => scrollToId('contact')} className="grad-btn group flex items-center gap-3 rounded-full py-3.5 pl-6 pr-4 text-[15px] font-semibold text-white transition hover:brightness-110">
                Book a demo
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="transition group-hover:translate-x-0.5">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </button>
              <button type="button" onClick={() => scrollToId('box1')} className="flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-5 py-3.5 text-[15px] text-white backdrop-blur transition hover:border-thread">
                Look at the box
              </button>
              <button type="button" onClick={() => scrollToId('explore')} className="hidden items-center gap-2 rounded-full px-3 py-3.5 text-[15px] text-white/75 transition hover:text-white sm:flex">
                Walk the shed
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <path d="M8 3v10M4 9l4 4 4-4" />
                </svg>
              </button>
            </motion.div>

            {t && (
              <motion.div className="glass mt-8 inline-grid grid-cols-4 gap-6 rounded-2xl px-5 py-4" initial={{ opacity: 0, y: 16 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={delay(0.55)}>
                <Stat v={<>{t.running + t.warning}/{n}</>} l="Running" />
                <Stat v={<Num value={t.efficiency * 100} format={(v) => v.toFixed(1) + '%'} />} l="Efficiency" />
                <Stat v={<Num value={t.metersShift} format={(v) => int(v) + ' m'} />} l="Cloth this shift" />
                <Stat v={<Num value={t.avgRpm} format={int} />} l="Avg rpm" />
              </motion.div>
            )}
            <motion.div className="mt-2" initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : {}} transition={delay(0.7)}>
              <DataBadge />
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ v, l }: { v: React.ReactNode; l: string }) {
  return (
    <div>
      <div className="num text-[20px] font-semibold leading-none text-white md:text-[24px]">{v}</div>
      <div className="mt-1.5 text-[11px] text-white/55">{l}</div>
    </div>
  );
}

export function StatusBar() {
  const t = useFactory((s) => s.snapshot?.totals);
  const n = useFactory((s) => s.looms.length);
  if (!t || !n) return null;
  const parts = [
    { k: 'running', v: t.running, c: 'bg-run', l: 'Running' },
    { k: 'warning', v: t.warning, c: 'bg-warn', l: 'Attention' },
    { k: 'stopped', v: t.stopped, c: 'bg-stop', l: 'Stopped' },
    { k: 'offline', v: t.offline, c: 'bg-maint', l: 'Offline' },
  ];
  return (
    <div className="mt-5">
      <div className="flex h-2 gap-[2px] overflow-hidden rounded-full">
        {parts.map((p) => (
          <span key={p.k} className={`${p.c} transition-[flex-grow] duration-700`} style={{ flexGrow: p.v, flexBasis: 0 }} />
        ))}
      </div>
    </div>
  );
}
