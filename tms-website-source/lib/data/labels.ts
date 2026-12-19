import type { LoomStatus, StopReason } from './types';

export const STATUS_LABEL: Record<LoomStatus, string> = {
  running: 'Running',
  warning: 'Running',
  stopped: 'Stopped',
  offline: 'Offline',
};

/** Reserved status colours — always paired with an icon + label in the UI. */
export const STATUS_COLOR: Record<LoomStatus, string> = {
  running: '#2bd46a',
  warning: '#2bd46a',
  stopped: '#ef4b4c',
  offline: '#8b929c',
};

export const STOP_LABEL: Record<StopReason, string> = {
  'warp-break': 'Warp break',
  'weft-break': 'Weft break',
  'air-pressure': 'Low air pressure',
  'beam-out': 'Beam out',
  doffing: 'Cloth doffing',
  mechanical: 'Mechanical fault',
  electrical: 'Electrical fault',
  'no-operator': 'Awaiting weaver',
};
