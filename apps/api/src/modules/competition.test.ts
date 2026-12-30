import { expect, it } from "vitest";
import {
  generateQuestions,
  normalize,
  isFinished,
  questionCount,
} from "./competition";
it("produit cinq transmissions distinctes avec une clé valide", () => {
  const questions = generateQuestions();
  expect(questions.length).toBe(questionCount);
  expect(new Set(questions.map((q) => q.answer)).size).toBe(questionCount);
  questions.forEach((q) => {
    expect(q.shift).toBeGreaterThan(0);
    expect(q.shift).toBeLessThan(26);
    expect(
      q.ciphertext.replace(/[A-Z]/g, (c) =>
        String.fromCharCode(65 + ((c.charCodeAt(0) - 65 - q.shift + 26) % 26)),
      ),
    ).toBe(q.answer);
  });
  expect(normalize("Élévation !")).toBe("ELEVATION");
});
it("détermine la fin sur l'horloge serveur", () => {
  expect(
    isFinished({ endsAt: new Date(999), finishedAt: null }, new Date(1000)),
  ).toBe(true);
  expect(
    isFinished({ endsAt: new Date(2000), finishedAt: null }, new Date(1000)),
  ).toBe(false);
});
