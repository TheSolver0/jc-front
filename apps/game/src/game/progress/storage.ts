import { newProgress, type PlayerProgress } from "./model";
import { CAMPAIGNS, DEFAULT_CAMPAIGN_ID } from "../content";

/**
 * Persistance locale (localStorage). Toutes les lectures/écritures sont
 * protégées : navigation privée, stockage plein ou bloqué ne doivent jamais
 * casser le jeu — on retombe alors sur un état en mémoire.
 */

const PROGRESS_KEY = "jc.progress.v1";
const PREVIOUS_KEY = "jc.progress.previous.v1";
const SETTINGS_KEY = "jc.settings.v1";

export interface Settings {
  campaignId: string;
  language: "fr" | "en";
  sound: boolean;
  music: number;
  voice: number;
  classic: boolean;
  volume: number; // 0..1
  /** "system" suit prefers-reduced-motion. */
  motion: "system" | "reduced" | "full";
  textSize: "normal" | "large";
  introSeen: boolean;
  /** Initiation au protocole César terminée (exercice réussi). */
  tutorialDone: boolean;
  /** Le joueur a choisi « Commencer directement » : ne plus la proposer. */
  tutorialDeclined: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  campaignId: DEFAULT_CAMPAIGN_ID,
  language: "fr",
  sound: true,
  music: 0.65,
  voice: 1,
  classic: import.meta.env.VITE_INTRO === "classic",
  volume: 0.7,
  motion: "system",
  textSize: "normal",
  introSeen: false,
  tutorialDone: false,
  tutorialDeclined: false,
};

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const current = JSON.parse(raw);
      if (!current || typeof current !== "object" || Array.isArray(current))
        return false;
      if (key === PROGRESS_KEY && !valid(current)) return false;
    }
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function valid(p: PlayerProgress) {
  return (
    p?.schema === 1 &&
    typeof p.agent?.codename === "string" &&
    p.campaigns &&
    typeof p.campaigns === "object" &&
    !Array.isArray(p.campaigns) &&
    Object.values(p.campaigns).every(
      (c) =>
        c?.missions &&
        typeof c.missions === "object" &&
        !Array.isArray(c.missions) &&
        Object.values(c.missions).every(
          (m) =>
            m &&
            Number.isInteger(m.hintsRevealed) &&
            m.hintsRevealed >= 0 &&
            m.hintsRevealed <= 100,
        ),
    )
  );
}
export function loadProgress(): PlayerProgress {
  const p = read<PlayerProgress>(PROGRESS_KEY);
  if (p && valid(p)) return p;
  return newProgress();
}

export function saveProgress(p: PlayerProgress) {
  return write(PROGRESS_KEY, p);
}

export function previousProgress() {
  return read<PlayerProgress>(PREVIOUS_KEY);
}

export function replaceProgress(current: PlayerProgress, next: PlayerProgress) {
  const raw = localStorage.getItem(PROGRESS_KEY);
  if (raw !== JSON.stringify(current)) {
    throw Error(
      "La sauvegarde a changé. Rechargez la page avant de continuer.",
    );
  }
  if (!valid(next)) throw Error("Progression incompatible");
  localStorage.setItem(PREVIOUS_KEY, raw);
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(PREVIOUS_KEY);
    localStorage.removeItem(PROGRESS_KEY);
  } catch {
    /* ignore */
  }
}

export function loadSettings(): Settings {
  const stored = read<Partial<Settings>>(SETTINGS_KEY);
  const settings = { ...DEFAULT_SETTINGS, ...stored };
  if (!CAMPAIGNS.some((c) => c.id === settings.campaignId))
    settings.campaignId = DEFAULT_CAMPAIGN_ID;
  if (settings.language !== "en") settings.language = "fr";
  for (const key of ["volume", "music", "voice"] as const) {
    if (
      !Number.isFinite(settings[key]) ||
      settings[key] < 0 ||
      settings[key] > 1
    )
      settings[key] = DEFAULT_SETTINGS[key];
  }
  return settings;
}

export function saveSettings(s: Settings) {
  return write(SETTINGS_KEY, s);
}
