import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { combTexture, fabricTexture, hmiTexture, softBlobTexture, warpTexture, yarnTexture } from './textures';

/**
 * Procedural air-jet loom.
 *
 * Local frame: +x = front (weaver / cloth side), -x = back (warp beam),
 * y = up, z = across the reed width. All units in metres.
 *
 * Static parts sharing a material are merged into ONE geometry, then the
 * whole fleet is drawn with InstancedMesh — the entire shed costs ~30 draw calls.
 */

export type AnimKind =
  | { type: 'heald'; index: number }
  | { type: 'sley' }
  | { type: 'beamYarn' }
  | { type: 'clothRoll' }
  | { type: 'clothFront' }
  | { type: 'spin'; axis: 'z' };

export type ColorRole = 'fabric' | 'lamp-blue' | 'lamp-green' | 'lamp-amber' | 'lamp-red' | 'hmi' | 'node';

export interface PartSpec {
  key: string;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  local: THREE.Matrix4;
  anim?: AnimKind;
  color?: ColorRole;
  scroll?: boolean;
  castShadow?: boolean;
}

/** Geometry anchor points other systems need (callouts, physics of the cloth path). */
export const ANCHORS = {
  beam: new THREE.Vector3(-1.0, 0.52, 0),
  backRoller: new THREE.Vector3(-0.72, 1.24, 0),
  healdTop: new THREE.Vector3(0.0, 1.19, 0),
  healdBottom: new THREE.Vector3(0.0, 1.03, 0),
  fell: new THREE.Vector3(0.42, 1.08, 0),
  breast: new THREE.Vector3(0.8, 1.1, 0),
  takeUp: new THREE.Vector3(0.78, 0.8, 0),
  roll: new THREE.Vector3(0.56, 0.32, 0),
  sleyPivot: new THREE.Vector3(0.28, 0.42, 0),
  hmi: new THREE.Vector3(0.93, 1.1, 1.62),
  tower: new THREE.Vector3(0.62, 1.9, 1.66),
  accumulator: new THREE.Vector3(0.02, 1.56, -1.74),
  nozzle: new THREE.Vector3(0.42, 1.08, -1.42),
};

export const BEAM_R = { core: 0.085, min: 0.11, max: 0.36 };
export const ROLL_R = { min: 0.07, max: 0.25 };
export const HALF_W = 1.38; // half reed/beam width


const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function mat4(
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  scl: [number, number, number] = [1, 1, 1],
) {
  return new THREE.Matrix4().compose(v(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), v(...scl));
}

/** Unit plane in XZ (normal +Y), length along X, width along Z. */
const unitPlane = () => new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2);

/** Matrix that maps the unit plane onto a ribbon from p1→p2 (in XY), spanning `width` in Z. */
export function ribbon(p1: THREE.Vector3, p2: THREE.Vector3, width: number, zOff = 0) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  return mat4([(p1.x + p2.x) / 2, (p1.y + p2.y) / 2, zOff], [0, 0, Math.atan2(dy, dx)], [len, 1, width]);
}

/** Cylinder whose axis is Z. */
const zCyl = (rt: number, rb: number, h: number, seg = 28) =>
  new THREE.CylinderGeometry(rt, rb, h, seg, 1).rotateX(Math.PI / 2);

function frameProfile() {
  const s = new THREE.Shape();
  s.moveTo(-0.62, 0);
  s.lineTo(0.78, 0);
  s.lineTo(0.78, 0.2);
  s.lineTo(0.66, 0.3);
  s.lineTo(0.66, 0.96);
  s.lineTo(0.84, 1.04);
  s.lineTo(0.84, 1.16);
  s.lineTo(0.3, 1.3);
  s.lineTo(-0.42, 1.3);
  s.lineTo(-0.62, 1.1);
  s.lineTo(-0.62, 0);
  // lightening window cast into the frame
  const hole = new THREE.Path();
  hole.moveTo(-0.38, 0.32);
  hole.lineTo(0.38, 0.32);
  hole.lineTo(0.38, 0.8);
  hole.lineTo(-0.38, 0.8);
  hole.lineTo(-0.38, 0.32);
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
  g.translate(0, 0, -0.065);
  return g;
}

export interface LoomMaterials {
  frame: THREE.MeshStandardMaterial;
  cover: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  orange: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  graphite: THREE.MeshStandardMaterial;
  yarn: THREE.MeshStandardMaterial;
  fabricTop: THREE.MeshStandardMaterial;
  fabricFront: THREE.MeshStandardMaterial;
  fabricRoll: THREE.MeshStandardMaterial;
  warp: THREE.MeshStandardMaterial;
  comb: THREE.MeshStandardMaterial;
  lamp: THREE.MeshBasicMaterial;
  hmi: THREE.MeshBasicMaterial;
  shadow: THREE.MeshBasicMaterial;
}

function withScroll<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aScroll;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv.x -= aScroll;\n#endif');
  };
  m.customProgramCacheKey = () => 'scroll';
  return m;
}

export function createMaterials(premium: boolean): LoomMaterials {
  const Std = THREE.MeshStandardMaterial;
  const cover = premium
    ? new THREE.MeshPhysicalMaterial({ color: '#1d5cc8', roughness: 0.3, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.25 })
    : new Std({ color: '#1d5cc8', roughness: 0.32, metalness: 0.05 });
  const fab = (repeat: [number, number]) => {
    const t = fabricTexture().clone();
    t.repeat.set(...repeat);
    t.needsUpdate = true;
    return t;
  };
  return {
    frame: new Std({ color: '#e4e8e9', roughness: 0.38, metalness: 0.08 }),
    cover,
    steel: new Std({ color: '#4a5058', roughness: 0.45, metalness: 0.65 }),
    chrome: new Std({ color: '#d8dde2', roughness: 0.16, metalness: 1 }),
    rubber: new Std({ color: '#1b1e22', roughness: 0.8, metalness: 0.1 }),
    orange: new Std({ color: '#f07b1d', roughness: 0.35, metalness: 0.1 }),
    red: new Std({ color: '#d4202a', roughness: 0.3, metalness: 0.05 }),
    graphite: new Std({ color: '#171b21', roughness: 0.28, metalness: 0.4 }),
    yarn: new Std({ color: '#ffffff', map: yarnTexture(), roughness: 0.92 }),
    fabricTop: withScroll(new Std({ color: '#ffffff', map: fab([2, 16]), roughness: 0.85 })),
    fabricFront: withScroll(new Std({ color: '#ffffff', map: fab([4, 16]), roughness: 0.85, side: THREE.DoubleSide })),
    fabricRoll: new Std({ color: '#ffffff', map: fab([8, 16]), roughness: 0.82 }),
    warp: new Std({ color: '#ffffff', map: warpTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 }),
    comb: new Std({ color: '#ffffff', map: combTexture(), roughness: 0.35, metalness: 0.55 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    hmi: new THREE.MeshBasicMaterial({ color: '#ffffff', map: hmiTexture(), toneMapped: false }),
    shadow: new THREE.MeshBasicMaterial({
      color: '#000000',
      alphaMap: softBlobTexture(true),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  };
}

type StaticPiece = { g: THREE.BufferGeometry; m: THREE.Matrix4 };

function merge(pieces: StaticPiece[]) {
  const geos = pieces.map(({ g, m }) => {
    const c = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
    // keep a common attribute set so geometries merge cleanly
    for (const name of Object.keys(c.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) c.deleteAttribute(name);
    }
    return c;
  });
  const merged = mergeGeometries(geos, false)!;
  merged.computeBoundingSphere();
  return merged;
}

export function buildLoomParts(M: LoomMaterials, opts: { shadows: boolean }): PartSpec[] {
  const I = new THREE.Matrix4();
  const parts: PartSpec[] = [];
  const statics: Record<string, StaticPiece[]> = {};
  const add = (mat: keyof LoomMaterials, g: THREE.BufferGeometry, m: THREE.Matrix4) => (statics[mat] ||= []).push({ g, m });

  const W = HALF_W;
  const FZ = 1.5; // side frame z

  // ── Cast side frames ─────────────────────────────────────────────
  const frame = frameProfile();
  add('frame', frame, mat4([0, 0, -FZ]));
  add('frame', frame, mat4([0, 0, FZ]));
  // foot plates
  const foot = new THREE.BoxGeometry(1.5, 0.05, 0.3);
  add('steel', foot, mat4([0.08, 0.025, -FZ]));
  add('steel', foot, mat4([0.08, 0.025, FZ]));
  // side drive covers (big rounded guards, the "face" of the loom)
  add('frame', new RoundedBoxGeometry(0.98, 0.78, 0.14, 3, 0.05), mat4([0.08, 0.66, FZ + 0.13]));
  add('cover', new RoundedBoxGeometry(0.98, 0.12, 0.15, 3, 0.04), mat4([0.08, 1.1, FZ + 0.13]));
  add('frame', new RoundedBoxGeometry(0.7, 0.62, 0.1, 3, 0.04), mat4([0.0, 0.6, -FZ - 0.1]));

  // ── Cross members ────────────────────────────────────────────────
  add('steel', new THREE.BoxGeometry(0.16, 0.2, 2 * FZ), mat4([-0.45, 0.98, 0]));
  add('steel', new THREE.BoxGeometry(0.2, 0.14, 2 * FZ), mat4([0.1, 0.16, 0]));
  // top blue rail – the iconic cover over the shedding motion
  add('cover', new RoundedBoxGeometry(0.62, 0.16, 2 * FZ + 0.2, 4, 0.05), mat4([0.02, 1.38, 0]));
  add('frame', new RoundedBoxGeometry(0.5, 0.04, 2 * FZ + 0.12, 2, 0.015), mat4([0.02, 1.47, 0]));

  // ── Let-off: warp beam brackets, barrel, flanges ─────────────────
  const bracket = new THREE.BoxGeometry(0.52, 0.12, 0.12);
  add('steel', bracket, mat4([-0.82, ANCHORS.beam.y, -FZ]));
  add('steel', bracket, mat4([-0.82, ANCHORS.beam.y, FZ]));
  add('chrome', zCyl(0.05, 0.05, 2 * FZ + 0.1, 20), mat4([ANCHORS.beam.x, ANCHORS.beam.y, 0]));
  const flange = zCyl(0.4, 0.4, 0.025, 48);
  add('steel', flange, mat4([ANCHORS.beam.x, ANCHORS.beam.y, -W - 0.02]));
  add('steel', flange, mat4([ANCHORS.beam.x, ANCHORS.beam.y, W + 0.02]));
  // back rest roller + lease rods
  add('chrome', zCyl(0.05, 0.05, 2 * FZ, 24), mat4([ANCHORS.backRoller.x, ANCHORS.backRoller.y - 0.05, 0]));
  add('chrome', zCyl(0.012, 0.012, 2 * W, 8), mat4([-0.42, 1.21, 0]));
  add('chrome', zCyl(0.012, 0.012, 2 * W, 8), mat4([-0.3, 1.17, 0]));
  // drop-wire stop motion bars
  add('steel', new THREE.BoxGeometry(0.2, 0.03, 2 * W), mat4([-0.2, 1.12, 0]));

  // ── Front: breast beam, take-up / emery roller, cloth roll cradle ─
  add('chrome', new THREE.BoxGeometry(0.09, 0.06, 2 * FZ), mat4([ANCHORS.breast.x, ANCHORS.breast.y - 0.04, 0]));
  add('rubber', zCyl(0.065, 0.065, 2 * W + 0.05, 24), mat4([ANCHORS.takeUp.x, ANCHORS.takeUp.y, 0]));
  add('chrome', zCyl(0.028, 0.028, 2 * FZ + 0.08, 14), mat4([ANCHORS.roll.x, ANCHORS.roll.y, 0]));
  const cradle = new THREE.BoxGeometry(0.16, 0.24, 0.05);
  add('steel', cradle, mat4([ANCHORS.roll.x, ANCHORS.roll.y - 0.1, -FZ + 0.1]));
  add('steel', cradle, mat4([ANCHORS.roll.x, ANCHORS.roll.y - 0.1, FZ - 0.1]));
  // temple bars at the fell
  add('steel', new THREE.BoxGeometry(0.05, 0.03, 0.22), mat4([0.48, 1.1, -W + 0.1]));
  add('steel', new THREE.BoxGeometry(0.05, 0.03, 0.22), mat4([0.48, 1.1, W - 0.1]));

  // ── Main motor & drive ───────────────────────────────────────────
  add('cover', zCyl(0.15, 0.15, 0.36, 32), mat4([0.1, 0.32, FZ + 0.42]));
  add('steel', zCyl(0.1, 0.1, 0.06, 24), mat4([0.1, 0.32, FZ + 0.62]));
  add('steel', new THREE.BoxGeometry(0.34, 0.08, 0.36), mat4([0.1, 0.12, FZ + 0.42]));

  // ── Control box with HMI and e-stop (operator corner) ────────────
  add('cover', new RoundedBoxGeometry(0.2, 0.36, 0.32, 3, 0.03), mat4([0.82, 1.06, 1.62]));
  add('red', new THREE.CylinderGeometry(0.03, 0.035, 0.04, 20), mat4([0.86, 1.26, 1.7]));
  add('orange', new THREE.CylinderGeometry(0.045, 0.045, 0.012, 20), mat4([0.86, 1.24, 1.7]));
  add('red', new THREE.CylinderGeometry(0.026, 0.03, 0.035, 18), mat4([0.86, 1.21, -1.62]));
  add('cover', new RoundedBoxGeometry(0.12, 0.1, 0.12, 2, 0.02), mat4([0.86, 1.16, -1.62]));

  // ── Weft insertion: accumulators, cones, creel ───────────────────
  const acc = ANCHORS.accumulator;
  for (const dx of [-0.11, 0.11]) {
    add('cover', new RoundedBoxGeometry(0.16, 0.18, 0.16, 3, 0.03), mat4([acc.x + dx, acc.y, acc.z]));
    add('orange', zCyl(0.078, 0.078, 0.03, 32), mat4([acc.x + dx, acc.y, acc.z - 0.095]));
    add('chrome', zCyl(0.035, 0.035, 0.03, 16), mat4([acc.x + dx, acc.y, acc.z - 0.115]));
  }
  add('steel', new THREE.BoxGeometry(0.05, 0.5, 0.05), mat4([acc.x, acc.y - 0.33, acc.z + 0.04]));
  add('chrome', new THREE.CylinderGeometry(0.008, 0.008, 0.55, 6), mat4([0.34, 1.32, -1.56], [0.4, 0, 0.9]));
  // creel post + 2 weft packages
  add('steel', new THREE.BoxGeometry(0.05, 1.1, 0.05), mat4([-0.35, 0.55, -1.95]));
  add('steel', new THREE.BoxGeometry(0.3, 0.04, 0.04), mat4([-0.25, 0.86, -1.95]));
  add('steel', new THREE.BoxGeometry(0.3, 0.04, 0.04), mat4([-0.25, 0.56, -1.95]));
  const cone = new THREE.CylinderGeometry(0.045, 0.11, 0.24, 28, 1);
  add('yarn', cone, mat4([-0.1, 0.96, -1.95], [0, 0, -Math.PI / 2.4]));
  add('yarn', cone, mat4([-0.1, 0.66, -1.95], [0, 0, -Math.PI / 2.4]));
  // main nozzle block at the reed's left end
  add('chrome', new THREE.BoxGeometry(0.08, 0.05, 0.12), mat4([ANCHORS.nozzle.x, ANCHORS.nozzle.y, ANCHORS.nozzle.z]));

  // ── Signal tower pole + cap ──────────────────────────────────────
  const t = ANCHORS.tower;
  add('chrome', new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), mat4([t.x, 1.56, t.z]));
  add('graphite', new THREE.CylinderGeometry(0.036, 0.036, 0.03, 20), mat4([t.x, t.y - 0.07 + 4 * 0.075 - 0.01, t.z]));
  add('graphite', new THREE.CylinderGeometry(0.04, 0.04, 0.04, 20), mat4([t.x, t.y - 0.12, t.z]));

  for (const [k, pieces] of Object.entries(statics)) {
    parts.push({
      key: 'static-' + k,
      geometry: merge(pieces),
      material: M[k as keyof LoomMaterials],
      local: I,
      castShadow: opts.shadows && ['frame', 'cover', 'steel'].includes(k),
    });
  }

  // ── Animated & per-instance parts ────────────────────────────────
  // Warp yarn on beam (radius follows beam level, slow rotation)
  parts.push({ key: 'beamYarn', geometry: zCyl(1, 1, 2 * W - 0.02, 48), material: M.yarn, local: mat4([ANCHORS.beam.x, ANCHORS.beam.y, 0]), anim: { type: 'beamYarn' } });

  // Warp sheet: beam → back roller → shed (upper & lower) → fell
  const top = (p: THREE.Vector3, dy = 0) => new THREE.Vector3(p.x, p.y + dy, 0);
  const plane = unitPlane();
  parts.push({ key: 'warp0', geometry: plane, material: M.warp, local: ribbon(v(-0.98, 0.84, 0), top(ANCHORS.backRoller, 0.01), 2 * W - 0.04) });
  parts.push({ key: 'warp1', geometry: plane, material: M.warp, local: ribbon(top(ANCHORS.backRoller, 0.01), ANCHORS.healdTop, 2 * W - 0.06) });
  parts.push({ key: 'warp2', geometry: plane, material: M.warp, local: ribbon(top(ANCHORS.backRoller, 0.01), ANCHORS.healdBottom, 2 * W - 0.06) });
  parts.push({ key: 'warp3', geometry: plane, material: M.warp, local: ribbon(ANCHORS.healdTop, ANCHORS.fell, 2 * W - 0.08) });
  parts.push({ key: 'warp4', geometry: plane, material: M.warp, local: ribbon(ANCHORS.healdBottom, ANCHORS.fell, 2 * W - 0.08) });

  // Heald frames (4 shafts) – alternate up/down
  const heald = new THREE.BoxGeometry(0.022, 0.46, 2 * W + 0.04);
  [-0.07, -0.025, 0.02, 0.065].forEach((x, i) =>
    parts.push({ key: 'heald' + i, geometry: heald, material: M.comb, local: mat4([x, 1.11, 0]), anim: { type: 'heald', index: i } }),
  );

  // Sley assembly (reed + sley beam + swords) rocks about the pivot
  parts.push({ key: 'reed', geometry: new THREE.BoxGeometry(0.018, 0.24, 2 * W), material: M.comb, local: mat4([0.38, 1.1, 0]), anim: { type: 'sley' } });
  parts.push({ key: 'sleyBeam', geometry: new RoundedBoxGeometry(0.1, 0.07, 2 * FZ - 0.16, 2, 0.02), material: M.steel, local: mat4([0.36, 0.95, 0]), anim: { type: 'sley' } });
  parts.push({
    key: 'swords',
    geometry: merge([
      { g: new THREE.BoxGeometry(0.06, 0.55, 0.05), m: mat4([0.32, 0.68, -FZ + 0.12], [0, 0, 0.1]) },
      { g: new THREE.BoxGeometry(0.06, 0.55, 0.05), m: mat4([0.32, 0.68, FZ - 0.12], [0, 0, 0.1]) },
      { g: new THREE.BoxGeometry(0.03, 0.04, 2 * W - 0.1), m: mat4([0.4, 1.22, 0]) },
    ]),
    material: M.steel,
    local: I,
    anim: { type: 'sley' },
  });

  // Cloth: fell → breast beam (scrolling), breast beam → roll (scrolling), roll (rotating)
  parts.push({ key: 'clothTop', geometry: plane, material: M.fabricTop, local: ribbon(ANCHORS.fell, v(ANCHORS.breast.x + 0.05, ANCHORS.breast.y + 0.005, 0), 2 * W - 0.1), color: 'fabric', scroll: true });
  parts.push({ key: 'clothDrop', geometry: plane, material: M.fabricFront, local: ribbon(v(0.852, 1.1, 0), v(0.85, 0.79, 0), 2 * W - 0.1), color: 'fabric', scroll: true });
  parts.push({ key: 'clothFront', geometry: plane, material: M.fabricFront, local: I, anim: { type: 'clothFront' }, color: 'fabric', scroll: true });
  parts.push({ key: 'clothRoll', geometry: zCyl(1, 1, 2 * W - 0.1, 48), material: M.fabricRoll, local: mat4([ANCHORS.roll.x, ANCHORS.roll.y, 0]), anim: { type: 'clothRoll' }, color: 'fabric', castShadow: opts.shadows });

  // HMI screen
  parts.push({ key: 'hmi', geometry: new THREE.PlaneGeometry(0.2, 0.15), material: M.hmi, local: mat4([ANCHORS.hmi.x, ANCHORS.hmi.y, ANCHORS.hmi.z], [0, Math.PI / 2, 0]), color: 'hmi' });

  // Signal tower segments (bottom → top: blue, green, amber, red)
  const seg = new THREE.CylinderGeometry(0.034, 0.034, 0.068, 20);
  (['lamp-blue', 'lamp-green', 'lamp-amber', 'lamp-red'] as ColorRole[]).forEach((role, i) =>
    parts.push({ key: role, geometry: seg, material: M.lamp, local: mat4([t.x, t.y - 0.07 + i * 0.075, t.z]), color: role }),
  );

  // Contact shadow
  parts.push({ key: 'shadow', geometry: unitPlane(), material: M.shadow, local: mat4([-0.12, 0.004, 0], [0, 0, 0], [2.6, 1, 4.1]) });

  return parts;
}
