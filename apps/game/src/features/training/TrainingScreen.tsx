import { useText } from "../../app/i18n";
import { useState, type FormEvent } from "react";
import { sfx } from "../../audio/sfx";
import { navigate } from "../../app/router";
import {
  newTrainingRound,
  type TrainingRound,
} from "../../game/content/training";
import { answersMatch, LEGACY_RULES } from "../../game/engine/answer";
import { Button, Frame, TopBar } from "../../ui/components";
import { AlphabetStrip } from "../terminal/AlphabetStrip";
import "./training.css";

/**
 * Entraînement libre : le jeu d'origine (mot aléatoire, décalage affiché,
 * bouton « Solution »), dans la nouvelle interface.
 */
export function TrainingScreen() {
  const t = useText();
  const [round, setRound] = useState<TrainingRound>(() => newTrainingRound());
  const [answer, setAnswer] = useState("");
  const [state, setState] = useState<"idle" | "wrong" | "right" | "revealed">(
    "idle",
  );
  const [alphabet, setAlphabet] = useState(true);
  const [score, setScore] = useState(0);

  const next = () => {
    setRound((r) => newTrainingRound(Math.random, r.plaintext));
    setAnswer("");
    setState("idle");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;
    if (answersMatch(answer, round.plaintext, LEGACY_RULES)) {
      sfx.play("success");
      setState("right");
      if (state !== "revealed") setScore((s) => s + 1);
    } else {
      sfx.play("error");
      setState("wrong");
    }
  };

  return (
    <div className="screen training">
      <TopBar
        eyebrow={t("Hors campagne")}
        title={t("Entraînement libre")}
        onBack={() => navigate({ name: "home" })}
      />
      <div className="screen__content training__content screen-enter">
        <p className="training__intro">
          {t(
            "Un mot chiffré, un décalage connu. Exercez-vous librement : rien n'est enregistré.",
          )}
        </p>

        <Frame
          label={t("Message codé")}
          accent="cyan"
          aside={
            <span className="mono training__score">
              {t("Réussites : ")}
              {score}
            </span>
          }
        >
          <p className="training__cipher mono">{round.ciphertext}</p>
          <div className="training__key">
            <span className="label label--amber">{t("Indice d'encodage")}</span>
            <span className="mono">
              {t("Décalage ")}
              {round.shift}
            </span>
          </div>
        </Frame>

        <div className="training__alpha">
          <button
            type="button"
            className="training__alpha-toggle"
            onClick={() => setAlphabet((v) => !v)}
            aria-expanded={alphabet}
          >
            {alphabet ? t("Masquer l'alphabet") : t("Afficher l'alphabet")}
          </button>
          {alphabet && <AlphabetStrip />}
        </div>

        <form className="training__form" onSubmit={submit}>
          <label htmlFor="training-answer" className="label">
            {t("Entrez le message décodé")}
          </label>
          <input
            id="training-answer"
            className="field"
            value={answer}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={state === "wrong"}
            disabled={state === "right"}
            onChange={(e) => {
              setAnswer(e.target.value);
              if (state === "wrong") setState("idle");
            }}
          />
          <p className={`training__feedback is-${state}`} role="status">
            {state === "wrong" && t("Dommage, essayez encore.")}
            {state === "right" &&
              t("Bravo ! Vous avez trouvé la bonne réponse.")}
            {state === "revealed" && (
              <>
                {t("Réponse correcte : ")}
                <strong className="mono">{round.plaintext}</strong>
              </>
            )}
          </p>
          <div className="training__actions">
            {state === "right" ? (
              <Button variant="primary" arrow onClick={next}>
                {t("Nouveau message")}
              </Button>
            ) : (
              <>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!answer.trim()}
                >
                  {t("Envoyer")}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setState("revealed")}
                  disabled={state === "revealed"}
                >
                  {t("Solution")}
                </Button>
                <Button variant="ghost" onClick={next}>
                  {t("Passer")}
                </Button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
