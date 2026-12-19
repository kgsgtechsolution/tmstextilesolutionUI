import type { LoomStatus } from '@/lib/data/types';

/** Shape-coded status glyphs so status is never conveyed by colour alone. */
export function StatusIcon({ status, size = 12, className = '' }: { status: LoomStatus; size?: number; className?: string }) {
  const common = { width: size, height: size, viewBox: '0 0 12 12', className, 'aria-hidden': true } as const;
  switch (status) {
    case 'running':
    case 'stopped':
      return (
        <svg {...common}>
          <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1.4" fill="currentColor" />
        </svg>
      );
    case 'offline':
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3 9 9 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}
