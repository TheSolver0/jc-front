import type { CSSProperties, ReactNode } from "react";

/** Image source et zone utile (en pixels de l'image d'origine). */
export interface ImageAsset {
  src: string;
  width: number;
  height: number;
  /** Zone conservée : permet d'exclure libellés et bordures intégrés aux planches. */
  crop?: { x: number; y: number; w: number; h: number };
  alt?: string;
}

export function cropOf(a: ImageAsset) {
  return a.crop ?? { x: 0, y: 0, w: a.width, h: a.height };
}

/**
 * Affiche la zone `crop` d'une image dans un cadre au même rapport
 * largeur/hauteur. Aucune déformation : l'image est seulement décalée
 * et agrandie. `children` est posé dans le repère du cadre (en %).
 */
export function CroppedImage({
  asset,
  className = "",
  imgClassName = "",
  style,
  children,
  decorative,
}: {
  asset: ImageAsset;
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
  children?: ReactNode;
  decorative?: boolean;
}) {
  const c = cropOf(asset);
  return (
    <div
      className={`cropimg ${className}`}
      style={{ position: "relative", overflow: "hidden", aspectRatio: `${c.w} / ${c.h}`, ...style }}
    >
      <img
        src={asset.src}
        alt={decorative ? "" : asset.alt ?? ""}
        aria-hidden={decorative || undefined}
        draggable={false}
        decoding="async"
        className={imgClassName}
        style={{
          position: "absolute",
          maxWidth: "none",
          width: `${(asset.width / c.w) * 100}%`,
          height: `${(asset.height / c.h) * 100}%`,
          left: `${(-c.x / c.w) * 100}%`,
          top: `${(-c.y / c.h) * 100}%`,
        }}
      />
      {children}
    </div>
  );
}
