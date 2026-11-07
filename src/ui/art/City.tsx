import { memo, useMemo } from "react";

/** PRNG déterministe : la ville est identique à chaque rendu. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Bld {
  x: number;
  w: number;
  h: number;
  windows: { x: number; y: number; on: boolean; warm: boolean }[];
}

function layer(seed: number, count: number, minH: number, maxH: number, density: number): Bld[] {
  const r = mulberry32(seed);
  const out: Bld[] = [];
  let x = -20;
  while (x < 1240 && out.length < count) {
    const w = 40 + r() * 70;
    const h = minH + r() * (maxH - minH);
    const windows: Bld["windows"] = [];
    for (let wy = 600 - h + 14; wy < 590; wy += 13) {
      for (let wx = x + 7; wx < x + w - 8; wx += 10) {
        if (r() < density) windows.push({ x: wx, y: wy, on: r() < 0.32, warm: r() < 0.75 });
      }
    }
    out.push({ x, w, h, windows });
    x += w + r() * 6;
  }
  return out;
}

/**
 * Ville nocturne en SVG. `antennaRef` permet à la cinématique d'animer
 * l'antenne émettrice ; la composition fonctionne en paysage comme en portrait
 * (preserveAspectRatio slice, antenne proche du centre).
 */
export const City = memo(function City({ className, signal }: { className?: string; signal?: boolean }) {
  const far = useMemo(() => layer(7, 40, 120, 260, 0.35), []);
  const near = useMemo(() => layer(19, 30, 80, 200, 0.55), []);
  return (
    <svg className={className} viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="city-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#05090f" />
          <stop offset="0.6" stopColor="#0b1626" />
          <stop offset="1" stopColor="#172638" />
        </linearGradient>
        <radialGradient id="city-haze" cx="0.5" cy="1" r="0.7">
          <stop offset="0" stopColor="#edae62" stopOpacity="0.16" />
          <stop offset="1" stopColor="#edae62" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="city-beacon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e0645a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#e0645a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#city-sky)" />
      <g className="city-stars" fill="#e8eef5">
        {Array.from({ length: 50 }, (_, i) => {
          const r = mulberry32(100 + i);
          return <circle key={i} cx={r() * 1200} cy={r() * 260} r={r() * 0.9 + 0.2} opacity={r() * 0.5 + 0.1} />;
        })}
      </g>
      <rect width="1200" height="600" fill="url(#city-haze)" />
      <g className="city-far" fill="#0e1a2a">
        {far.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={600 - b.h} width={b.w} height={b.h} />
            {b.windows.map((w, j) =>
              w.on ? (
                <rect key={j} x={w.x} y={w.y} width="4" height="6" fill={w.warm ? "#edae62" : "#54c4c2"} opacity="0.35" />
              ) : null,
            )}
          </g>
        ))}
      </g>
      {/* Tour émettrice */}
      <g className="city-tower" transform="translate(640 0)">
        <path d="M-14 600 L-4 250 L4 250 L14 600 Z" fill="#0a1320" />
        <path d="M-10 480 L10 430 M-9 430 L9 380 M-7 380 L7 330 M-6 330 L6 290" stroke="#1d3047" strokeWidth="1.5" />
        <rect x="-1" y="170" width="2" height="82" fill="#22364d" />
        <circle className="city-beacon-glow" cx="0" cy="168" r="14" fill="url(#city-beacon)" />
        <circle className="city-beacon" cx="0" cy="168" r="2.6" fill="#ff8a7f" />
        {signal && (
          <g className="city-waves" fill="none" stroke="#54c4c2" strokeWidth="1.5">
            {[0, 1, 2].map((i) => (
              <circle key={i} className="city-wave" cx="0" cy="168" r="10" opacity="0" />
            ))}
          </g>
        )}
      </g>
      <g className="city-near" fill="#070d17">
        {near.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={600 - b.h} width={b.w} height={b.h} />
            {b.windows.map((w, j) =>
              w.on ? (
                <rect key={j} x={w.x} y={w.y} width="5" height="7" fill={w.warm ? "#edae62" : "#9fdcda"} opacity="0.55" />
              ) : null,
            )}
          </g>
        ))}
      </g>
    </svg>
  );
});
