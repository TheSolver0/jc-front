import { newProgress, type PlayerProgress } from "./model";

/**
 * Persistance locale (localStorage). Toutes les lectures/écritures sont
 * protégées : navigation privée, stockage plein ou bloqué ne doivent jamais
 * casser le jeu — on retombe alors sur un état en mémoire.
 */

const PROGRESS_KEY = "jc.progress.v1";
const SETTINGS_KEY = "jc.settings.v1";

export interface Settings {
  sound: boolean;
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
  sound: true,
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

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage indisponible : on continue en mémoire */
  }
}

export function loadProgress(): PlayerProgress {
  const p = read<PlayerProgress>(PROGRESS_KEY);
  if (p && p.schema === 1 && p.agent && p.campaigns) return p;
  return newProgress();
}

export function saveProgress(p: PlayerProgress): void {
  write(PROGRESS_KEY, p);
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(PROGRESS_KEY);
  } catch {
    /* ignore */
  }
}

export function loadSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...(read<Partial<Settings>>(SETTINGS_KEY) ?? {}) };
}

export function saveSettings(s: Settings): void {
  write(SETTINGS_KEY, s);
}
