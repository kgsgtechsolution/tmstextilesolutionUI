'use client';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { HALL } from '@/lib/layout';
import { useFactory } from '@/lib/store';
import { STATUS_COLOR } from '@/lib/data/labels';
import { ringTexture, roundRect } from './textures';

/** Box dimensions in metres (shown ~2.5× life size so it reads in the hall). */
export const TMS_BOX = { w: 0.46, h: 0.15, d: 0.46, y: 1.0 };

/**
 * The TMS box (Texotron Monitoring System by KGSG) on a stand at the end of
 * the aisle. Every loom's data pulse flows into it; its top display shows the
 * live running count and a status square per loom, like the real device.
 */
export function Gateway() {
  const ring = useRef<THREE.Mesh>(null);
  const signal = useRef<THREE.MeshBasicMaterial>(null);
  const [gx, , gz] = HALL.gateway;
  const B = TMS_BOX;
  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: ringTexture(),
        color: new THREE.Color('#58d8ff').multiplyScalar(1.6),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const top = useMemo(() => boxTopTexture(), []);
  const front = useMemo(() => boxFrontTexture(), []);
  const screen = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 288;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { c, t };
  }, []);

  useEffect(() => {
    const draw = () => drawScreen(screen.c);
    draw();
    screen.t.needsUpdate = true;
    const id = setInterval(() => {
      draw();
      screen.t.needsUpdate = true;
    }, 1000);
    return () => clearInterval(id);
  }, [screen]);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (ring.current) {
      const k = (t * 0.5) % 1;
      ring.current.scale.setScalar(1.2 + k * 2.6);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 1 - k;
    }
    if (signal.current) {
      const on = Math.sin(t * 9) > 0.2 || Math.sin(t * 2.3) > 0.6;
      signal.current.color.set('#1747ff').multiplyScalar(on ? 2.6 : 0.25);
    }
  });

  const fz = B.d / 2;
  return (
    <group position={[gx, 0, gz]}>
      {/* stand */}
      <RoundedBox args={[0.9, 0.06, 0.9]} radius={0.02} position={[0, 0.03, 0]}>
        <meshStandardMaterial color="#20262d" roughness={0.45} metalness={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.22, B.y - 0.08, 0.22]} radius={0.03} position={[0, (B.y - 0.08) / 2 + 0.05, 0]}>
        <meshStandardMaterial color="#2a3038" roughness={0.35} metalness={0.6} />
      </RoundedBox>
      <RoundedBox args={[0.62, 0.03, 0.62]} radius={0.012} position={[0, B.y - 0.02, 0]}>
        <meshStandardMaterial color="#1a1f25" roughness={0.3} metalness={0.6} />
      </RoundedBox>

      {/* the TMS box */}
      <group position={[0, B.y + B.h / 2, 0]} rotation-y={0.35}>
        <RoundedBox args={[B.w, B.h, B.d]} radius={0.035} smoothness={5} castShadow>
          <meshPhysicalMaterial color="#2a2c31" roughness={0.55} metalness={0.15} clearcoat={0.35} clearcoatRoughness={0.6} />
        </RoundedBox>
        {/* blue under-glow strip, as in the product render */}
        <mesh position={[0, -B.h / 2 + 0.004, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[B.w * 1.15, B.d * 1.15]} />
          <meshBasicMaterial map={ringTexture()} color={new THREE.Color('#2f6bff').multiplyScalar(1.2)} transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
        </mesh>
        {/* top artwork + live display */}
        <mesh position={[0, B.h / 2 + 0.0015, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[B.w - 0.03, B.d - 0.03]} />
          <meshStandardMaterial map={top} transparent roughness={0.6} />
        </mesh>
        <mesh position={[-0.035, B.h / 2 + 0.003, 0.075]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.17, 0.095]} />
          <meshBasicMaterial map={screen.t} toneMapped={false} color={new THREE.Color(1.35, 1.35, 1.35)} />
        </mesh>
        {/* front panel labels, ports */}
        <mesh position={[0, 0, fz + 0.0015]}>
          <planeGeometry args={[B.w - 0.04, B.h - 0.03]} />
          <meshStandardMaterial map={front} transparent roughness={0.6} />
        </mesh>
        {/* SIGNAL (blue, blinking) & HEALTH (green) lights */}
        <mesh position={[-0.035, -0.022, fz + 0.004]}>
          <sphereGeometry args={[0.0085, 16, 12]} />
          <meshBasicMaterial ref={signal} color="#3d8bff" toneMapped={false} />
        </mesh>
        <mesh position={[0.025, -0.022, fz + 0.004]}>
          <sphereGeometry args={[0.0085, 16, 12]} />
          <meshBasicMaterial color={new THREE.Color('#12e83a').multiplyScalar(1.7)} toneMapped={false} />
        </mesh>
      </group>

      <mesh ref={ring} rotation-x={-Math.PI / 2} position={[0, 0.07, 0]} material={ringMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  );
}

function hexLogo(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const grd = g.createLinearGradient(x - r, y - r, x + r, y + r);
  grd.addColorStop(0, '#4fb3ff');
  grd.addColorStop(1, '#1d4fd8');
  g.fillStyle = grd;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3 - Math.PI / 2 + Math.PI / 6;
    const px = x + r * Math.cos(a - Math.PI / 6);
    const py = y + r * Math.sin(a - Math.PI / 6);
    if (i) g.lineTo(px, py);
    else g.moveTo(px, py);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = r * 0.1;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(x, y - r * 0.02, r * 0.42, Math.PI * 1.22, Math.PI * 1.78);
  g.stroke();
  g.beginPath();
  g.arc(x, y - r * 0.02, r * 0.22, Math.PI * 1.22, Math.PI * 1.78);
  g.stroke();
  g.fillStyle = '#fff';
  g.fillRect(x - r * 0.4, y + r * 0.1, r * 0.8, r * 0.1);
  for (let i = 0; i < 4; i++) g.fillRect(x - r * 0.34 + i * r * 0.2, y + r * 0.26, r * 0.1, r * 0.34);
}

function boxTopTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 1024, 1024);
  hexLogo(g, 190, 230, 105);
  g.fillStyle = '#d7dbe1';
  g.font = '800 200px ui-sans-serif, system-ui, sans-serif';
  g.fillText('TMS', 330, 300);
  g.font = '600 64px ui-sans-serif, system-ui, sans-serif';
  g.fillStyle = '#b9bfc7';
  g.fillText('by KGSG', 400, 400);
  g.font = '700 34px ui-monospace, Menlo, monospace';
  g.fillStyle = '#9aa1aa';
  ['TEXOTRON', 'MONITORING', 'SYSTEM'].forEach((w, i) => g.fillText(w, 760, 200 + i * 44));
  // screen bezel
  g.fillStyle = '#0d0f12';
  roundRect(g, 300, 560, 420, 240, 26);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function boxFrontTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 1024, 256);
  g.fillStyle = '#cfd4da';
  g.font = '800 92px ui-sans-serif, system-ui, sans-serif';
  g.fillText('TMS', 40, 150);
  g.font = '600 30px ui-sans-serif, system-ui, sans-serif';
  g.fillStyle = '#b8bec6';
  g.fillText('SIGNAL', 360, 70);
  g.fillText('HEALTH', 500, 70);
  g.fillRect(410, 84, 3, 50);
  g.fillRect(552, 84, 3, 50);
  g.fillText('OFF  ON', 640, 150);
  g.fillText('5V DC', 790, 70);
  g.fillText('LAN', 905, 70);
  g.strokeStyle = '#9aa1aa';
  g.lineWidth = 4;
  g.strokeRect(790, 92, 86, 86);
  g.strokeRect(895, 92, 96, 86);
  g.fillStyle = '#060708';
  g.fillRect(800, 102, 66, 66);
  g.fillRect(905, 102, 76, 66);
  g.fillStyle = '#16181c';
  g.fillRect(668, 170, 50, 34);
  g.fillStyle = '#9aa1aa';
  g.fillRect(690, 175, 20, 24);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** OLED-style display: big running count + a status square per loom. */
function drawScreen(c: HTMLCanvasElement) {
  const g = c.getContext('2d')!;
  const { snapshot, looms } = useFactory.getState();
  g.fillStyle = '#020403';
  g.fillRect(0, 0, 512, 288);
  if (!snapshot) return;
  const running = snapshot.totals.running + snapshot.totals.warning;
  g.fillStyle = '#3bff7a';
  g.font = '800 150px ui-sans-serif, system-ui, sans-serif';
  g.fillText(String(running), 22, 170);
  const w = g.measureText(String(running)).width;
  g.font = '700 64px ui-sans-serif, system-ui, sans-serif';
  g.fillStyle = '#9dffbf';
  g.fillText('/' + looms.length, 30 + w, 170);
  g.font = '600 24px ui-monospace, Menlo, monospace';
  g.fillStyle = '#7fd9a0';
  g.fillText('RUNNING', 26, 220);
  g.fillText(`EFF ${(snapshot.totals.efficiency * 100).toFixed(1)}%`, 26, 258);
  const cols = 4;
  const sz = 24;
  looms.forEach((l, i) => {
    const L = snapshot.looms[l.id];
    const x = 360 + (i % cols) * (sz + 5);
    const y = 26 + Math.floor(i / cols) * (sz + 5);
    g.fillStyle = L ? (L.status === 'stopped' ? '#ff4040' : L.status === 'offline' ? '#5a6470' : L.status === 'warning' || L.efficiency < 0.85 ? '#ffa31a' : '#2bdc5f') : '#333';
    g.fillRect(x, y, sz, sz);
  });
}

function labelTexture(title: string, sub: string) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(10,14,20,0.9)';
  roundRect(g, 0, 0, 512, 256, 28);
  g.fill();
  g.fillStyle = '#7fe3ff';
  g.font = '600 56px ui-monospace, Menlo, monospace';
  g.fillText(title, 34, 110);
  g.fillStyle = '#9aa7b4';
  g.font = '400 34px ui-monospace, Menlo, monospace';
  g.fillText(sub, 34, 180);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Large LED wall on the back wall: a live shed overview rendered to a canvas once per second. */
export function LedWall() {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1536;
    c.height = 512;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  useEffect(() => {
    const draw = () => {
      const { snapshot, looms, source } = useFactory.getState();
      const g = canvas.getContext('2d')!;
      g.fillStyle = '#060a10';
      g.fillRect(0, 0, 1536, 512);
      g.fillStyle = '#0d1522';
      g.fillRect(0, 0, 1536, 70);
      g.fillStyle = '#7fe3ff';
      g.font = '600 30px ui-monospace, Menlo, monospace';
      g.fillText('TEXOTRON TMS · WEAVING HALL OVERVIEW', 36, 46);
      g.fillStyle = '#7fe3ff';
      g.textAlign = 'right';
      g.fillText(source?.kind === 'live' ? '● LIVE' : '◌ SAMPLE SHED', 1500, 46);
      g.textAlign = 'left';
      if (!snapshot) return;
      const T = snapshot.totals;
      const stat = (x: number, label: string, value: string, color = '#ffffff') => {
        g.fillStyle = '#8fa0b3';
        g.font = '500 24px ui-sans-serif, system-ui';
        g.fillText(label, x, 130);
        g.fillStyle = color;
        g.font = '700 84px ui-sans-serif, system-ui';
        g.fillText(value, x, 215);
      };
      stat(36, `EFFICIENCY · SHIFT ${snapshot.shift}`, (T.efficiency * 100).toFixed(1) + '%', '#7fe3ff');
      stat(420, 'RUNNING', `${T.running + T.warning}/${looms.length}`, '#ffffff');
      stat(700, 'METRES THIS SHIFT', Math.round(T.metersShift).toLocaleString('en-IN'), '#ffffff');
      stat(1130, 'AVG RPM', Math.round(T.avgRpm).toString(), '#ffffff');
      // loom tiles
      const cols = Math.ceil(looms.length / 2);
      const tw = (1536 - 72 - (cols - 1) * 10) / cols;
      looms.forEach((l, i) => {
        const x = 36 + (i % cols) * (tw + 10);
        const y = 270 + Math.floor(i / cols) * 112;
        const L = snapshot.looms[l.id];
        const col = L ? STATUS_COLOR[L.status] : '#444';
        g.fillStyle = '#0f1825';
        roundRect(g, x, y, tw, 98, 10);
        g.fill();
        g.fillStyle = col;
        g.fillRect(x, y + 88, tw * (L ? Math.max(0.04, L.efficiency) : 0), 10);
        g.fillStyle = '#ffffff';
        g.font = '600 26px ui-monospace, Menlo, monospace';
        g.fillText(l.code, x + 12, y + 36);
        g.fillStyle = col;
        g.font = '700 30px ui-sans-serif, system-ui';
        g.fillText(L ? (L.status === 'offline' ? 'OFF' : Math.round(L.efficiency * 100) + '%') : '–', x + 12, y + 76);
      });
      texture.needsUpdate = true;
    };
    draw();
    const id = setInterval(draw, 1000);
    return () => clearInterval(id);
  }, [canvas, texture]);

  return (
    <group position={[0, 4.15, HALL.zMin + 0.08]}>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[9.5, 3.3, 0.06]} />
        <meshStandardMaterial color="#1a1f25" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
        <planeGeometry args={[9.2, 3.07]} />
        <meshBasicMaterial map={texture} toneMapped={false} color={new THREE.Color(1.15, 1.15, 1.15)} />
      </mesh>
    </group>
  );
}
