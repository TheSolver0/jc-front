import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GameProvider } from "../../app/GameProvider";
import { TutorialScreen } from "./TutorialScreen";

const settings = () =>
  JSON.parse(localStorage.getItem("jc.settings.v1") ?? "{}");
const setup = (props: { offer: boolean; returnTo?: string }) =>
  render(
    <GameProvider>
      <TutorialScreen {...props} />
    </GameProvider>,
  );

afterEach(cleanup);

beforeEach(() => {
  localStorage.clear();
  window.location.hash = "#/initiation";
});

describe("Écran d'initiation", () => {
  it("propose l'initiation et permet de commencer directement", async () => {
    setup({ offer: true, returnTo: "oc-01" });
    expect(
      screen.getByText(/souhaitez-vous recevoir une initiation rapide/),
    ).toBeTruthy();
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Commencer directement" }),
      ),
    );
    expect(settings().tutorialDeclined).toBe(true);
    expect(settings().tutorialDone).toBe(false);
    expect(window.location.hash).toBe("#/mission/oc-01");
  });

  it("se parcourt, revient en arrière et enregistre son achèvement", async () => {
    setup({ offer: true, returnTo: "oc-01" });
    fireEvent.click(
      screen.getByRole("button", { name: /Suivre l'initiation/ }),
    );
    expect(screen.getByText(/nombre fixe de positions/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Continuer/ }));
    expect(screen.getByText(/La clé indique/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Étape précédente/ }));
    expect(screen.getByText(/nombre fixe de positions/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Continuer/ }));
    fireEvent.click(screen.getByRole("button", { name: /Continuer/ }));
    expect(screen.getByText("ERQMRXU")).toBeTruthy();

    const input = screen.getByLabelText("Votre déchiffrement");
    fireEvent.change(input, { target: { value: "BXNJOUR" } });
    fireEvent.click(screen.getByRole("button", { name: "Vérifier" }));
    expect(screen.getByText(/Presque/)).toBeTruthy();
    expect(settings().tutorialDone).toBeFalsy();

    fireEvent.change(input, { target: { value: "bonjour" } });
    fireEvent.click(screen.getByRole("button", { name: "Vérifier" }));
    expect(screen.getByText(/Excellent, agent/)).toBeTruthy();
    expect(settings().tutorialDone).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /Terminer/ }));
    expect(
      screen.getByText(
        "Initiation terminée. Votre première transmission vous attend.",
      ),
    ).toBeTruthy();
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: /Lancer la mission/ }),
      ),
    );
    expect(window.location.hash).toBe("#/mission/oc-01");
  });

  it("peut être relancée sans proposition et quittée à tout moment", () => {
    localStorage.setItem(
      "jc.settings.v1",
      JSON.stringify({ tutorialDone: true }),
    );
    setup({ offer: false, returnTo: "oc-05" });
    expect(screen.queryByText(/souhaitez-vous/)).toBeNull();
    expect(screen.getByText(/nombre fixe de positions/)).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Quitter l'initiation" }),
    );
    expect(window.location.hash).toBe("#/mission/oc-05");
    expect(settings().tutorialDone).toBe(true);
  });
});
