import type { SectionId } from './store';

export interface Pose {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  /** strength of cursor parallax in this section */
  parallax: number;
  /** optional hand-tuned pose for portrait phones */
  portrait?: Omit<Pose, 'portrait'>;
}

/**
 * One camera pose per page section. Scroll interpolates between neighbours,
 * so the order of SECTIONS is also the route the camera flies.
 * The TMS box stands at (0, 1.0, -12.6), turned 0.35 rad toward the aisle.
 */
export const DESKTOP_POSES: Record<SectionId, Pose> = {
  hero: { pos: [0, 1.75, 12.5], target: [0, 1.3, -12], fov: 42, parallax: 1, portrait: { pos: [0, 3.6, 15], target: [0, 0.4, -6], fov: 56, parallax: 0.2 } },
  box1: { pos: [0.12, 1.86, -11.98], target: [-0.2, 1.08, -12.68], fov: 30, parallax: 0.2 },
  box2: { pos: [0.55, 1.26, -11.45], target: [-0.12, 1.06, -12.66], fov: 30, parallax: 0.2 },
  box3: { pos: [0.98, 1.22, -11.72], target: [-0.14, 1.05, -12.62], fov: 28, parallax: 0.2 },
  box4: { pos: [1.15, 1.72, -11.25], target: [-0.38, 1.0, -12.72], fov: 34, parallax: 0.3 },
  how: { pos: [7.5, 7.2, 4.5], target: [0, 0.6, -7.5], fov: 42, parallax: 0.5 },
  explore: { pos: [9.5, 11.5, 13], target: [-0.5, 0, -2], fov: 40, parallax: 0.5 },
  dashboard: { pos: [-1.2, 2.1, 10.5], target: [5.5, 1.0, -2], fov: 42, parallax: 0.6 },
  tile: { pos: [0.4, 1.75, 2.9], target: [-2.5, 1.08, 0.5], fov: 36, parallax: 0.35 },
  benefits: { pos: [1.2, 2.3, 9.2], target: [-6.0, 0.9, -2.0], fov: 42, parallax: 0.6 },
  overview: { pos: [0, 27, 1.2], target: [0, 0, -1.6], fov: 42, parallax: 0.25, portrait: { pos: [0, 36, 0.5], target: [0, 0, -1.4], fov: 58, parallax: 0.1 } },
  languages: { pos: [0, 4.4, 14], target: [0, 1.0, -10], fov: 44, parallax: 0.7 },
  features: { pos: [-6, 3.2, -15], target: [2, 0.9, 6], fov: 46, parallax: 0.6 },
  contact: { pos: [0, 5.2, -16.5], target: [0, 1.4, 8], fov: 46, parallax: 0.7 },
};

/** Portrait screens: same route, pulled back and widened so the narrow frame still reads. */
export function portraitPose(p: Pose): Pose {
  if (p.portrait) return p.portrait;
  const d = p.pos.map((v, i) => v - p.target[i]) as [number, number, number];
  const k = 1.25;
  return {
    pos: [p.target[0] + d[0] * k, p.target[1] + d[1] * k + 0.25, p.target[2] + d[2] * k],
    target: p.target,
    fov: Math.min(70, p.fov + 18),
    parallax: p.parallax * 0.3,
  };
}

/** Featured loom used for the Machine Intelligence close-up (machine 002: hall A, line 0, slot 1). */
export const FEATURED_LOOM = 'loom-002';
