'use client';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { useFactory, type QualityTier } from '@/lib/store';
import { Building } from './Building';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { Gateway, LedWall } from './Gateway';
import { LoomFleet } from './LoomFleet';
import { DataPulses, FloorPlates, HoverFrame, HoverTag } from './Overlays3D';

const BG = '#07101f';

function ReadySignal() {
  const done = useRef(false);
  const frames = useRef(0);
  useFrame(() => {
    if (done.current) return;
    if (++frames.current > 3) {
      done.current = true;
      useFactory.getState().setEnv({ sceneReady: true });
    }
  });
  return null;
}

function Lighting({ tier }: { tier: QualityTier }) {
  const shadows = tier === 'high';
  return (
    <>
      <hemisphereLight args={['#b8c8e6', '#0b1322', 0.75]} />
      <directionalLight
        position={[9, 16, 8]}
        intensity={1.35}
        color="#eef3ff"
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-10, 9, -14]} intensity={0.9} color="#5d8cff" />
      <directionalLight position={[12, 4, 18]} intensity={0.35} color="#3fd6f0" />
      <Environment resolution={tier === 'low' ? 64 : 256} frames={1} environmentIntensity={0.75}>
        <color attach="background" args={['#0b1526']} />
        {Array.from({ length: 5 }).map((_, i) => (
          <Lightformer key={i} form="rect" intensity={2.4} position={[(i - 2) * 5, 8, 0]} rotation-x={Math.PI / 2} scale={[1.5, 30, 1]} />
        ))}
        <Lightformer form="rect" intensity={1.2} position={[-14, 4, 0]} rotation-y={Math.PI / 2} scale={[40, 3, 1]} color="#eef5ff" />
        <Lightformer form="rect" intensity={1.2} position={[14, 4, 0]} rotation-y={-Math.PI / 2} scale={[40, 3, 1]} color="#eef5ff" />
      </Environment>
    </>
  );
}

export default function Experience() {
  const tier = useFactory((s) => s.quality);
  const setEnv = useFactory((s) => s.setEnv);
  const reducedMotion = useFactory((s) => s.reducedMotion);

  return (
    <Canvas
      shadows={tier === 'high' ? { type: THREE.PCFShadowMap } : false}
      dpr={tier === 'high' ? [1, 1.75] : [1, 1.5]}
      gl={{ antialias: tier === 'low', powerPreference: 'high-performance', stencil: false }}
      camera={{ position: [0, 1.75, 12.5], fov: 42, near: 0.1, far: 140 }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden
    >
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 16, 58]} />
      <PerformanceMonitor
        flipflops={2}
        onDecline={() => {
          const q = useFactory.getState().quality;
          if (q === 'high') setEnv({ quality: 'medium' });
          else if (q === 'medium') setEnv({ quality: 'low' });
        }}
      />
      <Suspense fallback={null}>
        <Lighting tier={tier} />
        <Building reflective={tier === 'high'} shadows={tier === 'high'} />
        <LoomFleet shadows={tier === 'high'} premium={tier !== 'low'} />
        <Gateway />
        <LedWall />
        {!reducedMotion && <DataPulses density={tier === 'low' ? 1 : 2} />}
        <FloorPlates />
        <HoverFrame />
        <HoverTag />
        <CameraRig />
        <Effects tier={tier} />
        <ReadySignal />
      </Suspense>
    </Canvas>
  );
}
