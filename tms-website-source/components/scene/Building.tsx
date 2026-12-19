'use client';
import { MeshReflectorMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { AISLE_HALF, HALL } from '@/lib/layout';
import { floorRoughness, floorTexture } from './textures';

const tmp = new THREE.Matrix4();

function Instanced({
  matrices,
  geometry,
  material,
  castShadow,
}: {
  matrices: THREE.Matrix4[];
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!;
    matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [matrices]);
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} castShadow={castShadow} raycast={() => null} />;
}

const at = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, ry = 0) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
    new THREE.Vector3(sx, sy, sz),
  );

export function Building({ reflective, shadows }: { reflective: boolean; shadows: boolean }) {
  const W = HALL.width;
  const zMid = (HALL.zMin + HALL.zMax) / 2;
  const L = HALL.zMax - HALL.zMin;
  const H = HALL.height;

  const mats = useMemo(
    () => ({
      wall: new THREE.MeshStandardMaterial({ color: '#16202f', roughness: 0.9 }),
      dado: new THREE.MeshStandardMaterial({ color: '#0e1624', roughness: 0.6, metalness: 0.2 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#0d1626', roughness: 0.95 }),
      steel: new THREE.MeshStandardMaterial({ color: '#2a3446', roughness: 0.45, metalness: 0.6 }),
      duct: new THREE.MeshStandardMaterial({ color: '#3a4558', roughness: 0.3, metalness: 0.85 }),
      panel: new THREE.MeshBasicMaterial({ color: new THREE.Color('#eaf2ff').multiplyScalar(2.6), toneMapped: false }),
      window: new THREE.MeshBasicMaterial({ color: new THREE.Color('#1d3d7a').multiplyScalar(1.1), toneMapped: false }),
      mullion: new THREE.MeshStandardMaterial({ color: '#6b747c', roughness: 0.5, metalness: 0.6 }),
      aisle: new THREE.MeshStandardMaterial({ color: '#0a111d', roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.6 }),
      lane: new THREE.MeshBasicMaterial({ color: new THREE.Color('#5fd7ff').multiplyScalar(1.6), toneMapped: false }),
      hatch: new THREE.MeshStandardMaterial({ color: '#2a3a52', roughness: 0.6 }),
    }),
    [],
  );

  const geo = useMemo(
    () => ({
      box: new THREE.BoxGeometry(1, 1, 1),
      duct: new THREE.CylinderGeometry(0.3, 0.3, L, 24, 1).rotateX(Math.PI / 2),
    }),
    [L],
  );

  // Recessed LED panels in a regular grid, like a modern weaving shed
  const panels = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (let x = -14; x <= 14; x += 3.5)
      for (let z = HALL.zMin + 2; z <= HALL.zMax - 1; z += 2.8) out.push(at(x, H - 0.02, z, 1.25, 0.03, 0.34));
    return out;
  }, [H]);

  const trusses = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (let z = HALL.zMin + 1; z <= HALL.zMax; z += 6) {
      out.push(at(0, H - 0.25, z, W, 0.36, 0.16));
      out.push(at(0, H - 0.5, z, W, 0.05, 0.05));
    }
    return out;
  }, [W, H]);

  const columns = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (let z = HALL.zMin + 1; z <= HALL.zMax; z += 6) {
      for (const x of [-12.6, 12.6]) out.push(at(x, H / 2, z, 0.34, H, 0.34));
    }
    return out;
  }, [H]);

  const windows = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (let z = HALL.zMin + 3; z <= HALL.zMax - 2; z += 4.2) {
      out.push(at(-W / 2 + 0.06, 4.9, z, 0.02, 1.3, 3.2));
      out.push(at(W / 2 - 0.06, 4.9, z, 0.02, 1.3, 3.2));
    }
    return out;
  }, [W]);

  const lanes = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    // embedded light lines at the aisle edges (dashed)
    for (let z = HALL.zMin + 2.5; z <= HALL.zMax - 1; z += 1.6) {
      out.push(at(-AISLE_HALF + 0.12, 0.006, z, 0.035, 0.004, 1.1));
      out.push(at(AISLE_HALF - 0.12, 0.006, z, 0.035, 0.004, 1.1));
    }
    return out;
  }, []);

  const hatches = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    // painted safety hatching around the gateway plinth
    for (let i = -5; i <= 5; i++) out.push(at(i * 0.36, 0.005, HALL.gateway[2] + 2.6, 0.08, 0.003, 1.1, Math.PI / 4));
    return out;
  }, []);

  // Dollhouse cutaway: hide the roof when the camera rises above it.
  const roof = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (roof.current) roof.current.visible = camera.position.y < H - 0.4;
  });

  const floorMap = useMemo(() => floorTexture(), []);
  const floorRough = useMemo(() => floorRoughness(), []);

  return (
    <group>
      {/* Floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, zMid]} receiveShadow={shadows}>
        <planeGeometry args={[W, L]} />
        {reflective ? (
          <MeshReflectorMaterial
            map={floorMap}
            roughnessMap={floorRough}
            color="#2b3546"
            roughness={0.5}
            metalness={0.05}
            blur={[420, 120]}
            resolution={768}
            mixBlur={1.2}
            mixStrength={2.2}
            mixContrast={1}
            depthScale={0.6}
            minDepthThreshold={0.6}
            maxDepthThreshold={1.2}
            mirror={0.5}
          />
        ) : (
          <meshStandardMaterial map={floorMap} roughnessMap={floorRough} color="#2b3546" roughness={0.38} metalness={0.15} />
        )}
      </mesh>
      {/* Central aisle (slightly darker walkway) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.003, zMid]} material={mats.aisle}>
        <planeGeometry args={[AISLE_HALF * 2 - 0.2, L]} />
      </mesh>
      <Instanced matrices={lanes} geometry={geo.box} material={mats.lane} />
      <Instanced matrices={hatches} geometry={geo.box} material={mats.hatch} />

      {/* Walls */}
      <mesh position={[-W / 2, H / 2, zMid]} rotation-y={Math.PI / 2} material={mats.wall}>
        <planeGeometry args={[L, H]} />
      </mesh>
      <mesh position={[W / 2, H / 2, zMid]} rotation-y={-Math.PI / 2} material={mats.wall}>
        <planeGeometry args={[L, H]} />
      </mesh>
      <mesh position={[0, H / 2, HALL.zMin]} material={mats.wall}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh position={[0, H / 2, HALL.zMax]} rotation-y={Math.PI} material={mats.wall}>
        <planeGeometry args={[W, H]} />
      </mesh>
      {/* dado band */}
      <mesh position={[0, 0.6, HALL.zMin + 0.02]} material={mats.dado}>
        <planeGeometry args={[W, 1.2]} />
      </mesh>
      <mesh position={[-W / 2 + 0.02, 0.6, zMid]} rotation-y={Math.PI / 2} material={mats.dado}>
        <planeGeometry args={[L, 1.2]} />
      </mesh>
      <mesh position={[W / 2 - 0.02, 0.6, zMid]} rotation-y={-Math.PI / 2} material={mats.dado}>
        <planeGeometry args={[L, 1.2]} />
      </mesh>
      <Instanced matrices={windows} geometry={geo.box} material={mats.window} />

      {/* Ceiling, trusses, ducts, light panels */}
      <group ref={roof}>
      <mesh position={[0, H, zMid]} rotation-x={Math.PI / 2} material={mats.ceiling}>
        <planeGeometry args={[W, L]} />
      </mesh>
      <Instanced matrices={trusses} geometry={geo.box} material={mats.steel} />
      <Instanced matrices={columns} geometry={geo.box} material={mats.steel} castShadow={shadows} />
      <Instanced matrices={panels} geometry={geo.box} material={mats.panel} />
      <mesh geometry={geo.duct} material={mats.duct} position={[-7.5, H - 0.7, zMid]} />
      <mesh geometry={geo.duct} material={mats.duct} position={[7.5, H - 0.7, zMid]} />
      </group>
    </group>
  );
}
