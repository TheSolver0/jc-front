import type { ImageAsset } from "../ui/CroppedImage";

/**
 * Personnages récurrents de l'univers JC.
 *
 * Le portrait est une image recadrée (`crop`, en pixels de l'image) :
 * pour le remplacer, changer `src`, `width`, `height` et `crop`. Sans `src`,
 * la silhouette SVG provisoire est affichée. Aucun composant à modifier.
 */
export interface Character {
  id: string;
  /** Nom de code affiché en incrustation. */
  name: string;
  role: string;
  portrait: Partial<ImageAsset> & { alt: string };
  /** Couleur d'accent des sous-titres. */
  accent: "cyan" | "amber";
}

export const CHARACTERS = {
  supervisor: {
    id: "supervisor",
    name: "HÉLIOS",
    role: "Superviseur · Division Chiffre",
    portrait: {
      // Planche de conception : le cartouche « HÉLIOS — Superviseur » intégré
      // en bas à gauche est exclu par le recadrage sur le visage.
      src: "/assets/cinematics/helios_portrait.webp",
      width: 556,
      height: 306,
      crop: { x: 214, y: 6, w: 204, h: 204 },
      alt: "HÉLIOS, superviseur de la Division Chiffre, oreillette à l'oreille",
    },
    accent: "amber",
  },
} satisfies Record<string, Character>;

export type CharacterId = keyof typeof CHARACTERS;

/** Le joueur n'a pas de corps imposé : seulement un indicatif modifiable. */
export const PLAYER_ROLE = "Agent recrue · Division Chiffre";
