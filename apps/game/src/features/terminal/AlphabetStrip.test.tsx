import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AlphabetStrip } from "./AlphabetStrip";
import { FACADE_WINDOWS } from "../../ui/art/Facade";
import { operationCesar } from "../../game/content/operationCesar";
import { shiftOf } from "../../game/engine/missionEngine";

describe("Outil Alphabet", () => {
  it("affiche uniquement les 26 lettres, sans chiffres ni correspondance", () => {
    const { container } = render(<AlphabetStrip />);
    expect(container.textContent).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    expect(container.querySelectorAll("li")).toHaveLength(26);
  });
});

describe("Énigme visuelle (mission 13)", () => {
  it("le nombre de fenêtres allumées correspond à la clé", () => {
    const lit = FACADE_WINDOWS.flat().filter(Boolean).length;
    expect(lit).toBe(shiftOf(operationCesar.missions[12]));
  });
});
