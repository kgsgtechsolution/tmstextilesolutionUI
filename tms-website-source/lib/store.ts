'use client';
import { create } from 'zustand';
import type { FactoryDataSource, FactorySnapshot, LoomInfo, LoomStatus } from './data/types';

export const SECTIONS = [
  'hero',
  'box1',
  'box2',
  'box3',
  'box4',
  'how',
  'explore',
  'dashboard',
  'tile',
  'benefits',
  'overview',
  'languages',
  'features',
  'contact',
] as const;
export type SectionId = (typeof SECTIONS)[number];

export type QualityTier = 'high' | 'medium' | 'low';

interface FactoryState {
  source: FactoryDataSource | null;
  looms: LoomInfo[];
  snapshot: FactorySnapshot | null;
  selectedId: string | null;
  hoveredId: string | null;
  section: SectionId;
  filter: LoomStatus | null;
  quality: QualityTier;
  mode3d: 'pending' | 'webgl' | 'static';
  isMobile: boolean;
  reducedMotion: boolean;
  sceneReady: boolean;
  setSource: (s: FactoryDataSource) => void;
  setSnapshot: (s: FactorySnapshot) => void;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  setSection: (s: SectionId) => void;
  setFilter: (f: LoomStatus | null) => void;
  setEnv: (p: Partial<Pick<FactoryState, 'quality' | 'mode3d' | 'isMobile' | 'reducedMotion' | 'sceneReady'>>) => void;
}

export const useFactory = create<FactoryState>((set) => ({
  source: null,
  looms: [],
  snapshot: null,
  selectedId: null,
  hoveredId: null,
  section: 'hero',
  filter: null,
  quality: 'high',
  mode3d: 'pending',
  isMobile: false,
  reducedMotion: false,
  sceneReady: false,
  setSource: (source) => set({ source, looms: source.getLooms() }),
  setSnapshot: (snapshot) => set({ snapshot }),
  select: (selectedId) => set({ selectedId }),
  hover: (hoveredId) => set({ hoveredId }),
  setSection: (section) => set({ section }),
  setFilter: (filter) => set({ filter }),
  setEnv: (p) => set(p),
}));

/**
 * Hot, per-frame values written by DOM listeners and read inside useFrame.
 * Kept outside React state on purpose: no re-renders at 60/120 Hz.
 */
export const live = {
  /** Fractional section index driven by scroll (0 = hero, 1 = explore …). */
  scroll: 0,
  /** Pointer in normalized device coords (-1..1). */
  pointer: { x: 0, y: 0 },
  /** Set while the pointer is over interactive DOM, so the 3D scene ignores hover. */
  overUi: false,
};
