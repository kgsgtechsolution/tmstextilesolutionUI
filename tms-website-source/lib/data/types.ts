/**
 * Domain model for the loom-monitoring platform.
 * Every data source (simulated or live hardware) must produce these shapes.
 */

export type LoomStatus = 'running' | 'warning' | 'stopped' | 'offline';

export type StopReason =
  | 'warp-break'
  | 'weft-break'
  | 'air-pressure'
  | 'beam-out'
  | 'doffing'
  | 'mechanical'
  | 'electrical'
  | 'no-operator';

export type ShiftId = 'A' | 'B' | 'C';

/** Static, rarely-changing loom metadata (comes from the plant master data). */
export interface LoomInfo {
  id: string;
  code: string; // human label, e.g. "A-07"
  hall: 'A' | 'B';
  line: number; // 0-based line (column) inside the hall
  slot: number; // 0-based position along the line
  model: string;
  reedWidthCm: number;
  fabric: string;
  fabricColor: string; // hex, used by the 3D cloth
  picksPerCm: number;
  targetRpm: number;
  targetEfficiency: number; // 0..1
  installedYear: number;
}

/** Fast-changing telemetry. One record per loom per update. */
export interface LoomLive {
  id: string;
  status: LoomStatus;
  stopReason: StopReason | null;
  warning: string | null;
  statusSince: number; // epoch ms
  rpm: number;
  efficiency: number; // current shift, 0..1
  utilization24h: number; // 0..1
  picksShift: number;
  metersShift: number;
  targetMetersShift: number; // pro-rated target for elapsed shift time
  metersOnRoll: number; // fabric on the current cloth roll
  beamLevel: number; // 0..1 remaining warp on beam
  beamMetersRemaining: number;
  beamEtaHours: number | null; // hours to beam-out at current pace
  downtimeMinShift: number;
  stopsShift: number;
  runningHoursTotal: number;
  airPressureBar: number;
  shiftMeters: Record<ShiftId, number>; // last completed A/B/C + current
}

export interface HourPoint {
  t: number; // epoch ms (start of hour)
  meters: number;
  efficiency: number;
  rpm: number;
}

export interface StopEvent {
  t: number;
  reason: StopReason;
  durationMin: number;
}

export interface MaintenanceItem {
  task: string;
  due: number; // epoch ms
  state: 'done' | 'due' | 'overdue' | 'scheduled';
  note?: string;
}

export interface ComponentHealth {
  component: string;
  score: number; // 0..100
  trend: 'up' | 'flat' | 'down';
}

export interface LoomHistory {
  id: string;
  hourly: HourPoint[]; // last 24 hours, oldest first
  stops: StopEvent[]; // last 24 hours
  maintenance: MaintenanceItem[];
  health: ComponentHealth[];
}

export interface FactoryTotals {
  running: number;
  warning: number;
  stopped: number;
  offline: number;
  efficiency: number;
  avgRpm: number;
  metersShift: number;
  targetMetersShift: number;
  picksShift: number;
  downtimeMinShift: number;
}

export interface FactorySnapshot {
  ts: number;
  shift: ShiftId;
  shiftProgress: number; // 0..1 through current shift
  looms: Record<string, LoomLive>;
  totals: FactoryTotals;
}

/** Plant-level history used by the analytics section. */
export interface FactoryHistory {
  daily: { t: number; efficiency: number; meters: number; target: number }[]; // 14 days
  hourly: { t: number; meters: number; target: number; efficiency: number }[]; // last 24 h, whole plant
  hourlyByLoom: Record<string, number[]>; // last 12h efficiency per loom
  stopPareto: { reason: StopReason; minutes: number; count: number }[];
  shiftReport: { shift: ShiftId; meters: number; target: number; efficiency: number }[];
}

export type DataSourceKind = 'simulated' | 'live';

/**
 * Anything that can feed the UI: the in-browser simulator today, a WebSocket /
 * MQTT-over-WS / REST bridge to real Warpline Nodes tomorrow.
 */
export interface FactoryDataSource {
  readonly kind: DataSourceKind;
  readonly label: string;
  getLooms(): LoomInfo[];
  /** Pushes a full snapshot at least once, then on every update. Returns an unsubscribe fn. */
  subscribe(listener: (snapshot: FactorySnapshot) => void): () => void;
  getLoomHistory(id: string): Promise<LoomHistory>;
  getFactoryHistory(): Promise<FactoryHistory>;
}
