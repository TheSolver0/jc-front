import type { AnswerRules } from "./types";

/** Règles de la campagne : seules les lettres comptent vraiment. */
export const DEFAULT_RULES: AnswerRules = {
  ignoreCase: true,
  ignoreAccents: true,
  ignorePunctuation: true,
  collapseWhitespace: true,
};

/**
 * Règles du jeu d'origine (legacy/main.js) : trim + majuscules.
 * Utilisées par l'entraînement libre.
 */
export const LEGACY_RULES: AnswerRules = {
  ignoreCase: true,
  ignoreAccents: false,
  ignorePunctuation: false,
  collapseWhitespace: false,
};

export function normalizeAnswer(input: string, rules: AnswerRules): string {
  let s = input.trim();
  if (rules.ignoreCase) s = s.toUpperCase();
  if (rules.ignoreAccents) s = s.normalize("NFD").replace(/[̀-ͯ]/g, "");
  // Apostrophes et tirets typographiques des claviers mobiles.
  s = s.replace(/[‘’ʼ]/g, "'").replace(/[‐-―]/g, "-");
  if (rules.ignorePunctuation) s = s.replace(/[^\p{L}\p{N}\s]/gu, " ");
  if (rules.collapseWhitespace || rules.ignorePunctuation) s = s.replace(/\s+/g, " ").trim();
  return s;
}

export function answersMatch(input: string, expected: string, rules: AnswerRules): boolean {
  return normalizeAnswer(input, rules) === normalizeAnswer(expected, rules);
}

/** Nombre de lettres A–Z, pour le compteur d'aide à la saisie. */
export function countLetters(text: string): number {
  return (text.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().match(/[A-Z]/g) ?? [])
    .length;
}

export function parseKey(input: string): number | null {
  const n = Number.parseInt(input.trim(), 10);
  if (!Number.isFinite(n) || String(n) !== input.trim().replace(/^0+(?=\d)/, "")) return null;
  return n;
}
