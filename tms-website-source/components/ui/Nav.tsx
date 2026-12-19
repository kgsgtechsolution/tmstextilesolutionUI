'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { NAV } from '@/lib/content';
import { useFactory } from '@/lib/store';
import { scrollToId } from '@/components/Providers';
import { Logo } from './Logo';
import { DataBadge } from './Primitives';

export function Nav() {
  const raw = useFactory((s) => s.section);
  const section = raw.startsWith('box') ? 'box1' : raw === 'how' ? 'box1' : raw;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const go = (id: string) => {
    setOpen(false);
    useFactory.getState().select(null);
    scrollToId(id);
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[60] px-3 pt-3 md:px-5">
        <nav
          aria-label="Primary"
          className={`mx-auto flex h-14 max-w-[1400px] items-center justify-between rounded-2xl px-3 pl-4 transition-all duration-500 ${scrolled || open ? 'glass' : 'glass-soft'}`}
        >
          <button type="button" onClick={() => go('hero')} aria-label="Texotron TMS home" className="rounded-lg">
            <Logo />
          </button>
          <ul className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => go(n.id)}
                  className={`relative rounded-full px-3.5 py-2 text-[13px] transition-colors ${section === n.id ? 'text-white' : 'text-white/60 hover:text-white'}`}
                  aria-current={section === n.id ? 'true' : undefined}
                >
                  {section === n.id && <motion.span layoutId="navpill" className="absolute inset-0 rounded-full bg-white/[0.08]" transition={{ type: 'spring', damping: 30, stiffness: 300 }} />}
                  <span className="relative">{n.label}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <DataBadge className="hidden sm:inline-flex" />
            <button
              type="button"
              onClick={() => go('contact')}
              className="grad-btn hidden rounded-full px-4 py-2 text-[13px] font-semibold text-white transition hover:brightness-110 sm:block"
            >
              Book a demo
            </button>
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white lg:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                {open ? <path d="M3 3l10 10M13 3 3 13" /> : <path d="M2 5h12M2 11h8" />}
              </svg>
            </button>
          </div>
        </nav>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div
            className="glass fixed inset-x-3 top-[4.6rem] z-[59] rounded-2xl p-3 lg:hidden"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <ul>
              {NAV.map((n, i) => (
                <li key={n.id}>
                  <button type="button" onClick={() => go(n.id)} className="flex w-full items-baseline justify-between rounded-xl px-3 py-3.5 text-left text-[22px] text-white hover:bg-white/5">
                    <span className="display">{n.label}</span>
                    <span className="font-mono text-[11px] text-white/40">0{i + 2}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => go('contact')} className="grad-btn mt-2 w-full rounded-xl py-3.5 text-[15px] font-semibold text-white">
              Book a demo
            </button>
            <div className="mt-3 flex justify-center">
              <DataBadge />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
