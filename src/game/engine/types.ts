import type { AlgorithmRef } from "../crypto/types";

/* ------------------------------------------------------------------ */
/*  Modèle de contenu : tout ce qui décrit une mission est une donnée. */
/*  Aucun composant React ne contient de condition propre à un niveau. */
/* ------------------------------------------------------------------ */

export type EnigmaType =
  | "logic" // devinette logique
  | "sequence" // suite numérique
  | "document" // message caché dans un document
  | "visual" // observation d'indices visuels
  | "crossref"; // recoupement de plusieurs informations

export const ENIGMA_TYPE_LABEL: Record<EnigmaType, string> = {
  logic: "Déduction logique",
  sequence: "Suite numérique",
  document: "Document intercepté",
  visual: "Observation visuelle",
  crossref: "Recoupement",
};

/** Pièce versée au dossier d'une énigme. */
export type EvidenceItem =
  | { kind: "note"; title: string; lines: string[]; meta?: string }
  | { kind: "letter"; title: string; lines: string[]; meta?: string }
  | { kind: "log"; title: string; rows: string[][]; head?: string[]; meta?: string }
  | { kind: "image"; title: string; visual: string; alt: string; meta?: string };

export interface Enigma {
  type: EnigmaType;
  /** Pourquoi le joueur cherche une clé, dans la fiction. */
  prompt: string;
  evidence: EvidenceItem[];
  /** Question posée au joueur pour obtenir la clé. */
  question: string;
}

export type HintLevel = "orientation" | "investigation" | "assistance";

export const HINT_LEVEL_LABEL: Record<HintLevel, string> = {
  orientation: "Orientation",
  investigation: "Investigation",
  assistance: "Assistance",
};

export interface Hint {
  level: HintLevel;
  text: string;
}

export interface AnswerRules {
  ignoreCase: boolean;
  ignoreAccents: boolean;
  /** Traite la ponctuation comme un séparateur (L'AGENCE ≡ L AGENCE). */
  ignorePunctuation: boolean;
  collapseWhitespace: boolean;
}

export interface SuccessConditions {
  /** Le message en clair doit être restitué. */
  requirePlaintext: true;
  answerRules: AnswerRules;
}

export interface MissionDefinition {
  id: string;
  number: number;
  title: string;
  /** Contexte narratif affiché dans le terminal. */
  briefing: string[];
  algorithm: AlgorithmRef;
  /** Message en clair (connu localement ; ne sera plus envoyé au client avec l'API). */
  plaintext: string;
  /** "given" : clé affichée. "hidden" : à déduire via l'énigme. */
  key: "given" | "hidden";
  enigma?: Enigma;
  hints: Hint[];
  success: SuccessConditions;
  /** Révélation narrative après réussite. */
  debrief: string[];
  /** Missions requises pour débloquer celle-ci. Par défaut : la précédente. */
  requires?: string[];
}

export interface CampaignDefinition {
  id: string;
  title: string;
  subtitle: string;
  synopsis: string;
  missions: MissionDefinition[];
}

/* ------------------------------------------------------------------ */
/*  Vue « client » d'une mission : ce que l'API renverra.             */
/*  Elle ne contient ni le texte clair, ni la clé si elle est cachée. */
/* ------------------------------------------------------------------ */

export interface MissionView {
  id: string;
  campaignId: string;
  number: number;
  title: string;
  briefing: string[];
  algorithmId: string;
  algorithmLabel: string;
  ciphertext: string;
  key: { visibility: "given"; label: string; value: number } | { visibility: "hidden" };
  enigma?: Enigma;
  hintCount: number;
  hintLevels: HintLevel[];
  answerRules: AnswerRules;
}

export interface MissionSummary {
  id: string;
  number: number;
  title: string;
  keyHidden: boolean;
  enigmaType?: EnigmaType;
  /** Missions à terminer avant de pouvoir jouer celle-ci. */
  requires: string[];
}
