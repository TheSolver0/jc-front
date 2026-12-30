import { randomInt } from "node:crypto";

const phrases = [
  "LE TRAIN QUITTE LE QUAI",
  "LE COURRIER ATTEND A LA GARE",
  "LA BALISE EMET AU CREPUSCULE",
  "LE DOSSIER RESTE AU COFFRE",
  "LA CLE EST SOUS LA TABLE",
  "LA RADIO CHANGE DE CANAL",
  "LE SIGNAL VIENT DU PONT",
  "LA SOURCE ATTEND AU PORT",
  "LE MESSAGE ARRIVE PAR LA MER",
  "LE RELAIS FERME A MINUIT",
  "LA VEILLE SURVEILLE LE NORD",
  "LE TEMOIN ENTRE PAR LA COUR",
  "LE PHARE CLIGNOTE TROIS FOIS",
  "LE PAQUET EST DANS LE TRAIN",
  "LA LETTRE RESTE CACHEE",
  "LE POSTE REGARDE LE FLEUVE",
  "LA CARTE INDIQUE LE PASSAGE",
  "LE CODE OUVRE LE CASIER",
];
export const durationMs = 120_000;
export const questionCount = 5;
export const maxAttempts = 3;
export const pointsPerAnswer = 100;
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}
export type SecretQuestion = {
  ciphertext: string;
  shift: number;
  answer: string;
};
export function generateQuestions(): SecretQuestion[] {
  const pool = [...phrases];
  return Array.from({ length: questionCount }, () => {
    const answer = pool.splice(randomInt(pool.length), 1)[0];
    const shift = randomInt(1, 26);
    const ciphertext = answer.replace(/[A-Z]/g, (c) =>
      String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + shift) % 26)),
    );
    return { ciphertext, shift, answer };
  });
}
export function isFinished(
  match: { endsAt: Date; finishedAt: Date | null },
  now = new Date(),
) {
  return !!match.finishedAt || match.endsAt <= now;
}
