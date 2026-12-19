import type { LoomInfo } from './data/types';

/** World-space placement of the weaving shed. Units are metres. */
export const AISLE_HALF = 2.3; // half-width of the central aisle
export const LOOM_PITCH = 4.0; // centre-to-centre along a line
export const LINE_GAP = 1.7; // weaver alley between lines
export const LOOM_BACK = 1.3; // local -x extent (warp beam side)
export const LOOM_FRONT = 0.95; // local +x extent (cloth side)
export const FIRST_SLOT_Z = 7;

export interface LoomPlacement {
  x: number;
  z: number;
  rotY: number; // looms face the aisle
  /** world position of the loom controller TMS reads from */
  node: [number, number, number];
  /** world position of the front-centre (operator side) */
  front: [number, number, number];
}

export function placeLoom(info: Pick<LoomInfo, 'hall' | 'line' | 'slot'>): LoomPlacement {
  const side = info.hall === 'A' ? -1 : 1;
  const depth = LOOM_BACK + LOOM_FRONT;
  const cx = side * (AISLE_HALF + LOOM_FRONT + info.line * (depth + LINE_GAP));
  const z = FIRST_SLOT_Z - info.slot * LOOM_PITCH;
  const rotY = side < 0 ? 0 : Math.PI;
  const dir = -side; // local +x in world
  return {
    x: cx,
    z,
    rotY,
    node: loomToWorld({ x: cx, z, rotY }, NODE_LOCAL),
    front: [cx + dir * LOOM_FRONT, 0, z],
  };
}

export const HALL = {
  length: 34,
  width: 34,
  height: 7.2,
  zMin: -18,
  zMax: 16,
  gateway: [0, 0, -12.6] as [number, number, number],
};

/** The loom's own controller (HMI) — TMS reads the loom's counters from here. */
export const NODE_LOCAL: [number, number, number] = [0.95, 1.12, 1.62];

export function loomToWorld(p: { x: number; z: number; rotY: number }, local: [number, number, number]): [number, number, number] {
  const c = Math.cos(p.rotY);
  const s = Math.sin(p.rotY);
  // rotation about Y: x' = x c + z s ; z' = -x s + z c
  return [p.x + local[0] * c + local[2] * s, local[1], p.z - local[0] * s + local[2] * c];
}
