'use client';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFactory } from '@/lib/store';
import { placeLoom } from '@/lib/layout';
import { ANCHORS, BEAM_R, ROLL_R, buildLoomParts, createMaterials, mat4, ribbon, type PartSpec } from './loomModel';
import { mulberry32 } from '@/lib/data/random';

const tmpM = new THREE.Matrix4();
const tmpA = new THREE.Matrix4();
const tmpB = new THREE.Matrix4();
const tmpC = new THREE.Color();
const pivot = ANCHORS.sleyPivot;
const toPivot = new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z);
const fromPivot = new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z);
const feedStart = new THREE.Vector3(0.84, 0.76, 0);

const LAMP = {
  'lamp-blue': new THREE.Color('#4b8dff'),
  'lamp-green': new THREE.Color('#2bff6e'),
  'lamp-amber': new THREE.Color('#ffb300'),
  'lamp-red': new THREE.Color('#ff2a2a'),
};

interface LoomMotion {
  phase: number;
  speed: number;
  beamAngle: number;
  rollAngle: number;
  scroll: number;
  beamR: number;
  rollR: number;
}

export function LoomFleet({ shadows, premium }: { shadows: boolean; premium: boolean }) {
  const looms = useFactory((s) => s.looms);
  const materials = useMemo(() => createMaterials(premium), [premium]);
  const parts = useMemo(() => {
    const list = buildLoomParts(materials, { shadows });
    // give scrolling parts their own geometry so the per-instance attribute is not shared
    return list.map((p) => (p.scroll ? { ...p, geometry: p.geometry.clone() } : p));
  }, [materials, shadows]);
  const placements = useMemo(() => looms.map(placeLoom), [looms]);
  const worlds = useMemo(() => placements.map((p) => mat4([p.x, 0, p.z], [0, p.rotY, 0])), [placements]);
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]);
  const hit = useRef<THREE.InstancedMesh>(null);
  const motion = useRef<LoomMotion[]>([]);
  const n = looms.length;

  useEffect(() => {
    const rng = mulberry32(99);
    motion.current = looms.map(() => ({ phase: rng() * 10, speed: 0, beamAngle: 0, rollAngle: 0, scroll: rng(), beamR: 0.25, rollR: 0.15 }));
  }, [looms]);

  useLayoutEffect(() => {
    parts.forEach((part, pi) => {
      const mesh = meshes.current[pi];
      if (!mesh) return;
      for (let i = 0; i < n; i++) {
        tmpM.multiplyMatrices(worlds[i], part.local);
        mesh.setMatrixAt(i, tmpM);
        if (part.color) {
          if (part.color === 'fabric') tmpC.set(looms[i].fabricColor);
          else tmpC.setRGB(1, 1, 1);
          mesh.setColorAt(i, tmpC);
        }
      }
      if (part.scroll) {
        part.geometry.setAttribute('aScroll', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      if (mesh.boundingSphere) mesh.boundingSphere.radius += 1.5; // room for animated parts
    });
    if (hit.current) {
      for (let i = 0; i < n; i++) {
        tmpM.multiplyMatrices(worlds[i], mat4([-0.18, 1.0, 0], [0, 0, 0], [2.3, 2.0, 3.6]));
        hit.current.setMatrixAt(i, tmpM);
      }
      hit.current.instanceMatrix.needsUpdate = true;
      hit.current.computeBoundingSphere();
    }
  }, [parts, worlds, n, looms]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    const { snapshot, reducedMotion } = useFactory.getState();
    const motionScale = reducedMotion ? 0.25 : 1;
    const ms = motion.current;
    if (ms.length !== n) return;

    for (let i = 0; i < n; i++) {
      const info = looms[i];
      const L = snapshot?.looms[info.id];
      const running = !!L && (L.status === 'running' || L.status === 'warning');
      const m = ms[i];
      m.speed = THREE.MathUtils.damp(m.speed, running ? 1 : 0, running ? 2.2 : 5, dt);
      const hz = (info.targetRpm / 60 / 5) * motionScale;
      m.phase += dt * Math.PI * 2 * hz * m.speed;
      m.scroll += dt * 0.045 * m.speed * motionScale;
      m.beamAngle -= dt * 0.18 * m.speed * motionScale;
      m.rollAngle -= dt * 0.55 * m.speed * motionScale;
      const level = L ? L.beamLevel : 0.5;
      m.beamR = THREE.MathUtils.damp(m.beamR, BEAM_R.min + (BEAM_R.max - BEAM_R.min) * level, 3, dt);
      const roll = L ? Math.min(1, L.metersOnRoll / 320) : 0.4;
      m.rollR = THREE.MathUtils.damp(m.rollR, Math.sqrt(ROLL_R.min ** 2 + (ROLL_R.max ** 2 - ROLL_R.min ** 2) * roll), 3, dt);
    }

    parts.forEach((part, pi) => {
      const mesh = meshes.current[pi];
      if (!mesh) return;
      if (part.anim) animatePart(mesh, part, ms, worlds);
      if (part.scroll) {
        const attr = part.geometry.getAttribute('aScroll') as THREE.InstancedBufferAttribute;
        for (let i = 0; i < n; i++) attr.setX(i, ms[i].scroll);
        attr.needsUpdate = true;
      }
      if (part.color && part.color !== 'fabric') {
        for (let i = 0; i < n; i++) {
          const L = snapshot?.looms[looms[i].id];
          colorFor(part.color, L?.status ?? 'running', t, i, tmpC);
          mesh.setColorAt(i, tmpC);
        }
        mesh.instanceColor!.needsUpdate = true;
      }
    });
  });

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const id = looms[e.instanceId]?.id ?? null;
    if (useFactory.getState().hoveredId !== id) useFactory.getState().hover(id);
    document.body.dataset.cursor = 'loom';
  };
  const onOut = () => {
    useFactory.getState().hover(null);
    delete document.body.dataset.cursor;
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined || e.delta > 6) return;
    useFactory.getState().select(looms[e.instanceId].id);
  };

  if (!n) return null;
  return (
    <group>
      {parts.map((part, pi) => (
        <instancedMesh
          key={part.key + n}
          ref={(m) => {
            meshes.current[pi] = m;
          }}
          args={[part.geometry, part.material, n]}
          castShadow={!!part.castShadow}
          receiveShadow={shadows && part.key.startsWith('static')}
          frustumCulled
          raycast={() => null}
          renderOrder={part.key === 'shadow' ? -1 : part.key.startsWith('warp') ? 2 : 0}
        />
      ))}
      <instancedMesh
        ref={hit}
        args={[undefined, undefined, n]}
        onPointerMove={onMove}
        onPointerOut={onOut}
        onClick={onClick}
        visible
      >
        <boxGeometry />
        <meshBasicMaterial colorWrite={false} depthWrite={false} transparent opacity={0} />
      </instancedMesh>
    </group>
  );
}

function animatePart(mesh: THREE.InstancedMesh, part: PartSpec, ms: LoomMotion[], worlds: THREE.Matrix4[]) {
  const a = part.anim!;
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    switch (a.type) {
      case 'heald': {
        const dy = 0.04 * Math.sin(m.phase + (a.index % 2) * Math.PI) * Math.min(1, m.speed * 1.5);
        tmpA.makeTranslation(0, dy, 0).multiply(part.local);
        break;
      }
      case 'sley': {
        const beat = Math.pow(0.5 + 0.5 * Math.sin(m.phase * 2), 4);
        const ang = -0.1 * beat * m.speed;
        tmpA.copy(toPivot).multiply(tmpB.makeRotationZ(ang)).multiply(fromPivot).multiply(part.local);
        break;
      }
      case 'beamYarn': {
        const r = m.beamR;
        tmpA.compose(ANCHORS.beam, quatZ(m.beamAngle), new THREE.Vector3(r, r, 1));
        break;
      }
      case 'clothRoll': {
        const r = m.rollR;
        tmpA.compose(ANCHORS.roll, quatZ(m.rollAngle), new THREE.Vector3(r, r, 1));
        break;
      }
      case 'clothFront': {
        const dir = new THREE.Vector3().subVectors(feedStart, ANCHORS.roll).normalize();
        const end = ANCHORS.roll.clone().addScaledVector(dir, m.rollR + 0.004);
        tmpA.copy(ribbon(feedStart, end, 2 * 1.38 - 0.1));
        break;
      }
      default:
        tmpA.copy(part.local);
    }
    tmpM.multiplyMatrices(worlds[i], tmpA);
    mesh.setMatrixAt(i, tmpM);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

const _q = new THREE.Quaternion();
const _z = new THREE.Vector3(0, 0, 1);
function quatZ(a: number) {
  return _q.setFromAxisAngle(_z, a);
}

function colorFor(role: string, status: string, t: number, i: number, out: THREE.Color) {
  const blink = 0.5 + 0.5 * Math.sin(t * 6.5);
  const on = (c: THREE.Color, k: number) => out.copy(c).multiplyScalar(k);
  switch (role) {
    case 'lamp-green':
      return status === 'running' ? on(LAMP['lamp-green'], 3.2) : on(LAMP['lamp-green'], 0.08);
    case 'lamp-amber':
      return status === 'warning' ? on(LAMP['lamp-amber'], 0.4 + 3.4 * blink) : on(LAMP['lamp-amber'], 0.08);
    case 'lamp-red':
      return status === 'stopped' ? on(LAMP['lamp-red'], 3.6) : on(LAMP['lamp-red'], 0.08);
    case 'lamp-blue':
      return on(LAMP['lamp-blue'], 0.08);
    case 'hmi':
      if (status === 'stopped') return out.setRGB(1.25, 0.55, 0.55);
      if (status === 'offline') return out.setRGB(0.12, 0.13, 0.15);
      if (status === 'warning') return out.setRGB(1.25, 1.0, 0.55);
      return out.setRGB(1.05, 1.1, 1.2);
    case 'node': {
      const k = 1.4 + Math.sin(t * 2.4 + i * 0.7) * 1.1;
      return out.setRGB(0.2 * k, 0.82 * k, 1.0 * k);
    }
    default:
      return out.setRGB(1, 1, 1);
  }
}
