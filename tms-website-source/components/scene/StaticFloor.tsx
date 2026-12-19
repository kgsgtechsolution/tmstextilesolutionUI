'use client';
import { useFactory } from '@/lib/store';
import { placeLoom, HALL } from '@/lib/layout';
import { STATUS_COLOR, STATUS_LABEL } from '@/lib/data/labels';

/**
 * Fallback twin for devices without WebGL (or ?quality=static):
 * an axonometric SVG plan with the same live status + selection behaviour.
 */
export function StaticFloor() {
  const looms = useFactory((s) => s.looms);
  const snap = useFactory((s) => s.snapshot);
  const select = useFactory((s) => s.select);
  const hovered = useFactory((s) => s.hoveredId);
  const hover = useFactory((s) => s.hover);
  // plan coords: x across hall, z along hall → screen with a 2:1 axonometric squash
  const S = 22;
  const proj = (x: number, z: number) => [500 + (x - z) * S * 0.86, 330 + (x + z) * S * 0.5] as const;

  return (
    <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#0b1526] via-[#09111f] to-[#060b16]">
      <svg viewBox="0 0 1000 700" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Weaving hall floor plan with loom status">
        {/* floor */}
        {(() => {
          const pts = [proj(-12, HALL.zMin), proj(12, HALL.zMin), proj(12, HALL.zMax - 6), proj(-12, HALL.zMax - 6)];
          return <polygon points={pts.map((p) => p.join(',')).join(' ')} fill="#b9c1c7" stroke="#9aa3aa" />;
        })()}
        {(() => {
          const pts = [proj(-2.2, HALL.zMin), proj(2.2, HALL.zMin), proj(2.2, HALL.zMax - 6), proj(-2.2, HALL.zMax - 6)];
          return <polygon points={pts.map((p) => p.join(',')).join(' ')} fill="#a8b0b6" />;
        })()}
        {looms.map((l) => {
          const p = placeLoom(l);
          const L = snap?.looms[l.id];
          const col = L ? STATUS_COLOR[L.status] : '#888';
          const w = 2.2;
          const d = 3.4;
          const c = [proj(p.x - w / 2, p.z - d / 2), proj(p.x + w / 2, p.z - d / 2), proj(p.x + w / 2, p.z + d / 2), proj(p.x - w / 2, p.z + d / 2)];
          const lift = 18;
          const top = c.map(([x, y]) => [x, y - lift] as const);
          const [lx, ly] = proj(p.x, p.z);
          return (
            <g
              key={l.id}
              role="button"
              tabIndex={0}
              aria-label={`${l.code}, ${L ? STATUS_LABEL[L.status] : ''}`}
              onClick={() => select(l.id)}
              onKeyDown={(e) => e.key === 'Enter' && select(l.id)}
              onMouseEnter={() => hover(l.id)}
              onMouseLeave={() => hover(null)}
              className="cursor-pointer"
            >
              <polygon points={[c[1], c[2], top[2], top[1]].map((q) => q.join(',')).join(' ')} fill="#c9ced2" />
              <polygon points={[c[2], c[3], top[3], top[2]].map((q) => q.join(',')).join(' ')} fill="#aeb5bb" />
              <polygon points={top.map((q) => q.join(',')).join(' ')} fill={hovered === l.id ? '#ffffff' : '#eef1f3'} stroke={hovered === l.id ? '#1aa7d6' : '#cfd5da'} strokeWidth={hovered === l.id ? 2 : 1} />
              <line x1={top[0][0] * 0.5 + top[1][0] * 0.5} y1={top[0][1] * 0.5 + top[1][1] * 0.5} x2={top[3][0] * 0.5 + top[2][0] * 0.5} y2={top[3][1] * 0.5 + top[2][1] * 0.5} stroke="#1d5cc8" strokeWidth={5} strokeLinecap="round" />
              <circle cx={lx} cy={ly - lift - 14} r={5} fill={col} stroke="#0b0f14" strokeWidth={1.5} />
              <text x={lx} y={ly - lift + 16} textAnchor="middle" fontSize={10} fontFamily="ui-monospace, monospace" fill="#2a333c">
                {l.code}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
