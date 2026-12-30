import type { Film, Identity } from "@jc/cinematic-engine";
import { Watch, Train, Dispatch, Shutters } from "./Art";
import { sfx } from "../../audio/sfx";
import small from "./eye768.webp";
import large from "./eye1600.webp";
import music from "./rail.mp3";
export function identity(
  codename = "INVITÉ",
  campaign = "Opération César",
  mission = "Première transmission",
): Identity {
  return {
    agent: {
      codename: codename || "INVITÉ",
      rank: "Recrue",
      avatar: "◈",
      serialNumber: "—",
    },
    campaign: { title: campaign },
    mission: { title: mission },
  };
}
export function paper(light: boolean,language:'fr'|'en'='fr'): Film {
  const city = {
    kind: "image" as const,
    src: light ? small : large,
    fallback: small,
    alt: "Une silhouette sur le pont sous la lune rouge",
    position: "center",
  };
  return {
    title: "L’œil de papier",
    cues: [
      { at: 0.15, play: () => sfx.play("static") },
      { at: 3.58, play: () => sfx.play("whoosh") },
      { at: 8, play: () => sfx.play("lock") },
      { at: 16.5, play: () => sfx.play("beep") },
    ],
    stop: () => sfx.stopAll(),
    tracks: [{ src: music, at: 0, end: 20, bus: "music" }],
    scenes: [
      {
        name: "La veille",
        seconds: 3.6,
        layers: [{ kind: "art", render: Watch }],
        speaker: "STATION 4  /  CANAL 7",
        caption: language==="en"?"Someone is listening.":"Quelqu’un écoute.",
      },
      {
        name: "Le courrier",
        seconds: 4.4,
        layers: [{ kind: "art", render: Train }],
        speaker: "VEILLE",
        caption: language==="en"?"The night train has just passed.":"Le train de nuit vient de passer.",
      },
      {
        name: "Le pont",
        seconds: 4,
        layers: [
          { ...city, zoom: 0.055 },
          { kind: "art", render: Shutters },
        ],
        speaker: "VEILLE",
        caption: language==="en"?"Five letters. On our own channel.":"On a reçu cinq lettres. Sur notre propre canal.",
      },
      {
        name: "L’appel",
        seconds: 4,
        transition: "iris",
        layers: [{ kind: "art", render: Watch }],
        speaker: "HÉLIOS",
        caption: language==="en"?"{{agent.codename}}, are you still there?":"{{agent.codename}}, vous êtes toujours là ?",
      },
      {
        name: "Le poste",
        seconds: 4,
        transition: "fade",
        layers: [{ kind: "art", render: Dispatch }],
        speaker: "HÉLIOS",
        caption: language==="en"?"Good. Your turn to read.":"Bien. À vous de lire.",
      },
    ],
  };
}
