'use client';
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { QualityTier } from '@/lib/store';

export function Effects({ tier }: { tier: QualityTier }) {
  if (tier === 'low') return null;
  const high = tier === 'high';
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {high ? <N8AO halfRes aoRadius={1.1} intensity={2.2} distanceFalloff={0.6} quality="medium" /> : <></>}
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.2} intensity={high ? 0.75 : 0.6} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.42} />
      <SMAA />
    </EffectComposer>
  );
}
