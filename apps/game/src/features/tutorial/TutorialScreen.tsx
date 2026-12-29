import { useState, type FormEvent } from "react";
import { sfx } from "../../audio/sfx";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import { useCampaign } from "../../app/useCampaign";
import { CHARACTERS } from "../../cinematics/characters";
import { Portrait } from "../../cinematics/Portrait";
import { DEFAULT_CAMPAIGN_ID } from "../../game/content";
import {
  checkExercise,
  EXERCISE,
  KEY_DEMO_LETTERS,
  PRINCIPLE_LETTERS,
  TUTORIAL_KEY,
  type ExerciseFeedback,
} from "../../game/tutorial/tutorial";
import { Button, TopBar } from "../../ui/components";
import { AlphabetStrip } from "../terminal/AlphabetStrip";
import { LetterWalk } from "./LetterWalk";
import "./tutorial.css";

type Step = "offer" | 1 | 2 | 3 | "done";

const STEP_TITLES = { 1: "Le principe", 2: "Comprendre la clé", 3: "Premier exercice" } as const;

/**
 * Initiation au protocole César (facultative, hors campagne).
 * Aucun score, aucun déblocage : seul son achèvement est enregistré.
 */
export function TutorialScreen({ offer, returnTo }: { offer: boolean; returnTo?: string }) {
  const { settings, updateSettings, reducedMotion } = useGame();
  const camp = useCampaign(DEFAULT_CAMPAIGN_ID);
  const supervisor = CHARACTERS.supervisor;
  const [step, setStep] = useState<Step>(offer && !settings.tutorialDone ? "offer" : 1);
  const [principle, setPrinciple] = useState<string>(PRINCIPLE_LETTERS[0]);
  const [keyLetter, setKeyLetter] = useState<string>(KEY_DEMO_LETTERS[0]);
  const [replay, setReplay] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<ExerciseFeedback | null>(null);

  // Mission vers laquelle mène l'initiation.
  const targetId = returnTo ?? camp.next?.id ?? camp.campaign?.missions[0]?.id;
  const target = camp.campaign?.missions.find((m) => m.id === targetId);
  const goMission = () =>
    targetId ? navigate({ name: "mission", id: targetId }, { replace: true }) : navigate({ name: "hq" });
  const quit = () => {
    if (step === "offer") updateSettings({ tutorialDeclined: true });
    if (offer || returnTo) goMission();
    else if (history.length > 1) history.back();
    else navigate({ name: "home" });
  };

  const go = (s: Step) => {
    sfx.play("open");
    setStep(s);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const f = checkExercise(answer);
    setFeedback(f);
    if (f.kind === "correct") {
      sfx.play("success");
      updateSettings({ tutorialDone: true });
    } else if (f.kind !== "empty") sfx.play("error");
  };

  const stepNum = typeof step === "number" ? step : null;
  const missionLabel = target ? `mission ${String(target.number).padStart(2, "0")}` : "mission";

  return (
    <div className="screen tuto">
      <TopBar
        eyebrow="Initiation · Protocole César"
        title={stepNum ? STEP_TITLES[stepNum as 1 | 2 | 3] : step === "done" ? "Initiation terminée" : "Avant la mission"}
        actions={
          step !== "done" && (
            <Button variant="ghost" icon="close" onClick={quit} aria-label="Quitter l'initiation" />
          )
        }
      />

      <div className="screen__content tuto__content">
        {stepNum && (
          <ol className="tuto__steps" aria-label={`Étape ${stepNum} sur 3`}>
            {[1, 2, 3].map((n) => (
              <li key={n} className={`tuto__badge ${n === stepNum ? "is-current" : n < stepNum ? "is-done" : ""}`}>
                <span className="mono">{n}</span>
                <span className="tuto__badge-label">{STEP_TITLES[n as 1 | 2 | 3]}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="tuto__panel screen-enter" key={String(step)}>
          {step === "offer" && (
            <section className="tuto__offer" aria-labelledby="offer-h">
              <div className="tuto__speaker">
                <Portrait character={supervisor} className="tuto__portrait" />
                <div>
                  <span className="label label--amber">{supervisor.name}</span>
                  <span className="tuto__role">{supervisor.role}</span>
                </div>
              </div>
              <p id="offer-h" className="tuto__quote">
                Agent, souhaitez-vous recevoir une initiation rapide au protocole César avant votre première mission ?
              </p>
              <p className="tuto__muted">Trois étapes, environ deux minutes. Vous pourrez la revoir plus tard.</p>
              <div className="tuto__actions">
                <Button variant="primary" size="lg" arrow onClick={() => go(1)} autoFocus>
                  Suivre l'initiation
                </Button>
                <Button
                  size="lg"
                  onClick={() => {
                    updateSettings({ tutorialDeclined: true });
                    goMission();
                  }}
                >
                  Commencer directement
                </Button>
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="tuto__step">
              <p className="tuto__lead">
                Pour chiffrer un message, on remplace chaque lettre par celle qui se trouve un nombre fixe de positions
                plus loin dans l'alphabet.
              </p>
              <p className="tuto__muted">Choisissez une lettre : avec un décalage de +{TUTORIAL_KEY}, elle avance de trois cases.</p>
              <div className="tuto__chips" role="group" aria-label="Lettre d'exemple">
                {PRINCIPLE_LETTERS.map((l) => (
                  <button key={l} className="tuto__chip" aria-pressed={principle === l} onClick={() => setPrinciple(l)}>
                    {l}
                  </button>
                ))}
              </div>
              <LetterWalk letter={principle} steps={TUTORIAL_KEY} reduced={reducedMotion} />
              <div className="tuto__compare">
                <div>
                  <span className="label label--cyan">Chiffrer</span>
                  <p>
                    On <strong>avance</strong> de la valeur de la clé.
                  </p>
                  <p className="mono tuto__ex">A → D · B → E · C → F</p>
                </div>
                <div>
                  <span className="label label--amber">Déchiffrer</span>
                  <p>
                    On <strong>recule</strong> du même nombre pour retrouver le message d'origine.
                  </p>
                  <p className="mono tuto__ex">D → A · E → B · F → C</p>
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="tuto__step">
              <div className="tuto__key">
                <span className="label label--amber">Clé</span>
                <span className="mono">{TUTORIAL_KEY}</span>
              </div>
              <p className="tuto__lead">
                La clé indique de combien de positions les lettres ont été décalées. Un message chiffré avec +
                {TUTORIAL_KEY} se déchiffre en reculant de {TUTORIAL_KEY} positions.
              </p>
              <div className="tuto__chips" role="group" aria-label="Lettre chiffrée d'exemple">
                {KEY_DEMO_LETTERS.map((l) => (
                  <button key={l} className="tuto__chip" aria-pressed={keyLetter === l} onClick={() => setKeyLetter(l)}>
                    {l}
                  </button>
                ))}
                <button className="tuto__replay" onClick={() => setReplay((n) => n + 1)}>
                  Rejouer
                </button>
              </div>
              <LetterWalk letter={keyLetter} steps={-TUTORIAL_KEY} reduced={reducedMotion} replayKey={replay} />
              <p className="tuto__note">
                L'alphabet forme une boucle : en reculant depuis A, on repart de Z. C'est le cas de la lettre C.
              </p>
            </section>
          )}

          {step === 3 && (
            <section className="tuto__step">
              <div className="tuto__exercise">
                <div>
                  <span className="label label--cyan">Message chiffré</span>
                  <p className="tuto__cipher mono">{EXERCISE.ciphertext}</p>
                </div>
                <div className="tuto__key tuto__key--small">
                  <span className="label label--amber">Clé</span>
                  <span className="mono">{EXERCISE.key}</span>
                </div>
              </div>
              <p className="tuto__muted">Reculez chaque lettre de {EXERCISE.key} positions. L'alphabet est là pour vous aider.</p>
              <AlphabetStrip />
              {feedback?.kind === "correct" ? (
                <div className="tuto__success" role="status">
                  <span className="stamp stamp--cyan">Déchiffré</span>
                  <p>
                    Excellent, agent. <span className="mono">{EXERCISE.ciphertext}</span> signifie{" "}
                    <strong className="mono">{EXERCISE.plaintext}</strong>.
                  </p>
                </div>
              ) : (
                <form className="tuto__form" onSubmit={submit}>
                  <label htmlFor="tuto-answer" className="label">
                    Votre déchiffrement
                  </label>
                  <div className="tuto__row">
                    <input
                      id="tuto-answer"
                      className="field"
                      value={answer}
                      autoCapitalize="characters"
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="done"
                      aria-describedby="tuto-feedback"
                      aria-invalid={!!feedback && feedback.kind !== "empty"}
                      onChange={(e) => setAnswer(e.target.value)}
                    />
                    <Button type="submit" variant="primary" disabled={!answer.trim()}>
                      Vérifier
                    </Button>
                  </div>
                  <p id="tuto-feedback" className="tuto__feedback" role="status">
                    {feedback?.kind === "letter" && (
                      <>
                        Presque. La lettre n° {feedback.position + 1} du message est <b className="mono">{feedback.cipher}</b>.
                        En reculant de {EXERCISE.key} :{" "}
                        <span className="mono">
                          {feedback.cipher} → {feedback.path.join(" → ")}
                        </span>
                        . Elle devient donc <b className="mono">{feedback.expected}</b>, pas{" "}
                        <b className="mono">{feedback.got}</b>.
                      </>
                    )}
                    {feedback?.kind === "length" && (
                      <>
                        Le début est juste. Le message chiffré compte {feedback.expected} lettres, votre réponse en compte{" "}
                        {feedback.got} : chaque lettre chiffrée correspond à une lettre en clair.
                      </>
                    )}
                  </p>
                </form>
              )}
            </section>
          )}

          {step === "done" && (
            <section className="tuto__offer" aria-labelledby="done-h">
              <span className="stamp stamp--cyan">Protocole César acquis</span>
              <p id="done-h" className="tuto__quote">
                Initiation terminée. Votre première transmission vous attend.
              </p>
              <div className="tuto__speaker">
                <Portrait character={supervisor} className="tuto__portrait tuto__portrait--sm" />
                <p className="tuto__muted">
                  Vous pourrez revoir l'initiation à tout moment depuis les paramètres ou les indices du terminal.
                </p>
              </div>
              <div className="tuto__actions">
                <Button variant="primary" size="lg" arrow onClick={goMission} autoFocus>
                  {returnTo && !offer ? `Reprendre la ${missionLabel}` : `Lancer la ${missionLabel}`}
                </Button>
                <Button size="lg" onClick={() => navigate({ name: "hq" })}>
                  Quartier général
                </Button>
              </div>
            </section>
          )}
        </div>

        {stepNum && (
          <nav className="tuto__nav" aria-label="Navigation de l'initiation">
            <Button variant="ghost" icon="back" onClick={() => go(stepNum === 1 ? (offer ? "offer" : 1) : ((stepNum - 1) as Step))} disabled={stepNum === 1 && !offer} aria-label="Étape précédente">
              Précédent
            </Button>
            {stepNum < 3 ? (
              <Button variant="primary" arrow onClick={() => go((stepNum + 1) as Step)}>
                Continuer
              </Button>
            ) : (
              <Button variant="primary" arrow onClick={() => go("done")} disabled={feedback?.kind !== "correct"}>
                Terminer
              </Button>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
