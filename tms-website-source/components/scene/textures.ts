import * as THREE from 'three';
import { mulberry32 } from '@/lib/data/random';

/**
 * All textures are generated procedurally at start-up: zero network requests,
 * tiny memory footprint, and crisp at any resolution thanks to tiling.
 */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function tex(c: HTMLCanvasElement, repeat: [number, number] = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const cache = new Map<string, THREE.Texture>();
function memo<T extends THREE.Texture>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

/** 2/1 twill weave, near-white so per-loom instance colour can tint it. */
export const fabricTexture = () =>
  memo('fabric', () => {
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#f4f4f4';
    g.fillRect(0, 0, 128, 128);
    const cell = 4;
    for (let y = 0; y < 128; y += cell) {
      for (let x = 0; x < 128; x += cell) {
        const k = ((x / cell + y / cell) % 3) as number;
        const shade = k === 0 ? 205 : k === 1 ? 228 : 244;
        g.fillStyle = `rgb(${shade},${shade},${shade})`;
        g.fillRect(x, y, cell, cell - 1);
      }
    }
    // soft horizontal pick lines
    g.globalAlpha = 0.25;
    for (let y = 0; y < 128; y += 2) {
      g.fillStyle = y % 4 ? '#ffffff' : '#d8d8d8';
      g.fillRect(0, y, 128, 1);
    }
    return tex(c, [24, 4]);
  });

/** Yarn wound on a beam or cone: fine circumferential threads. */
export const yarnTexture = () =>
  memo('yarn', () => {
    const [c, g] = canvas(64, 256);
    const rng = mulberry32(7);
    g.fillStyle = '#f3f1ea';
    g.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 1) {
      const v = 214 + Math.floor(rng() * 40);
      g.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
      g.fillRect(0, y, 64, rng() < 0.5 ? 1 : 0.6);
    }
    return tex(c, [3, 6]);
  });

/** Parallel warp threads (alpha) — threads run along U (sheet length). */
export const warpTexture = () =>
  memo('warp', () => {
    const [c, g] = canvas(8, 256);
    g.clearRect(0, 0, 8, 256);
    for (let y = 0; y < 256; y += 2) {
      const a = 0.5 + ((y * 37) % 11) / 30;
      g.fillStyle = `rgba(250,248,242,${a})`;
      g.fillRect(0, y, 8, 1);
    }
    return tex(c, [1, 10]);
  });

/** Reed / heddle comb: dense vertical steel wires. */
export const combTexture = () =>
  memo('comb', () => {
    const [c, g] = canvas(256, 32);
    g.fillStyle = '#2b2f33';
    g.fillRect(0, 0, 256, 32);
    for (let x = 0; x < 256; x += 2) {
      g.fillStyle = x % 4 ? '#c9ced3' : '#8d949b';
      g.fillRect(x, 2, 1, 28);
    }
    g.fillStyle = '#7b828a';
    g.fillRect(0, 0, 256, 3);
    g.fillRect(0, 29, 256, 3);
    return tex(c, [14, 1]);
  });

/** Polished epoxy over concrete with saw-cut joints. */
export const floorTexture = () =>
  memo('floor', () => {
    const S = 512;
    const [c, g] = canvas(S, S);
    const rng = mulberry32(11);
    g.fillStyle = '#a3a8ab';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) {
      const v = 150 + Math.floor(rng() * 40);
      g.fillStyle = `rgba(${v},${v + 3},${v + 5},${0.08 + rng() * 0.12})`;
      const r = rng() * 2.4;
      g.fillRect(rng() * S, rng() * S, r, r);
    }
    for (let i = 0; i < 60; i++) {
      const grd = g.createRadialGradient(rng() * S, rng() * S, 0, rng() * S, rng() * S, 60 + rng() * 120);
      grd.addColorStop(0, 'rgba(120,126,130,0.06)');
      grd.addColorStop(1, 'rgba(120,126,130,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, S, S);
    }
    g.fillStyle = 'rgba(70,74,78,0.35)';
    g.fillRect(0, 0, S, 2);
    g.fillRect(0, 0, 2, S);
    return tex(c, [6, 8]);
  });

export const floorRoughness = () =>
  memo('floorRough', () => {
    const S = 256;
    const [c, g] = canvas(S, S);
    const rng = mulberry32(5);
    g.fillStyle = '#6a6a6a';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) {
      const x = rng() * S;
      const y = rng() * S;
      const grd = g.createRadialGradient(x, y, 0, x, y, 30 + rng() * 60);
      const v = Math.floor(70 + rng() * 120);
      grd.addColorStop(0, `rgba(${v},${v},${v},0.5)`);
      grd.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = grd;
      g.fillRect(0, 0, S, S);
    }
    return tex(c, [5, 7], false);
  });

/** Soft radial blob for fake contact shadows & floor glow plates. */
export const softBlobTexture = (rect = true) =>
  memo('blob' + rect, () => {
    const [c, g] = canvas(128, 128);
    if (rect) {
      for (let i = 0; i < 24; i++) {
        const inset = i * 2.2;
        g.fillStyle = `rgba(255,255,255,${0.045})`;
        roundRect(g, inset, inset, 128 - inset * 2, 128 - inset * 2, 24);
        g.fill();
      }
    } else {
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
    }
    const t = tex(c, [1, 1], false);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });

/** Ring texture used for selection / gateway halos. */
export const ringTexture = () =>
  memo('ring', () => {
    const [c, g] = canvas(256, 256);
    g.strokeStyle = 'rgba(255,255,255,1)';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.5;
    g.setLineDash([6, 10]);
    g.beginPath();
    g.arc(128, 128, 100, 0, Math.PI * 2);
    g.stroke();
    const t = tex(c, [1, 1], false);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });

/** Small HMI screen on each loom's control box. */
export const hmiTexture = () =>
  memo('hmi', () => {
    const [c, g] = canvas(256, 192);
    g.fillStyle = '#0b1830';
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#1f3f74';
    g.fillRect(0, 0, 256, 26);
    g.fillStyle = '#9fc2ff';
    g.fillRect(10, 9, 70, 8);
    g.fillStyle = '#ffffff';
    for (let r = 0; r < 4; r++) {
      g.globalAlpha = 0.75;
      g.fillRect(12, 42 + r * 24, 60, 8);
      g.globalAlpha = 1;
      g.fillStyle = r === 0 ? '#7dffb0' : '#e8f0ff';
      g.fillRect(150, 40 + r * 24, 90, 12);
      g.fillStyle = '#ffffff';
    }
    g.strokeStyle = '#5aa2ff';
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= 236; x += 8) {
      const y = 170 - Math.abs(Math.sin(x / 20)) * 18 - (x % 24 === 0 ? 6 : 0);
      if (x === 0) g.moveTo(10 + x, y);
      else g.lineTo(10 + x, y);
    }
    g.stroke();
    const t = tex(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
