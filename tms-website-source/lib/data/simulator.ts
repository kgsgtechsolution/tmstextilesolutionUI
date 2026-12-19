import type {
  FactoryDataSource,
  FactoryHistory,
  FactorySnapshot,
  FactoryTotals,
  LoomHistory,
  LoomInfo,
  LoomLive,
  ShiftId,
  StopReason,
} from './types';
import { clamp, hashString, mulberry32 } from './random';

/**
 * In-browser simulator. Produces plausible air-jet weaving telemetry so the
 * experience can be demonstrated without hardware. The UI always labels it
 * as SIMULATED — it must never be presented as a real plant feed.
 */

const SHIFT_HOURS: Record<ShiftId, number> = { A: 6, B: 14, C: 22 };
const SHIFT_LEN_S = 8 * 3600;

export function currentShift(now = Date.now()): { shift: ShiftId; start: number } {
  const d = new Date(now);
  const h = d.getHours();
  const shift: ShiftId = h >= 6 && h < 14 ? 'A' : h >= 14 && h < 22 ? 'B' : 'C';
  const start = new Date(d);
  start.setMinutes(0, 0, 0);
  start.setHours(SHIFT_HOURS[shift]);
  if (shift === 'C' && h < 6) start.setDate(start.getDate() - 1);
  return { shift, start: start.getTime() };
}

const STOP_WEIGHTS: [StopReason, number, [number, number]][] = [
  ['warp-break', 0.36, [40, 110]],
  ['weft-break', 0.32, [14, 40]],
  ['no-operator', 0.1, [30, 90]],
  ['air-pressure', 0.08, [25, 70]],
  ['mechanical', 0.09, [80, 180]],
  ['electrical', 0.05, [60, 140]],
];

interface SimLoom {
  info: LoomInfo;
  rng: () => number;
  live: LoomLive;
  runSec: number;
  elapsedSec: number;
  stopUntil: number;
  beamLengthM: number;
  mpsTarget: number; // meters/second at target rpm
  pressureDrift: number;
  baseEff: number;
}

function pickStop(r: number): [StopReason, [number, number]] {
  let acc = 0;
  for (const [reason, w, dur] of STOP_WEIGHTS) {
    acc += w;
    if (r <= acc) return [reason, dur];
  }
  return ['warp-break', [40, 110]];
}

function mps(rpm: number, ppcm: number) {
  return rpm / 60 / ppcm / 100;
}

export function createSimulatedSource(looms: LoomInfo[]): FactoryDataSource {
  const now0 = Date.now();
  const { shift: shift0, start: shiftStart0 } = currentShift(now0);
  let shiftStart = shiftStart0;
  let shiftId = shift0;
  // two looms start offline (no reading from the machine), like a real shed
  const maintenanceIds = new Set(looms.filter((_, i) => i === 0 || i === 12).map((l) => l.id));

  const sims: SimLoom[] = looms.map((info, idx) => {
    const rng = mulberry32(hashString(info.id));
    const baseEff = 0.78 + rng() * 0.16;
    const elapsedSec = Math.max(60, (now0 - shiftStart) / 1000);
    const runSec = elapsedSec * baseEff;
    const mpsT = mps(info.targetRpm, info.picksPerCm);
    const beamLengthM = 6000 + Math.round(rng() * 4000);
    // machine 008 starts close to beam-out so the 'beam running out' alert has something to show
    const beamLevel = idx === 7 ? 140 / beamLengthM : 0.06 + rng() * 0.9;
    const isMaint = maintenanceIds.has(info.id);
    const prevA = Math.round(mpsT * SHIFT_LEN_S * (0.76 + rng() * 0.16));
    const prevB = Math.round(mpsT * SHIFT_LEN_S * (0.76 + rng() * 0.16));
    const prevC = Math.round(mpsT * SHIFT_LEN_S * (0.72 + rng() * 0.16));
    const live: LoomLive = {
      id: info.id,
      status: isMaint ? 'offline' : 'running',
      stopReason: null,
      warning: isMaint ? 'No reading from the loom' : null,
      statusSince: now0 - Math.round((isMaint ? 300 + rng() * 600 : rng() * 40) * 60 * 1000),
      rpm: isMaint ? 0 : info.targetRpm,
      efficiency: isMaint ? 0 : baseEff,
      utilization24h: isMaint ? 0.41 : 0.8 + rng() * 0.13,
      picksShift: 0,
      metersShift: 0,
      targetMetersShift: 0,
      metersOnRoll: Math.round(20 + rng() * 260),
      beamLevel,
      beamMetersRemaining: Math.round(beamLevel * beamLengthM),
      beamEtaHours: null,
      downtimeMinShift: 0,
      stopsShift: Math.round((elapsedSec / 3600) * (2 + rng() * 4)),
      runningHoursTotal: Math.round((2026 - info.installedYear) * 6100 + rng() * 900),
      airPressureBar: 5.9 + rng() * 0.4,
      shiftMeters: { A: prevA, B: prevB, C: prevC },
    };
    return {
      info,
      rng,
      live,
      runSec: isMaint ? elapsedSec * 0.12 : runSec,
      elapsedSec,
      stopUntil: 0,
      beamLengthM,
      mpsTarget: mpsT,
      pressureDrift: rng() < 0.12 ? -0.0016 : 0,
      baseEff,
    };
  });

  // Start with a realistic mix: a few looms already stopped.
  sims.forEach((s) => {
    if (s.live.status === 'running' && s.rng() < 0.14) stop(s, now0);
  });

  function stop(s: SimLoom, now: number, forced?: StopReason, durS?: number) {
    let reason: StopReason;
    let range: [number, number];
    if (forced) {
      reason = forced;
      range = [durS ?? 120, durS ?? 120];
    } else {
      [reason, range] = pickStop(s.rng());
    }
    s.live.status = 'stopped';
    s.live.stopReason = reason;
    s.live.statusSince = now;
    s.live.rpm = 0;
    s.live.stopsShift += 1;
    s.stopUntil = now + (range[0] + s.rng() * (range[1] - range[0])) * 1000;
  }

  function step(now: number, dt: number) {
    const cs = currentShift(now);
    if (cs.shift !== shiftId) {
      // Shift change: archive the finished shift and reset counters.
      sims.forEach((s) => {
        s.live.shiftMeters[shiftId] = Math.round(s.live.metersShift);
        s.runSec = 0;
        s.elapsedSec = 0;
        s.live.stopsShift = 0;
      });
      shiftId = cs.shift;
      shiftStart = cs.start;
    }
    for (const s of sims) {
      const L = s.live;
      s.elapsedSec += dt;
      if (L.status === 'offline') {
        L.rpm = 0;
      } else if (L.status === 'stopped') {
        if (now >= s.stopUntil) {
          if (L.stopReason === 'beam-out') {
            L.beamLevel = 1;
            L.beamMetersRemaining = s.beamLengthM;
          }
          if (L.stopReason === 'doffing') L.metersOnRoll = 0;
          if (L.stopReason === 'air-pressure') L.airPressureBar = 6.1;
          L.status = 'running';
          L.stopReason = null;
          L.statusSince = now;
        }
      } else {
        // running or warning
        s.runSec += dt;
        const jitter = (s.rng() - 0.5) * 14;
        L.rpm = Math.round(clamp(s.info.targetRpm * 0.985 + jitter, 0, 1200));
        const m = mps(L.rpm, s.info.picksPerCm) * dt;
        L.metersOnRoll += m;
        L.beamMetersRemaining = Math.max(0, L.beamMetersRemaining - m * 1.07);
        L.beamLevel = L.beamMetersRemaining / s.beamLengthM;
        L.airPressureBar = clamp(L.airPressureBar + s.pressureDrift * dt + (s.rng() - 0.5) * 0.004, 4.9, 6.4);

        if (L.beamMetersRemaining <= 1) stop(s, now, 'beam-out', 150);
        else if (L.metersOnRoll >= 320) stop(s, now, 'doffing', 70);
        else if (L.airPressureBar <= 5.0) stop(s, now, 'air-pressure', 45);
        else if (s.rng() < dt / 260) stop(s, now);
      }

      // warnings (only for looms that are weaving)
      if (L.status === 'running' || L.status === 'warning') {
        let warning: string | null = null;
        const eta = L.beamMetersRemaining / Math.max(1e-6, mps(s.info.targetRpm, s.info.picksPerCm) * 0.85 * 1.07) / 3600;
        if (L.beamLevel < 0.07) warning = `Beam low — ${eta.toFixed(1)} h to beam-out`;
        else if (L.airPressureBar < 5.45) warning = `Air pressure drifting · ${L.airPressureBar.toFixed(2)} bar`;
        else if (L.efficiency < 0.74 && s.elapsedSec > 1800) warning = `Efficiency below 74% this shift`;
        L.warning = warning;
        const next = warning ? 'warning' : 'running';
        if (L.status !== next) {
          L.status = next;
          L.statusSince = now;
        }
      } else if (L.status === 'stopped') {
        L.warning = null;
      }

      const elapsed = Math.max(1, s.elapsedSec);
      L.efficiency = clamp(s.runSec / elapsed, 0, 1);
      L.metersShift = s.runSec * mps(s.info.targetRpm * 0.985, s.info.picksPerCm);
      L.picksShift = Math.round(s.runSec * (s.info.targetRpm * 0.985) / 60);
      L.targetMetersShift = elapsed * s.mpsTarget * s.info.targetEfficiency;
      L.downtimeMinShift = (elapsed - s.runSec) / 60;
      L.shiftMeters[shiftId] = Math.round(L.metersShift);
      const pace = mps(s.info.targetRpm, s.info.picksPerCm) * Math.max(0.5, L.efficiency) * 1.07;
      L.beamEtaHours = L.status === 'offline' ? null : L.beamMetersRemaining / pace / 3600;
    }
  }

  function snapshot(now: number): FactorySnapshot {
    const looms: Record<string, LoomLive> = {};
    const totals: FactoryTotals = {
      running: 0, warning: 0, stopped: 0, offline: 0,
      efficiency: 0, avgRpm: 0, metersShift: 0, targetMetersShift: 0, picksShift: 0, downtimeMinShift: 0,
    };
    let effN = 0;
    let rpmN = 0;
    for (const s of sims) {
      const L = s.live;
      looms[L.id] = { ...L, shiftMeters: { ...L.shiftMeters } };
      totals[L.status] += 1;
      if (L.status !== 'offline') {
        totals.efficiency += L.efficiency;
        effN++;
      }
      if (L.rpm > 0) {
        totals.avgRpm += L.rpm;
        rpmN++;
      }
      totals.metersShift += L.metersShift;
      totals.targetMetersShift += L.targetMetersShift;
      totals.picksShift += L.picksShift;
      totals.downtimeMinShift += L.downtimeMinShift;
    }
    totals.efficiency = effN ? totals.efficiency / effN : 0;
    totals.avgRpm = rpmN ? totals.avgRpm / rpmN : 0;
    return {
      ts: now,
      shift: shiftId,
      shiftProgress: clamp((now - shiftStart) / (SHIFT_LEN_S * 1000), 0, 1),
      looms,
      totals,
    };
  }

  step(now0, 0);
  const listeners = new Set<(s: FactorySnapshot) => void>();
  let timer: ReturnType<typeof setInterval> | null = null;
  let last = now0;
  let latest = snapshot(now0);

  function ensureTimer() {
    if (timer || typeof window === 'undefined') return;
    timer = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(5, (now - last) / 1000);
      last = now;
      step(now, dt);
      latest = snapshot(now);
      listeners.forEach((l) => l(latest));
    }, 1000);
  }

  return {
    kind: 'simulated',
    label: 'Simulated feed',
    getLooms: () => looms,
    subscribe(listener) {
      listeners.add(listener);
      listener(latest);
      ensureTimer();
      return () => {
        listeners.delete(listener);
        if (!listeners.size && timer) {
          clearInterval(timer);
          timer = null;
        }
      };
    },
    async getLoomHistory(id) {
      const sim = sims.find((s) => s.info.id === id);
      if (!sim) throw new Error(`Unknown loom ${id}`);
      return buildLoomHistory(sim, Date.now());
    },
    async getFactoryHistory() {
      return buildFactoryHistory(sims, Date.now());
    },
  };
}

function hourStart(t: number) {
  const d = new Date(t);
  d.setMinutes(0, 0, 0);
  return d.getTime();
}

function buildLoomHistory(s: SimLoom, now: number): LoomHistory {
  const rng = mulberry32(hashString(s.info.id + ':h:' + Math.floor(now / 3_600_000)));
  const h0 = hourStart(now) - 23 * 3_600_000;
  const hourly = Array.from({ length: 24 }, (_, i) => {
    const dip = rng() < 0.12 ? 0.2 + rng() * 0.25 : 0;
    const eff = clamp(s.baseEff + (rng() - 0.5) * 0.1 - dip, 0.35, 0.97);
    const rpm = Math.round(s.info.targetRpm * (0.975 + rng() * 0.02));
    return {
      t: h0 + i * 3_600_000,
      efficiency: eff,
      rpm,
      meters: mps(rpm, s.info.picksPerCm) * 3600 * eff,
    };
  });
  const stops = Array.from({ length: 9 + Math.floor(rng() * 8) }, () => {
    const [reason, [a, b]] = pickStop(rng());
    return { t: h0 + rng() * 24 * 3_600_000, reason, durationMin: ((a + rng() * (b - a)) / 60) * 4 };
  }).sort((x, y) => x.t - y.t);
  const day = 86_400_000;
  const overdue = rng() < 0.3;
  const maintenance = [
    { task: 'Reed & heald frame cleaning', due: now - (3 + Math.floor(rng() * 4)) * day, state: 'done' as const },
    { task: 'Main nozzle valve inspection', due: now + (1 + Math.floor(rng() * 3)) * day, state: 'due' as const },
    {
      task: 'Sley bearing lubrication',
      due: now + (overdue ? -2 : 6) * day,
      state: overdue ? ('overdue' as const) : ('scheduled' as const),
      note: overdue ? 'Vibration index trending up' : undefined,
    },
    { task: 'Warp stop-motion calibration', due: now + 12 * day, state: 'scheduled' as const },
  ];
  const comp = ['Main drive', 'Sley & beat-up', 'Shedding', 'Air system', 'Let-off', 'Take-up', 'Electronics'];
  const health = comp.map((component) => {
    const score = Math.round(clamp(70 + rng() * 30 - (component === 'Sley & beat-up' && overdue ? 22 : 0), 40, 99));
    const r = rng();
    return { component, score, trend: (r < 0.2 ? 'down' : r < 0.75 ? 'flat' : 'up') as 'up' | 'flat' | 'down' };
  });
  return { id: s.info.id, hourly, stops, maintenance, health };
}

function buildFactoryHistory(sims: SimLoom[], now: number): FactoryHistory {
  const rng = mulberry32(hashString('plant:' + Math.floor(now / 86_400_000)));
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const totalTarget = sims.reduce((a, s) => a + s.mpsTarget * 86400 * s.info.targetEfficiency, 0);
  const daily = Array.from({ length: 14 }, (_, i) => {
    const eff = clamp(0.8 + (rng() - 0.5) * 0.08 + i * 0.002, 0.7, 0.93);
    return {
      t: dayStart.getTime() - (13 - i) * 86_400_000,
      efficiency: eff,
      meters: (totalTarget / 0.88) * eff,
      target: totalTarget,
    };
  });
  const hourlyByLoom: Record<string, number[]> = {};
  sims.forEach((s) => {
    const r = mulberry32(hashString(s.info.id + ':hm:' + Math.floor(now / 3_600_000)));
    hourlyByLoom[s.info.id] = Array.from({ length: 12 }, () => {
      if (s.live.status === 'offline') return r() * 0.15;
      const dip = r() < 0.1 ? 0.25 + r() * 0.3 : 0;
      return clamp(s.baseEff + (r() - 0.5) * 0.12 - dip, 0.2, 0.98);
    });
  });
  const reasons: StopReason[] = ['warp-break', 'weft-break', 'no-operator', 'mechanical', 'air-pressure', 'beam-out', 'doffing', 'electrical'];
  const stopPareto = reasons
    .map((reason, i) => ({
      reason,
      minutes: Math.round((420 / (i + 1.2)) * (0.85 + rng() * 0.3)),
      count: Math.round((140 / (i + 1)) * (0.8 + rng() * 0.4)),
    }))
    .sort((a, b) => b.minutes - a.minutes);
  const target = sims.reduce((a, s) => a + s.mpsTarget * SHIFT_LEN_S * s.info.targetEfficiency, 0);
  const shiftReport = (['A', 'B', 'C'] as ShiftId[]).map((shift) => {
    const meters = sims.reduce((a, s) => a + s.live.shiftMeters[shift], 0);
    return { shift, meters, target, efficiency: clamp((meters / target) * 0.88, 0, 1) };
  });
  const h0 = hourStart(now) - 23 * 3_600_000;
  const hourTarget = sims.reduce((a, s) => a + s.mpsTarget * 3600 * s.info.targetEfficiency, 0);
  const hourly = Array.from({ length: 24 }, (_, i) => {
    const hr = new Date(h0 + i * 3_600_000).getHours();
    const changeover = hr === 6 || hr === 14 || hr === 22 ? 0.07 : 0;
    const eff = clamp(0.84 + (rng() - 0.5) * 0.07 - changeover - (rng() < 0.08 ? 0.08 : 0), 0.6, 0.94);
    return { t: h0 + i * 3_600_000, efficiency: eff, meters: (hourTarget / 0.88) * eff, target: hourTarget };
  });
  return { daily, hourly, hourlyByLoom, stopPareto, shiftReport };
}
