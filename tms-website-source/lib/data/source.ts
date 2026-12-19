import type { FactoryDataSource } from './types';
import { createPlant } from './plant';
import { createSimulatedSource } from './simulator';

/** Lines per hall × looms per line. Both halls get the same layout. */
export const PLANT_LAYOUT = { hallsPerSide: 2, slots: 5 };

let sourcePromise: Promise<FactoryDataSource> | null = null;

/** Picks the data source from env. Falls back to the simulator if live is unreachable. */
export function getDataSource(): Promise<FactoryDataSource> {
  if (sourcePromise) return sourcePromise;
  const mode = process.env.NEXT_PUBLIC_DATA_SOURCE;
  const simulated = () => createSimulatedSource(createPlant(PLANT_LAYOUT));
  if (mode === 'live' && process.env.NEXT_PUBLIC_API_BASE && process.env.NEXT_PUBLIC_WS_URL) {
    sourcePromise = import('./liveSource')
      .then((m) => m.createLiveSource({ apiBase: process.env.NEXT_PUBLIC_API_BASE!, wsUrl: process.env.NEXT_PUBLIC_WS_URL! }))
      .catch((err) => {
        console.warn('[warpline] live source unavailable, using simulator', err);
        return simulated();
      });
  } else {
    sourcePromise = Promise.resolve(simulated());
  }
  return sourcePromise;
}
