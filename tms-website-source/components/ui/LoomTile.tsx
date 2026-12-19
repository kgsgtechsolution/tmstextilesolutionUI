'use client';
import { TILE, type TileModel } from '@/lib/tile';

/**
 * One loom, the way the TMS app draws it. `size` scales the whole tile
 * (phone grid ≈ 0.62, explainer ≈ 1.6).
 */
export function LoomTile({ t, size = 1, onClick, highlight }: { t: TileModel; size?: number; onClick?: () => void; highlight?: string | null }) {
  const c = TILE[t.band];
  const hl = (k: string) => (highlight && highlight !== k ? 'opacity-35' : '') + ' transition-opacity duration-200';
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className="block w-full overflow-hidden text-left text-white shadow-[0_1px_0_rgba(255,255,255,.15)_inset] focus-visible:outline-2"
      style={{ background: c.bg, borderRadius: 6 * size, fontSize: 10 * size, lineHeight: 1.25 }}
      aria-label={`Machine ${t.no}: ${t.big}`}
    >
      <div className={`text-center font-bold ${hl('no')}`} style={{ background: c.head, padding: `${2 * size}px 0`, fontSize: 10.5 * size }}>
        {t.no}
      </div>
      {t.offline ? (
        <div style={{ padding: `${6 * size}px ${5 * size}px` }}>
          <div className={`text-center font-extrabold ${hl('eff')}`} style={{ fontSize: 13 * size }}>
            OFFLINE
          </div>
          <div className="text-center opacity-80">--</div>
          <div className={`mt-1 text-center opacity-70 ${hl('reading')}`} style={{ fontSize: 8 * size }}>
            {t.reading}
          </div>
        </div>
      ) : (
        <div style={{ padding: `${3 * size}px ${5 * size}px ${4 * size}px` }}>
          <div className="flex justify-between gap-1">
            <span className={`truncate opacity-90 ${hl('quality')}`}>{t.quality}</span>
            <span className={`shrink-0 ${hl('cloth')}`}>Cloth {t.cloth}</span>
          </div>
          <div className="flex items-baseline justify-between gap-1">
            <span className={`font-extrabold ${hl('eff')}`} style={{ fontSize: 18 * size, letterSpacing: '-0.02em' }}>
              {t.big}
            </span>
            <span className={`shrink-0 ${hl('speed')}`}>{t.speed}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className={hl('time')}>{t.time}</span>
            <span className={hl('stops')}>Stops {t.stops}</span>
          </div>
          <div className={`mt-[1px] ${hl('warp')}`}>
            Warp{' '}
            <span className={t.warpLow ? 'rounded bg-white px-1 font-bold' : ''} style={t.warpLow ? { color: c.bg } : undefined}>
              {t.warp}
            </span>
          </div>
          <div className={`mt-[1px] text-center opacity-70 ${hl('reading')}`} style={{ fontSize: 8 * size }}>
            {t.reading}
          </div>
        </div>
      )}
    </Tag>
  );
}
