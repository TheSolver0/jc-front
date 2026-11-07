/**
 * Cliché de surveillance de la mission 13.
 * La grille ci-dessous EST l'énigme : 8 fenêtres éclairées (2+1+3+0+2).
 * Un test vérifie ce total ; ne pas la modifier sans mettre à jour la clé.
 */
export const FACADE_WINDOWS: number[][] = [
  [1, 0, 0, 1], // 5e étage
  [0, 0, 1, 0], // 4e
  [1, 1, 0, 1], // 3e
  [0, 0, 0, 0], // 2e
  [1, 0, 0, 1], // rez-de-chaussée (vitrines)
];

export function Facade({ className }: { className?: string }) {
  const x0 = 70;
  const y0 = 46;
  const cw = 44;
  const ch = 52;
  return (
    <svg className={className} viewBox="0 0 320 340" role="img" aria-label="Façade d'immeuble photographiée de nuit">
      <defs>
        <radialGradient id="fac-lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#edae62" stopOpacity="0.55" />
          <stop offset="1" stopColor="#edae62" stopOpacity="0" />
        </radialGradient>
        <filter id="fac-grain">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" />
          <feColorMatrix values="0 0 0 0 0.6  0 0 0 0 0.7  0 0 0 0 0.8  0 0 0 0.16 0" />
        </filter>
      </defs>
      <rect width="320" height="340" fill="#060b14" />
      {/* immeubles voisins */}
      <rect x="0" y="90" width="52" height="250" fill="#0a121e" />
      <rect x="268" y="70" width="52" height="270" fill="#0a121e" />
      {/* façade */}
      <rect x="56" y="30" width="208" height="292" fill="#111c2b" />
      <rect x="56" y="30" width="208" height="6" fill="#18263a" />
      {FACADE_WINDOWS.map((row, r) =>
        row.map((on, c) => {
          const x = x0 + c * cw;
          const y = y0 + r * ch;
          const ground = r === FACADE_WINDOWS.length - 1;
          return (
            <g key={`${r}-${c}`}>
              <rect x={x} y={y} width="30" height={ground ? 36 : 34} fill={on ? "#edae62" : "#0a1320"} opacity={on ? 0.9 : 1} />
              {on ? <rect x={x} y={y} width="30" height={ground ? 36 : 34} fill="#fff4dc" opacity="0.18" /> : null}
              <rect x={x + 14} y={y} width="2" height={ground ? 36 : 34} fill="#111c2b" />
              <rect x={x - 2} y={y + (ground ? 36 : 34)} width="34" height="3" fill="#1a283c" />
            </g>
          );
        }),
      )}
      {/* rue, lampadaire (n'est pas une fenêtre) */}
      <rect x="0" y="322" width="320" height="18" fill="#05080f" />
      <circle cx="292" cy="196" r="34" fill="url(#fac-lamp)" />
      <rect x="290" y="200" width="3" height="122" fill="#0b1018" />
      <rect x="284" y="192" width="16" height="6" fill="#edae62" />
      {/* horodatage */}
      <text x="10" y="18" fill="#54c4c2" fontFamily="IBM Plex Mono, monospace" fontSize="9" opacity="0.8">
        CAM-07 · 03:12:44
      </text>
      <rect width="320" height="340" filter="url(#fac-grain)" />
      {/* réticule */}
      <g stroke="#54c4c2" strokeWidth="1" opacity="0.6" fill="none">
        <path d="M8 30 v-6 h6 M312 30 v-6 h-6 M8 330 v6 h6 M312 330 v6 h-6" />
      </g>
    </svg>
  );
}
