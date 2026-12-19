'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { DESKTOP_POSES, portraitPose } from '@/lib/cameraPaths';
import { loomToWorld, placeLoom } from '@/lib/layout';
import { SECTIONS, live, useFactory } from '@/lib/store';

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const P = new THREE.Vector3();
const T = new THREE.Vector3();
const F = new THREE.Vector3();
const R = new THREE.Vector3();
const U = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Cinematic camera: scroll picks a pose (lerped between section keyframes),
 * the cursor adds damped parallax, and selecting a loom flies to it.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const cur = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; fov: number; px: number; py: number } | null>(null);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const { selectedId, looms, reducedMotion } = useFactory.getState();
    const portrait = size.width / size.height < 0.9;
    const s = THREE.MathUtils.clamp(live.scroll, 0, SECTIONS.length - 1);
    const i = Math.min(Math.floor(s), SECTIONS.length - 2);
    const f = ease(THREE.MathUtils.clamp(s - i, 0, 1));
    const pa = DESKTOP_POSES[SECTIONS[i]];
    const pb = DESKTOP_POSES[SECTIONS[i + 1]];
    const a = portrait ? portraitPose(pa) : pa;
    const b = portrait ? portraitPose(pb) : pb;
    P.lerpVectors(A.fromArray(a.pos), B.fromArray(b.pos), f);
    T.lerpVectors(A.fromArray(a.target), B.fromArray(b.target), f);
    let fov = THREE.MathUtils.lerp(a.fov, b.fov, f);
    let par = THREE.MathUtils.lerp(a.parallax, b.parallax, f);

    const sel = selectedId ? looms.find((l) => l.id === selectedId) : null;
    if (sel) {
      const p = placeLoom(sel);
      P.fromArray(loomToWorld(p, portrait ? [5.4, 3.0, 2.2] : [4.6, 2.6, 2.6]));
      T.fromArray(loomToWorld(p, [-0.1, 0.95, 0]));
      fov = portrait ? 58 : 42;
      par = 0.25;
    }

    // camera basis for offsets
    F.subVectors(T, P).normalize();
    R.crossVectors(F, UP).normalize();
    U.crossVectors(R, F).normalize();
    if (sel) {
      // keep the loom clear of the inspection panel
      if (portrait) {
        P.addScaledVector(U, -1.2);
        T.addScaledVector(U, -1.2);
      } else {
        P.addScaledVector(R, 1.25);
        T.addScaledVector(R, 1.25);
      }
    }

    if (!cur.current) {
      cur.current = { pos: P.clone(), target: T.clone(), fov, px: 0, py: 0 };
    }
    const c = cur.current;
    const t = state.clock.elapsedTime;
    const motion = reducedMotion ? 0 : 1;
    // damped pointer so the parallax glides rather than snaps
    c.px = THREE.MathUtils.damp(c.px, live.pointer.x, 2.2, dt);
    c.py = THREE.MathUtils.damp(c.py, live.pointer.y, 2.2, dt);
    const driftX = Math.sin(t * 0.13) * 0.35 * motion;
    const driftY = Math.cos(t * 0.11) * 0.12 * motion;
    P.addScaledVector(R, (c.px * 0.9 + driftX) * par * motion).addScaledVector(U, (c.py * 0.45 + driftY) * par * motion);
    T.addScaledVector(R, c.px * 0.35 * par * motion).addScaledVector(U, c.py * 0.2 * par * motion);

    const k = reducedMotion ? 12 : sel ? 2.8 : 3.2;
    c.pos.x = THREE.MathUtils.damp(c.pos.x, P.x, k, dt);
    c.pos.y = THREE.MathUtils.damp(c.pos.y, P.y, k, dt);
    c.pos.z = THREE.MathUtils.damp(c.pos.z, P.z, k, dt);
    c.target.x = THREE.MathUtils.damp(c.target.x, T.x, k, dt);
    c.target.y = THREE.MathUtils.damp(c.target.y, T.y, k, dt);
    c.target.z = THREE.MathUtils.damp(c.target.z, T.z, k, dt);
    c.fov = THREE.MathUtils.damp(c.fov, fov, k, dt);

    camera.position.copy(c.pos);
    camera.lookAt(c.target);
    if (Math.abs(camera.fov - c.fov) > 0.01) {
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
