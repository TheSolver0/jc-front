import { describe, expect, it } from "vitest";
import { caesarShift } from "../crypto/caesar";
import { checkExercise, EXERCISE, KEY_DEMO_LETTERS, PRINCIPLE_LETTERS, walk } from "./tutorial";

describe("Initiation : exemples", () => {
  it("A, B, C deviennent D, E, F avec +3", () => {
    expect(PRINCIPLE_LETTERS.map((l) => walk(l, 3).at(-1))).toEqual(["D", "E", "F"]);
    expect(caesarShift("ABC", 3)).toBe("DEF");
  });
  it("le déchiffrement recule et boucle de A vers Z", () => {
    expect(walk("C", -3)).toEqual(["B", "A", "Z"]);
    expect(KEY_DEMO_LETTERS.map((l) => walk(l, -3).at(-1))).toEqual(["B", "E", "Z"]);
  });
  it("exercice : ERQMRXU, clé 3, réponse BONJOUR", () => {
    expect(EXERCISE.ciphertext).toBe("ERQMRXU");
    expect(caesarShift(EXERCISE.ciphertext, -3)).toBe("BONJOUR");
  });
});

describe("Initiation : correction de l'exercice", () => {
  it("accepte BONJOUR quelle que soit la casse ou les espaces", () => {
    expect(checkExercise(" bonjour ").kind).toBe("correct");
    expect(checkExercise("Bon jour").kind).toBe("correct");
  });
  it("explique la première lettre fausse, avec le trajet", () => {
    expect(checkExercise("BXNJOUR")).toEqual({
      kind: "letter",
      position: 1,
      cipher: "R",
      expected: "O",
      got: "X",
      path: ["Q", "P", "O"],
    });
  });
  it("signale une longueur différente et une saisie vide", () => {
    expect(checkExercise("BON")).toEqual({ kind: "length", expected: 7, got: 3 });
    expect(checkExercise("  ").kind).toBe("empty");
  });
});
