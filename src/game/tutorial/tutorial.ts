import { caesarShift } from "../crypto/caesar";

/**
 * Initiation au protocole César : contenu et logique, indépendants des
 * missions (aucun score, aucun déblocage). Les démonstrations ne portent que
 * sur quelques lettres d'exemple : ce n'est pas un déchiffreur.
 */

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const TUTORIAL_KEY = 3;

/** Lettres de l'étape « Principe » (chiffrement : A → D, B → E, C → F). */
export const PRINCIPLE_LETTERS = ["A", "B", "C"] as const;

/** Lettres de l'étape « La clé » (déchiffrement : on recule de 3). */
export const KEY_DEMO_LETTERS = ["E", "H", "C"] as const;

export const EXERCISE = {
  plaintext: "BONJOUR",
  key: TUTORIAL_KEY,
  ciphertext: caesarShift("BONJOUR", TUTORIAL_KEY), // ERQMRXU
};

/** Lettres traversées en avançant (+) ou reculant (−) de `steps` positions. */
export function walk(letter: string, steps: number): string[] {
  const start = ALPHABET.indexOf(letter.toUpperCase());
  if (start < 0) return [];
  const dir = Math.sign(steps);
  const out: string[] = [];
  for (let i = 1; i <= Math.abs(steps); i++) out.push(ALPHABET[(((start + dir * i) % 26) + 26) % 26]);
  return out;
}

export type ExerciseFeedback =
  | { kind: "empty" }
  | { kind: "correct" }
  | { kind: "length"; expected: number; got: number }
  | { kind: "letter"; position: number; cipher: string; expected: string; got: string; path: string[] };

/**
 * Compare la réponse au mot attendu et explique la première erreur,
 * lettre par lettre, sans pénalité.
 */
export function checkExercise(answer: string): ExerciseFeedback {
  const got = answer
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  const expected = EXERCISE.plaintext;
  if (!got) return { kind: "empty" };
  if (got === expected) return { kind: "correct" };
  for (let i = 0; i < Math.min(got.length, expected.length); i++) {
    if (got[i] !== expected[i]) {
      const cipher = EXERCISE.ciphertext[i];
      return { kind: "letter", position: i, cipher, expected: expected[i], got: got[i], path: walk(cipher, -EXERCISE.key) };
    }
  }
  return { kind: "length", expected: expected.length, got: got.length };
}
