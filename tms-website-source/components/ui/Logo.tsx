import { useId } from 'react';

/** Texotron hexagon mark: signal arcs over a loom. */
export function LogoMark({ size = 30 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id={`hx${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4fb3ff" />
          <stop offset="1" stopColor="#1d4fd8" />
        </linearGradient>
      </defs>
      <path d="M32 3 57 17.5v29L32 61 7 46.5v-29z" fill={`url(#hx${id})`} />
      <path d="M32 3 57 17.5 32 32 7 17.5z" fill="#ffffff" opacity=".12" />
      <g fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round">
        <path d="M22.5 22.5a13.5 13.5 0 0 1 19 0" />
        <path d="M26.8 26.6a7.4 7.4 0 0 1 10.4 0" />
      </g>
      <circle cx="32" cy="30.6" r="2.2" fill="#fff" />
      <g fill="#fff">
        <rect x="19" y="35" width="26" height="3.4" rx="1.7" />
        <rect x="21" y="40" width="3.6" height="11" rx="1.6" />
        <rect x="27.2" y="40" width="3.6" height="11" rx="1.6" />
        <rect x="33.4" y="40" width="3.6" height="11" rx="1.6" />
        <rect x="39.6" y="40" width="3.6" height="11" rx="1.6" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex flex-col items-start leading-none">
        <span className="text-[15px] font-semibold tracking-[0.2em] text-white">TEXOTRON</span>
        <span className="mt-1 text-[9px] tracking-[0.18em] text-white/55">
          by <span className="font-semibold text-white/80">KGSG</span>
        </span>
      </span>
    </span>
  );
}
