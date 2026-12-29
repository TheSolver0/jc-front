/**
 * Portrait provisoire du superviseur : silhouette en clair-obscur,
 * éclairée en contre-jour (turquoise) et par une lampe de bureau (ambre).
 * Remplaçable par une image via src/cinematics/characters.ts.
 */
export function SupervisorSilhouette({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 500" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <radialGradient id="sv-back" cx="0.62" cy="0.32" r="0.6">
          <stop offset="0" stopColor="#54c4c2" stopOpacity="0.32" />
          <stop offset="0.5" stopColor="#172638" stopOpacity="0.4" />
          <stop offset="1" stopColor="#080e19" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sv-body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a2a1a" />
          <stop offset="0.25" stopColor="#0d121b" />
          <stop offset="0.8" stopColor="#070b12" />
          <stop offset="1" stopColor="#14363a" />
        </linearGradient>
        <linearGradient id="sv-face" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4a3320" />
          <stop offset="0.12" stopColor="#1a1512" />
          <stop offset="0.5" stopColor="#0b0d11" />
          <stop offset="0.92" stopColor="#0a0d12" />
          <stop offset="1" stopColor="#1f5654" />
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill="url(#sv-back)" />
      {/* épaules / manteau */}
      <path
        d="M40 500 C50 410 110 368 170 352 L200 380 L230 352 C292 368 352 410 362 500 Z"
        fill="url(#sv-body)"
      />
      {/* col relevé */}
      <path d="M150 360 L176 330 L200 384 L224 330 L250 360 L228 410 L200 384 L172 410 Z" fill="#0b1018" />
      <path d="M176 330 L200 384 L224 330" stroke="#1e3a3e" strokeWidth="1.5" fill="none" />
      {/* cou */}
      <path d="M178 300 L222 300 L226 345 L200 370 L174 345 Z" fill="#0c0f14" />
      {/* tête */}
      <path
        d="M200 130 C252 130 270 172 268 220 C266 262 252 296 226 316 C214 325 186 325 174 316 C148 296 134 262 132 220 C130 172 148 130 200 130 Z"
        fill="url(#sv-face)"
      />
      {/* cheveux courts, tempes grisonnantes */}
      <path
        d="M134 214 C128 160 158 122 204 122 C248 122 274 156 268 212 C262 186 250 166 230 160 C206 168 172 166 152 172 C142 182 138 198 134 214 Z"
        fill="#0a0c10"
      />
      <path d="M137 200 C138 186 144 176 150 172" stroke="#8a95a3" strokeWidth="2" opacity="0.5" fill="none" />
      {/* liseré de lumière */}
      <path d="M266 196 C270 236 262 280 230 314" stroke="#54c4c2" strokeWidth="2.2" fill="none" opacity="0.8" />
      <path d="M360 500 C352 430 314 386 262 366" stroke="#54c4c2" strokeWidth="2" fill="none" opacity="0.55" />
      <path d="M136 214 C134 250 146 286 170 310" stroke="#edae62" strokeWidth="1.6" fill="none" opacity="0.55" />
      {/* modelé du visage dans l'ombre : arcade, nez, mâchoire */}
      <g fill="none" strokeLinecap="round">
        <path d="M152 214 C162 206 176 206 186 212" stroke="#6b4a2a" strokeWidth="1.4" opacity="0.5" />
        <path d="M196 226 C194 246 190 258 196 266" stroke="#5a3f26" strokeWidth="1.4" opacity="0.45" />
        <path d="M262 236 C258 270 246 296 226 314" stroke="#2a6866" strokeWidth="1" opacity="0.6" />
        <path d="M268 214 L276 222 C278 240 272 252 264 254" stroke="#54c4c2" strokeWidth="1.4" opacity="0.5" />
      </g>
    </svg>
  );
}
