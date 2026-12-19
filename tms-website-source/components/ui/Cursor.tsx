'use client';
import { useEffect, useRef } from 'react';
import { useFactory } from '@/lib/store';

/** Desktop-only cursor halo that announces the loom under the pointer. */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    let x = -100,
      y = -100,
      cx = -100,
      cy = -100,
      raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
    };
    const tick = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      const { hoveredId, looms, selectedId } = useFactory.getState();
      const l = hoveredId && hoveredId !== selectedId ? looms.find((q) => q.id === hoveredId) : null;
      if (ring.current) {
        ring.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        ring.current.dataset.active = l ? 'true' : 'false';
      }
      if (label.current) label.current.textContent = l ? `Inspect ${l.code}` : '';
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', move, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
    };
  }, []);
  return (
    <div ref={ring} className="cursor-ring pointer-events-none fixed left-0 top-0 z-[70] hidden md:block" aria-hidden>
      <span className="cursor-dot" />
      <span ref={label} className="cursor-label" />
    </div>
  );
}
