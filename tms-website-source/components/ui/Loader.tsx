'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useFactory } from '@/lib/store';

/** Intro: warp threads draw in, weft weaves across, then the floor is revealed. */
export function Loader() {
  const ready = useFactory((s) => s.sceneReady || s.mode3d === 'static');
  const [minDone, setMinDone] = useState(false);
  const [timeout, setTo] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setMinDone(true), 1500);
    const b = setTimeout(() => setTo(true), 9000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);
  const show = !((ready && minDone) || timeout);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[100] grid place-items-center bg-ink"
          exit={{ opacity: 0, transition: { duration: 0.9, ease: [0.7, 0, 0.3, 1] } }}
          aria-live="polite"
        >
          <div className="flex flex-col items-center">
            <svg width="120" height="120" viewBox="0 0 64 64" aria-hidden>
              <g strokeWidth="3" strokeLinecap="round" fill="none">
                {[17, 27, 37, 47].map((x, i) => (
                  <motion.path key={x} d={`M${x} 10v44`} stroke="#2a3644" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: i * 0.08 }} />
                ))}
                <motion.path d="M9 25c8 0 10 6 18 6s10-6 18-6 8 5 10 6" stroke="#5fe0ff" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.45, ease: 'easeInOut' }} />
                <motion.path d="M9 39c8 0 10-6 18-6s10 6 18 6 8-5 10-6" stroke="#eef1f4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, delay: 0.75, ease: 'easeInOut' }} />
              </g>
            </svg>
            <div className="mt-6 font-mono text-[11px] uppercase tracking-[0.3em] text-white/50">Threading the floor</div>
            <div className="mt-3 h-px w-40 overflow-hidden bg-white/10">
              <motion.div className="h-full bg-thread" initial={{ x: '-100%' }} animate={{ x: ready ? '0%' : '-35%' }} transition={{ duration: 1.4, ease: 'easeOut' }} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
