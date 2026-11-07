import type { CipherAlgorithm } from "./types";

export interface CaesarParams {
  shift: number;
}

const A = 65;

/**
 * Règle historique du jeu (cf. legacy/main.js) : seules les lettres A–Z
 * sont décalées ; espaces, ponctuation et chiffres restent inchangés.
 * Le texte est passé en majuscules au préalable (les messages du jeu le sont déjà).
 */
export function caesarShift(text: string, shift: number): string {
  const s = ((shift % 26) + 26) % 26;
  let out = "";
  for (const ch of text.toUpperCase()) {
    const code = ch.charCodeAt(0);
    if (code >= A && code <= A + 25) {
      out += String.fromCharCode(((code - A + s) % 26) + A);
    } else {
      out += ch;
    }
  }
  return out;
}

export const caesar: CipherAlgorithm<CaesarParams> = {
  id: "caesar",
  label: "Chiffre de César",
  encrypt: (plaintext, { shift }) => caesarShift(plaintext, shift),
  decrypt: (ciphertext, { shift }) => caesarShift(ciphertext, -shift),
  describeKey: ({ shift }) => `Décalage : ${shift}`,
};
