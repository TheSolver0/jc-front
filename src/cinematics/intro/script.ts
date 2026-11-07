import type { SfxName } from "../../audio/sfx";
import type { BackdropAsset } from "../Backdrop";
import type { CharacterId } from "../characters";

/**
 * Script de la cinématique d'introduction : textes, dialogues, sons et
 * décors sont des données. Le minutage (secondes) pilote la timeline GSAP.
 *
 * Décors : `backdrops` (image + recadrage). Les planches actuelles
 * contiennent des libellés « PLAN X » et des bordures : `crop` les exclut.
 * Sans décor renseigné, le visuel SVG provisoire est utilisé.
 * Voix off : renseigner `voice` sur chaque réplique (fichier audio dans public/voice/).
 */

export interface DialogueLine {
  speaker: CharacterId;
  text: string;
  at: number;
  duration: number;
  /** URL d'un fichier de voix off, ex. "/voice/intro-01.mp3". */
  voice?: string;
}

export interface CueSfx {
  at: number;
  name: SfxName;
}

export const INTRO_SCRIPT = {
  duration: 30,
  shots: {
    interception: { start: 0, end: 6 },
    threat: { start: 6, end: 13 },
    recruitment: { start: 13, end: 22 },
    mission: { start: 22, end: 30 },
  },
  texts: {
    station: "SIGINT · STATION 4",
    detected: "TRANSMISSION INCONNUE DÉTECTÉE",
    origin: "ORIGINE NON IDENTIFIÉE · CANAL 7",
    analysis: "ANALYSE CRYPTOGRAPHIQUE",
    attempts: ["ANALYSE DE FRÉQUENCE", "ATTAQUE PAR DICTIONNAIRE", "CORRÉLATION RÉSEAU"],
    failure: "DÉCHIFFREMENT AUTOMATIQUE IMPOSSIBLE",
    title: "JC",
    campaign: "OPÉRATION CÉSAR",
    missionLabel: "MISSION 01 · PREMIÈRE TRANSMISSION",
    handover: "Le terminal est à vous, agent.",
  },
  dialogue: <DialogueLine[]>[
    { speaker: "supervisor", text: "Agent, nous avons intercepté une transmission.", at: 14.4, duration: 2.6 },
    { speaker: "supervisor", text: "Son contenu pourrait compromettre toute l'opération.", at: 17.2, duration: 2.5 },
    { speaker: "supervisor", text: "Nous avons besoin de vous.", at: 19.9, duration: 1.8 },
  ],
  sfx: [
    { at: 0.3, name: "static" },
    { at: 1.9, name: "beep" },
    { at: 3.2, name: "lock" },
    { at: 5.6, name: "whoosh" },
    { at: 6.3, name: "drone" },
    { at: 10.2, name: "alert" },
    { at: 12.6, name: "whoosh" },
    { at: 13.4, name: "drone" },
    { at: 21.6, name: "whoosh" },
    { at: 22.6, name: "reveal" },
    { at: 27.6, name: "beep" },
  ] satisfies CueSfx[],
  /** Décors des plans (≈30 Ko chacun, mis en cache par le service worker). */
  backdrops: {
    city: {
      src: "/assets/cinematics/intro_city_night.webp",
      width: 557,
      height: 306,
      crop: { x: 0, y: 56, w: 557, h: 248 },
      focusX: 38,
    },
    room: {
      src: "/assets/cinematics/intro_operations_room.webp",
      width: 559,
      height: 306,
      crop: { x: 4, y: 54, w: 551, h: 252 },
      focusX: 50,
    },
    // Recadré sur HÉLIOS : la nuque de l'interlocuteur (premier plan, à gauche)
    // est exclue pour ne pas imposer de corps au joueur.
    briefing: {
      src: "/assets/cinematics/intro_helios_briefing.webp",
      width: 556,
      height: 312,
      crop: { x: 150, y: 60, w: 406, h: 222 },
      focusX: 52,
    },
    // Contient un faux message chiffré : utilisé uniquement flouté, en fond.
    terminal: {
      src: "/assets/cinematics/intro_cipher_terminal.webp",
      width: 557,
      height: 312,
      crop: { x: 0, y: 56, w: 557, h: 232 },
      fit: "cover",
    },
  } as Record<"city" | "room" | "briefing" | "terminal", BackdropAsset | undefined>,
  /** Point d'émission du signal dans le décor « city » (en % de la zone recadrée). */
  signalOrigin: { x: 34.7, y: 18 },
};
