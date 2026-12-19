'use client';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { AISLE_HALF, HALL, loomToWorld, placeLoom } from '@/lib/layout';
import { useFactory } from '@/lib/store';
import { STATUS_COLOR, STATUS_LABEL } from '@/lib/data/labels';
import { StatusIcon } from '@/components/ui/StatusIcon';
import { TILE, bandOf } from '@/lib/tile';

const tmpM = new THREE.Matrix4();
const tmpC = new THREE.Color();
const tmpV = new THREE.Vector3();

/* ────────────────────────────────────────────────────────────────────────
 * Data pulses — packets travelling from each TMS sensor to the gateway.
 * Colour = loom status. Purely illustrative of the data path.
 * ──────────────────────────────────────────────────────────────────────── */
export function DataPulses({ density = 2 }: { density?: number }) {
  const looms = useFactory((s) => s.looms);
  const ref = useRef<THREE.InstancedMesh>(null);
  const paths = useMemo(
    () =>
      looms.map((l) => {
        const p = placeLoom(l);
        const side = l.hall === 'A' ? -1 : 1;
        const node = new THREE.Vector3(...p.node);
        const laneX = side * (AISLE_HALF - 0.12);
        const pts = [
          node,
          new THREE.Vector3(node.x, 0.02, node.z),
          new THREE.Vector3(laneX, 0.02, node.z),
          new THREE.Vector3(laneX, 0.02, HALL.gateway[2] + 1.2),
          new THREE.Vector3(0, 0.07, HALL.gateway[2] + 0.35),
          new THREE.Vector3(0, 1.0, HALL.gateway[2] + 0.12),
          new THREE.Vector3(0, 1.1, HALL.gateway[2]),
        ];
        const lens = [0];
        for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
        return { pts, lens, total: lens[lens.length - 1], id: l.id };
      }),
    [looms],
  );
  const count = paths.length * density;
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const geo = useMemo(() => new THREE.SphereGeometry(0.035, 10, 8), []);

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) m.setColorAt(i, tmpC.set('#ffffff'));
  }, [count]);

  useFrame((s) => {
    const m = ref.current;
    if (!m) return;
    const { snapshot, section, reducedMotion } = useFactory.getState();
    const emphasis = section === 'how' || section.startsWith('box') ? 1 : section === 'hero' || section === 'explore' ? 0.6 : 0.35;
    const speed = reducedMotion ? 0 : 5.5;
    const t = s.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const path = paths[i % paths.length];
      const k = Math.floor(i / paths.length);
      const d = ((t * speed + k * (path.total / density) + (i % 7) * 3.1) % (path.total + 6)) - 0;
      if (d > path.total || snapshot?.looms[path.id]?.status === 'offline') {
        tmpM.makeScale(0, 0, 0);
        m.setMatrixAt(i, tmpM);
        continue;
      }
      let seg = 1;
      while (seg < path.lens.length - 1 && path.lens[seg] < d) seg++;
      const a = path.pts[seg - 1];
      const b = path.pts[seg];
      const f = (d - path.lens[seg - 1]) / Math.max(1e-6, path.lens[seg] - path.lens[seg - 1]);
      tmpV.lerpVectors(a, b, f);
      const sc = section.startsWith('box') ? 0.45 : 0.6 + emphasis * 0.9;
      tmpM.makeScale(sc, sc, sc).setPosition(tmpV);
      m.setMatrixAt(i, tmpM);
      const st = snapshot?.looms[path.id]?.status ?? 'running';
      const base = st === 'stopped' ? '#ff4a4a' : st === 'warning' ? '#ffb020' : '#5fe0ff';
      m.setColorAt(i, tmpC.set(base).multiplyScalar(1.2 + emphasis * 2.4));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} raycast={() => null} />;
}

/* ────────────────────────────────────────────────────────────────────────
 * Floor plates — status filter highlight in Explore, efficiency heatmap in
 * Analytics, hover/selection glow everywhere.
 * ──────────────────────────────────────────────────────────────────────── */
const plateVert = /* glsl */ `
  attribute float aAlpha;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vUv = uv;
    #ifdef USE_INSTANCING_COLOR
      vColor = instanceColor;
    #else
      vColor = vec3(1.0);
    #endif
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;
const plateFrag = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vColor;
  varying float vAlpha;
  float sdRoundBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  void main() {
    if (vAlpha < 0.003) discard;
    vec2 p = vUv - 0.5;
    float d = sdRoundBox(p, vec2(0.47), 0.08);
    float fill = smoothstep(0.02, -0.06, d) * 0.55;
    float edge = smoothstep(0.012, 0.0, abs(d + 0.012)) * (0.75 + 0.25 * sin(uTime * 3.0));
    float a = (fill + edge) * vAlpha;
    gl_FragColor = vec4(vColor * (1.0 + edge * 0.8), a);
  }
`;

const SEQ = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'].map((c) => new THREE.Color(c));
function seqColor(v: number, out: THREE.Color) {
  // same mapping as the DOM heatmap: high efficiency = light, low = deep
  const x = (1 - THREE.MathUtils.clamp((v - 0.6) / 0.35, 0, 1)) * (SEQ.length - 1);
  const i = Math.floor(x);
  return out.copy(SEQ[i]).lerp(SEQ[Math.min(SEQ.length - 1, i + 1)], x - i);
}

export function FloorPlates() {
  const looms = useFactory((s) => s.looms);
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = looms.length;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    g.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n)), 1));
    return g;
  }, [n]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: plateVert,
        fragmentShader: plateFrag,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  const alphas = useRef<Float32Array>(new Float32Array(n));

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    alphas.current = new Float32Array(n);
    looms.forEach((l, i) => {
      const p = placeLoom(l);
      const c = loomToWorld(p, [-0.15, 0.008, 0]);
      tmpM.compose(new THREE.Vector3(...c), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.rotY, 0)), new THREE.Vector3(2.75, 1, 4.1));
      m.setMatrixAt(i, tmpM);
      m.setColorAt(i, tmpC.set('#000'));
    });
    m.instanceMatrix.needsUpdate = true;
  }, [looms, n]);

  useFrame((s, dt) => {
    const m = ref.current;
    if (!m || !m.instanceColor) return;
    mat.uniforms.uTime.value = s.clock.elapsedTime;
    const { snapshot, filter, section, hoveredId, selectedId } = useFactory.getState();
    const attr = geo.getAttribute('aAlpha') as THREE.InstancedBufferAttribute;
    looms.forEach((l, i) => {
      const L = snapshot?.looms[l.id];
      let target = 0;
      if (l.id === selectedId || l.id === hoveredId) {
        tmpC.set('#5fe0ff').multiplyScalar(1.6);
        target = l.id === selectedId ? 1 : 0.85;
      } else if (section === 'overview' && L) {
        tmpC.set(TILE[bandOf(L)].bg).multiplyScalar(1.15);
        target = 1;
      } else if (filter && L && (L.status === filter || (filter === 'running' && L.status === 'warning')) && (section === 'explore' || section === 'hero')) {
        tmpC.set(STATUS_COLOR[filter]).multiplyScalar(1.4);
        target = 0.9;
      } else {
        m.getColorAt(i, tmpC);
      }
      m.setColorAt(i, tmpC);
      alphas.current[i] = THREE.MathUtils.damp(alphas.current[i] ?? 0, target, 6, dt);
      attr.setX(i, alphas.current[i]);
    });
    attr.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[geo, mat, n]} raycast={() => null} renderOrder={1} />;
}

/* ────────────────────────────────────────────────────────────────────────
 * Hover tag & corner-bracket frame around the hovered / selected loom
 * ──────────────────────────────────────────────────────────────────────── */
function bracketGeometry(w: number, h: number, d: number, k = 0.28) {
  const pts: number[] = [];
  for (const sx of [-1, 1])
    for (const sy of [0, 1])
      for (const sz of [-1, 1]) {
        const x = (sx * w) / 2;
        const y = sy * h;
        const z = (sz * d) / 2;
        pts.push(x, y, z, x - sx * k, y, z);
        pts.push(x, y, z, x, y + (sy ? -k : k), z);
        pts.push(x, y, z, x, y, z - sz * k);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

export function HoverFrame() {
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => bracketGeometry(2.5, 2.15, 3.9), []);
  const mat = useMemo(() => new THREE.LineBasicMaterial({ color: new THREE.Color('#5fe0ff').multiplyScalar(2.2), toneMapped: false, transparent: true }), []);
  const looms = useFactory((s) => s.looms);
  useFrame((s, dt) => {
    const g = ref.current;
    if (!g) return;
    const { hoveredId, selectedId } = useFactory.getState();
    const id = hoveredId ?? selectedId;
    const l = id ? looms.find((x) => x.id === id) : null;
    const target = l ? 1 : 0;
    mat.opacity = THREE.MathUtils.damp(mat.opacity, target, 10, dt);
    if (l) {
      const p = placeLoom(l);
      const c = loomToWorld(p, [-0.17, 0, 0]);
      g.position.set(c[0], 0.02, c[2]);
      g.rotation.y = p.rotY;
      const pulse = 1 + Math.sin(s.clock.elapsedTime * 4) * 0.012;
      g.scale.set(pulse, 1, pulse);
    }
    g.visible = mat.opacity > 0.01;
  });
  return (
    <group ref={ref}>
      <lineSegments geometry={geo} material={mat} />
    </group>
  );
}

export function HoverTag() {
  const hoveredId = useFactory((s) => s.hoveredId);
  const selectedId = useFactory((s) => s.selectedId);
  const looms = useFactory((s) => s.looms);
  const live = useFactory((s) => (hoveredId ? s.snapshot?.looms[hoveredId] : undefined));
  if (!hoveredId || hoveredId === selectedId) return null;
  const info = looms.find((l) => l.id === hoveredId);
  if (!info || !live) return null;
  const p = placeLoom(info);
  const pos = loomToWorld(p, [0.1, 2.45, 0]);
  return (
    <Html position={pos} center zIndexRange={[30, 20]} style={{ pointerEvents: 'none' }}>
      <div className="tag3d">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[13px] font-semibold tracking-wide text-white">{info.code}</span>
          <span className="flex items-center gap-1 text-[11px]" style={{ color: STATUS_COLOR[live.status] }}>
            <StatusIcon status={live.status} size={11} />
            {STATUS_LABEL[live.status]}
          </span>
        </div>
        <div className="mt-1 flex gap-3 font-mono text-[11px] text-white/70">
          <span>{live.rpm} rpm</span>
          <span>{(live.efficiency * 100).toFixed(1)}% eff</span>
        </div>
        <div className="mt-1 text-[10px] uppercase tracking-[0.14em] text-[#7fe3ff]">Click to inspect</div>
      </div>
    </Html>
  );
}
