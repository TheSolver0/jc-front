import type { CSSProperties, ReactNode } from "react";
import { CroppedImage, cropOf, type ImageAsset } from "../ui/CroppedImage";

export interface BackdropAsset extends ImageAsset {
  /**
   * "frame" (défaut) : en paysage l'image couvre l'écran ; en portrait elle
   * devient une bande cinéma sur un fond flou (évite d'agrandir 6× une
   * image de 560 px). "cover" : couvre toujours l'écran (images floutées).
   */
  fit?: "frame" | "cover";
  /** Point à conserver au centre en portrait, en % de la zone recadrée. */
  focusX?: number;
}

/** Décor de cinématique : image recadrée + calque d'effets dans son repère. */
export function Backdrop({
  asset,
  className = "",
  children,
}: {
  asset: BackdropAsset;
  className?: string;
  children?: ReactNode;
}) {
  const c = cropOf(asset);
  const style = {
    "--bd-ar": `${c.w / c.h}`,
    "--bd-focus": `${asset.focusX ?? 50}%`,
  } as CSSProperties;
  return (
    <div className={`bd bd--${asset.fit ?? "frame"} ${className}`} style={style} aria-hidden="true">
      <CroppedImage asset={asset} className="bd__fill" decorative />
      <CroppedImage asset={asset} className="bd__frame" decorative>
        {children && <div className="bd__layer">{children}</div>}
      </CroppedImage>
    </div>
  );
}
