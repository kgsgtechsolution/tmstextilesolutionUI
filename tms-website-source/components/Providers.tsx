'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getDataSource } from '@/lib/data/source';
import { detectDevice } from '@/lib/quality';
import { SECTIONS, live, useFactory } from '@/lib/store';

gsap.registerPlugin(ScrollTrigger);

export let lenis: Lenis | null = null;

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.6, offset: 0 });
  else el.scrollIntoView({ behavior: 'smooth' });
}

/** Connects data source, device profile, smooth scroll and pointer → shared state. */
export function Providers() {
  useEffect(() => {
    // handy for integration tests & debugging the twin from the console
    (window as unknown as { __twin: typeof useFactory }).__twin = useFactory;

    // device + quality tier
    const d = detectDevice();
    useFactory.getState().setEnv({ quality: d.tier, mode3d: d.webgl ? 'webgl' : 'static', isMobile: d.mobile, reducedMotion: d.reducedMotion });

    // data
    let unsub = () => {};
    getDataSource().then((src) => {
      useFactory.getState().setSource(src);
      unsub = src.subscribe((snap) => useFactory.getState().setSnapshot(snap));
    });

    // smooth scroll
    if (!d.reducedMotion) {
      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis?.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // scroll → fractional section index (camera rests while a section fills the screen)
    const onScroll = () => {
      const vh = window.innerHeight;
      const centre = window.scrollY + vh * 0.5;
      const els = SECTIONS.map((id) => document.getElementById(id));
      let idx = 0;
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        if (!el) continue;
        const top = el.offsetTop;
        const h = el.offsetHeight;
        if (centre >= top) {
          const f = (centre - top) / Math.max(1, h);
          // hold the pose for most of the section, transition in the last 35%
          const t = Math.min(1, Math.max(0, (f - 0.6) / 0.4));
          idx = i + (i < els.length - 1 ? t : 0);
        }
      }
      live.scroll = idx;
      const sec = SECTIONS[Math.min(SECTIONS.length - 1, Math.round(idx))];
      if (useFactory.getState().section !== sec) useFactory.getState().setSection(sec);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      live.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      live.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') useFactory.getState().select(null);
    };
    window.addEventListener('keydown', onKey);

    // lock page scroll while a loom is being inspected
    const unsubSel = useFactory.subscribe((s, prev) => {
      if (s.selectedId === prev.selectedId) return;
      if (s.selectedId) lenis?.stop();
      else lenis?.start();
    });

    return () => {
      unsub();
      unsubSel();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('keydown', onKey);
      lenis?.destroy();
      lenis = null;
    };
  }, []);
  return null;
}
