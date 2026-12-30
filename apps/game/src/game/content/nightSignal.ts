import { DEFAULT_RULES } from "../engine/answer";
import type { CampaignDefinition, MissionDefinition } from "../engine/types";
const success = { requirePlaintext: true as const, answerRules: DEFAULT_RULES };
function mission(
  number: number,
  title: string,
  plaintext: string,
  shift: number,
  briefing: string[],
  debrief: string[],
): MissionDefinition {
  return {
    id: "ns-" + String(number).padStart(2, "0"),
    number,
    title,
    plaintext,
    algorithm: { id: "caesar", params: { shift } },
    briefing,
    debrief,
    key: "given",
    success,
    hints: [
      {
        level: "orientation",
        text: "Reculez dans l’alphabet de la valeur indiquée.",
      },
      {
        level: "investigation",
        text: "Repérez les mots courts et vérifiez chaque lettre.",
      },
      { level: "assistance", text: "Repartez de Z si vous dépassez A." },
    ],
  };
}
export const nightSignal: CampaignDefinition = {
  id: "signal-de-nuit",
  title: "Signal de nuit",
  subtitle: "Campagne II",
  synopsis:
    "Les écoutes d’Alba Njo révèlent une seconde station clandestine. Retrouvez son relais avant l’aube.",
  missions: [
    mission(
      1,
      "Le relais muet",
      "LE POSTE DU PORT NE REPOND PLUS",
      5,
      [
        "Alba Njo, opératrice de veille, signale la disparition d’un relais sur la côte.",
        "Un message court a été intercepté sur le canal de secours.",
      ],
      [
        "Le poste du port a cessé de répondre. Une embarcation rejoint la digue.",
      ],
    ),
    mission(
      2,
      "La digue",
      "UNE LUMIERE INDIQUE LE PASSAGE",
      11,
      [
        "Une lueur apparaît sur la carte des écoutes. Le message indique comment atteindre le relais.",
      ],
      ["Une lumière guide l’équipe vers un escalier de service sous la digue."],
    ),
    {
      ...mission(
        3,
        "Le code du guetteur",
        "LE RELAIS EMET SOUS LE NOM DE VEILLE",
        7,
        [
          "Silas Kern a retrouvé un relevé du guetteur. Le décalage est dissimulé dans les heures du registre.",
        ],
        [
          "Un ancien indicatif de la station a été réutilisé. L’opérateur n’est pas celui que nous cherchions.",
        ],
      ),
      key: "hidden" as const,
      enigma: {
        type: "logic",
        prompt:
          "Soustrayez le numéro du premier poste du numéro du dernier poste.",
        evidence: [
          {
            kind: "log",
            title: "Registre des postes",
            head: ["Heure", "Poste"],
            rows: [
              ["22:10", "4"],
              ["23:05", "8"],
              ["00:15", "11"],
            ],
          },
        ],
        question: "Quelle est la différence ?",
      },
      hints: [
        {
          level: "orientation",
          text: "Seules les lignes du début et de la fin sont utiles.",
        },
        {
          level: "investigation",
          text: "Le premier poste porte le numéro 4 et le dernier le numéro 11.",
        },
        { level: "assistance", text: "Calculez 11 moins 4." },
      ],
    },
    mission(
      4,
      "L’aube",
      "LA STATION EST SECURISEE ATTENDEZ NOS ORDRES",
      3,
      [
        "L’équipe est entrée dans le relais. Déchiffrez son dernier message avant l’aube.",
      ],
      [
        "Le relais est sécurisé. Alba conserve l’enregistrement pour la prochaine enquête.",
        "Signal de nuit terminé.",
      ],
    ),
  ],
};
