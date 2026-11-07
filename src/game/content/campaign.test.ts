import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { caesarShift } from "../crypto/caesar";
import { checkPlaintext, shiftOf, toMissionView } from "../engine/missionEngine";
import { EXERCISE } from "../tutorial/tutorial";
import { operationCesar } from "./operationCesar";

const [m1, ...rest] = operationCesar.missions;

describe("Mission 1 — Première transmission", () => {
  it("KHOOR, clé 3, réponse HELLO", () => {
    expect(m1.title).toBe("Première transmission");
    expect(shiftOf(m1)).toBe(3);
    expect(m1.key).toBe("given");
    expect(toMissionView(operationCesar, m1).ciphertext).toBe("KHOOR");
    expect(checkPlaintext(m1, "hello")).toBe(true);
    expect(checkPlaintext(m1, "HELO")).toBe(false);
  });
  it("le contexte demandé est repris tel quel", () => {
    expect(m1.briefing[0]).toBe(
      "Agent, nous allons tester votre capacité à déchiffrer une transmission. La clé est déjà connue.",
    );
  });
  it("les indices restent exacts", () => {
    expect(caesarShift("K", -3)).toBe("H");
    expect(caesarShift("KHO", -3)).toBe("HEL");
  });
  it("diffère de l'exercice du tutoriel", () => {
    expect(m1.plaintext).not.toBe(EXERCISE.plaintext);
  });
});

describe("Missions 2 à 15 inchangées", () => {
  it("empreinte du contenu", () => {
    const fp = createHash("sha256").update(JSON.stringify(rest)).digest("hex").slice(0, 16);
    // Toute modification volontaire des missions 2 à 15 doit mettre à jour cette empreinte.
    expect(fp).toBe("2f9c6a577a006c54");
  });
});
