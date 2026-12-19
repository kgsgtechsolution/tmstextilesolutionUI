import type { LoomInfo, LoomLive } from './data/types';

/** Tile colours exactly as the TMS app sets them. */
export const TILE = {
  green: { bg: '#1f9d48', head: '#178a3d', label: '90–100%' },
  orange: { bg: '#e2621b', head: '#c65316', label: '80–90%' },
  yellow: { bg: '#d39a12', head: '#b9860d', label: '75–80%' },
  teal: { bg: '#2b8a89', head: '#227473', label: 'Below 75%' },
  red: { bg: '#c9373b', head: '#ad2c30', label: 'Stopped' },
  grey: { bg: '#8b929c', head: '#757c86', label: 'Offline' },
} as const;
export type TileBand = keyof typeof TILE;
export const BAND_ORDER: TileBand[] = ['grey', 'red', 'green', 'orange', 'yellow', 'teal'];

export function bandOf(L: LoomLive): TileBand {
  if (L.status === 'offline') return 'grey';
  if (L.status === 'stopped') return 'red';
  const e = L.efficiency * 100;
  return e >= 90 ? 'green' : e >= 80 ? 'orange' : e >= 75 ? 'yellow' : 'teal';
}

/** "m minutes, h hours, d days, and + for at least this long" */
export function shortSpan(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return 'under 1 min';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h+`;
}

export function readingTime(ts: number) {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export interface TileModel {
  id: string;
  no: string;
  band: TileBand;
  quality: string;
  cloth: string;
  big: string; // efficiency or STOP / OFFLINE
  speed: string; // rpm, or efficiency when stopped
  time: string; // Run 12 min / Stop 5 min
  stops: string; // 6/11m
  warp: string; // 5209m / OVER 84m
  warpLow: boolean;
  reading: string;
  offline: boolean;
}

export function toTile(info: LoomInfo, L: LoomLive, now: number): TileModel {
  const band = bandOf(L);
  const offline = L.status === 'offline';
  const stopped = L.status === 'stopped';
  const eff = `${(L.efficiency * 100).toFixed(1)}%`;
  const warpM = Math.round(L.beamMetersRemaining);
  return {
    id: info.id,
    no: info.code,
    band,
    quality: info.fabric,
    cloth: `${L.metersShift.toFixed(1)}m`,
    big: offline ? 'OFFLINE' : stopped ? 'STOP' : eff,
    speed: offline ? '--' : stopped ? eff : `${L.rpm} rpm`,
    time: `${stopped || offline ? 'Stop' : 'Run'} ${shortSpan(now - L.statusSince)}`,
    stops: `${L.stopsShift}/${Math.round(L.downtimeMinShift)}m`,
    warp: warpM <= 0 ? 'OVER' : `${warpM}m`,
    warpLow: warpM < 150,
    reading: readingTime(offline ? L.statusSince : now),
    offline,
  };
}
