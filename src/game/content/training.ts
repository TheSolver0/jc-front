import { caesarShift } from "../crypto/caesar";

/** Liste de mots du jeu d'origine (legacy/main.js), conservée telle quelle. */
export const TRAINING_WORDS = [
  "HELLO",
  "WORLD",
  "JULES",
  "CESAR",
  "ENCRYPT",
  "DECRYPT",
  "SECRET",
  "PUZZLE",
  "GAME",
  "FUN",
] as const;

export interface TrainingRound {
  plaintext: string;
  shift: number;
  ciphertext: string;
}

/**
 * Le jeu d'origine tirait un décalage entre 1 et 26. Un décalage de 26
 * laisse le mot inchangé : on tire donc entre 1 et 25 (seule modification).
 */
export function newTrainingRound(rand: () => number = Math.random, previous?: string): TrainingRound {
  let plaintext: string;
  do {
    plaintext = TRAINING_WORDS[Math.floor(rand() * TRAINING_WORDS.length)];
  } while (previous && plaintext === previous && TRAINING_WORDS.length > 1 && rand() < 0.9);
  const shift = Math.floor(rand() * 25) + 1;
  return { plaintext, shift, ciphertext: caesarShift(plaintext, shift) };
}
