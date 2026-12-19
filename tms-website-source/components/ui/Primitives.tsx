'use client';
import { animate, motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useFactory } from '@/lib/store';
import type { LoomStatus } from '@/lib/data/types';
import { STATUS_COLOR, STATUS_LABEL } from '@/lib/data/labels';
import { StatusIcon } from './StatusIcon';

/** Animated number that tweens between updates (no layout shift: tabular nums). */
export function Num({ value, format, className = '' }: { value: number; format: (v: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = prev.current;
    prev.current = value;
    if (useFactory.getState().reducedMotion) {
      el.textContent = format(value);
      return;
    }
    const c = animate(from, value, { duration: 0.8, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => (el.textContent = format(v)) });
    return () => c.stop();
  }, [value, format]);
  return (
    <span ref={ref} className={`num ${className}`}>
      {format(value)}
    </span>
  );
}

export function StatusPill({ status, children, size = 'md' }: { status: LoomStatus; children?: ReactNode; size?: 'sm' | 'md' }) {
  const c = STATUS_COLOR[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]'}`}
      style={{ color: c, borderColor: c + '55', background: c + '14' }}
    >
      <StatusIcon status={status} size={size === 'sm' ? 10 : 11} />
      {children ?? STATUS_LABEL[status]}
    </span>
  );
}

export function DataBadge({ className = '' }: { className?: string }) {
  const kind = useFactory((s) => s.source?.kind);
  if (!kind) return null;
  const sim = kind === 'simulated';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${sim ? 'border-white/12 bg-white/[0.05] text-white/70' : 'border-run/40 bg-run/10 text-run'} ${className}`}
      title={sim ? 'Sample values generated in your browser — not a real shed.' : 'Connected to your shed’s TMS box'}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${sim ? 'bg-thread' : 'animate-pulse bg-run'}`} />
      {sim ? 'Sample shed' : 'Live'}
    </span>
  );
}

export function Reveal({ children, delay = 0, className = '', y = 28 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10% 0px -10% 0px' }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Splits a heading into words that rise in sequence. */
export function SplitHeading({ text, className = '', as: Tag = 'h2', italicFrom }: { text: string; className?: string; as?: 'h1' | 'h2'; italicFrom?: number }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const words = text.split(' ');
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-top" aria-hidden>
          <motion.span
            className={`inline-block ${italicFrom != null && i >= italicFrom ? 'grad-text' : ''}`}
            initial={{ y: '110%' }}
            animate={inView ? { y: '0%' } : {}}
            transition={{ duration: 1.0, delay: 0.05 * i, ease: [0.16, 1, 0.3, 1] }}
          >
            {w}
            {i < words.length - 1 ? '\u00a0' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

export function SectionLabel({ index, children }: { index: string; children: ReactNode }) {
  return (
    <div className="eyebrow flex items-center gap-3" data-index={index}>
      <span className="h-px w-8 bg-thread/50" />
      {children}
    </div>
  );
}

export function Kpi({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: string }) {
  return (
    <div className="card relative overflow-hidden p-4">
      <div className="text-[11px] uppercase tracking-[0.12em] text-white/50">{label}</div>
      <div className="mt-2 text-[26px] font-semibold leading-none tracking-tight text-white" style={accent ? { color: accent } : undefined}>
        {value}
      </div>
      {sub && <div className="mt-2 text-[11px] text-white/55">{sub}</div>}
      <span className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full bg-warp/10 blur-2xl" />
    </div>
  );
}

export function Delta({ value, suffix = '%' }: { value: number; suffix?: string }) {
  const up = value >= 0;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${up ? 'bg-run/12 text-run' : 'bg-stop/12 text-stop'}`}>
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden className={up ? '' : 'rotate-180'}>
        <path d="M5 1.5 9 7H1z" fill="currentColor" />
      </svg>
      {Math.abs(value).toFixed(1)}
      {suffix}
      <span className="sr-only">{up ? 'above' : 'below'} target</span>
    </span>
  );
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}
