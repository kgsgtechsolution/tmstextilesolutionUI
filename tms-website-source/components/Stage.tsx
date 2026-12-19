'use client';
import dynamic from 'next/dynamic';
import { useFactory } from '@/lib/store';
import { StaticFloor } from './scene/StaticFloor';

const Experience = dynamic(() => import('./scene/Experience'), { ssr: false });

/** Fixed full-viewport stage behind the page. WebGL when possible, SVG twin otherwise. */
export function Stage() {
  const mode = useFactory((s) => s.mode3d);
  return (
    <div className="fixed inset-0 z-0" aria-hidden={mode === 'webgl'}>
      {mode === 'webgl' && <Experience />}
      {mode === 'static' && <StaticFloor />}
    </div>
  );
}
