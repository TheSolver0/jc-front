import { SupervisorSilhouette } from "../ui/art/SupervisorSilhouette";
import { CroppedImage } from "../ui/CroppedImage";
import type { Character } from "./characters";

/** Portrait d'un personnage : image recadrée si fournie, sinon visuel provisoire. */
export function Portrait({ character, className }: { character: Character; className?: string }) {
  const p = character.portrait;
  if (p.src && p.width && p.height) {
    return (
      <CroppedImage
        className={className}
        asset={{ src: p.src, width: p.width, height: p.height, crop: p.crop, alt: p.alt }}
      />
    );
  }
  return <SupervisorSilhouette className={className} />;
}
