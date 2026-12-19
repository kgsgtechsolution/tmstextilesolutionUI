import type { LoomInfo } from './types';
import { mulberry32 } from './random';

/**
 * Sample plant master data. Replace with your plant's loom register
 * (or load it from the live source) when connecting real hardware.
 */
const FABRICS: { name: string; color: string; ppcm: number }[] = [
  { name: 'Cambric 40s', color: '#f4f2ec', ppcm: 30 },
  { name: 'Poplin 60s', color: '#f1efe8', ppcm: 34 },
  { name: 'Rayon 30s', color: '#e8ecef', ppcm: 26 },
  { name: 'Twill 2/1', color: '#e6dcc8', ppcm: 32 },
  { name: 'Satin 80s', color: '#f6f3ea', ppcm: 36 },
];

const MODELS = ['Air-jet · 190 cm', 'Air-jet · 230 cm', 'Air-jet · 190 cm', 'Air-jet · 280 cm'];

export interface PlantLayout {
  hallsPerSide: number; // lines per hall (columns)
  slots: number; // looms per line
}

export function createPlant(layout: PlantLayout): LoomInfo[] {
  const rng = mulberry32(42);
  const looms: LoomInfo[] = [];
  let n = 1;
  (['A', 'B'] as const).forEach((hall) => {
    for (let line = 0; line < layout.hallsPerSide; line++) {
      for (let slot = 0; slot < layout.slots; slot++) {
        const f = FABRICS[Math.floor(rng() * FABRICS.length)];
        const modelIx = Math.floor(rng() * MODELS.length);
        const model = MODELS[modelIx];
        const reed = model.includes('280') ? 280 : model.includes('230') ? 230 : 190;
        const code = String(n).padStart(3, '0');
        looms.push({
          id: `loom-${code}`,
          code,
          hall,
          line,
          slot,
          model,
          reedWidthCm: reed,
          fabric: f.name,
          fabricColor: f.color,
          picksPerCm: f.ppcm,
          targetRpm: Math.round((reed > 250 ? 690 : reed > 200 ? 715 : 735) + (rng() - 0.5) * 30),
          targetEfficiency: 0.88,
          installedYear: 2016 + Math.floor(rng() * 9),
        });
        n++;
      }
    }
  });
  return looms;
}
