import { useEffect, useRef, useState } from "react";
import type { MatchView } from "@jc/contracts";
import { navigate } from "../../app/router";
import { isAvatar } from "../../game/progress/identity";
import { Button, TopBar } from "../../ui/components";
import { Emblem } from "../agent/Emblem";
import { currentLogin } from "../account/cloud";
import { answerMatch, readMatch } from "./api";
import { sfx } from "../../audio/sfx";
import "./matches.css";

export function MatchScreen({ id }: { id: string }) {
  const [match, show] = useState<MatchView | null>(null);
  const [selected, select] = useState(0);
  const [answer, write] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const offset = useRef(0),
    version = useRef(0);
  function accept(value: MatchView) {
    offset.current = Date.parse(value.serverNow) - Date.now();
    setNow(Date.now() + offset.current);
    show(value);
  }
  useEffect(() => {
    const ticker = setInterval(() => setNow(Date.now() + offset.current), 200);
    return () => clearInterval(ticker);
  }, []);
  useEffect(() => {
    if (pending) return;
    let active = true,
      timer: ReturnType<typeof setTimeout>;
    async function poll() {
      const received = version.current;
      try {
        const value = await readMatch(id);
        if (active && received === version.current) {
          accept(value);
          setError("");
        }
      } catch (e) {
        if (active && received === version.current)
          setError(e instanceof Error ? e.message : "Connexion interrompue.");
      } finally {
        if (active && currentLogin()) timer = setTimeout(poll, 1500);
      }
    }
    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, pending]);
  const question = match?.questions.find((q) => q.index === selected);
  const ready =
    match?.phase === "playing" &&
    now < Date.parse(match.endsAt) &&
    !!question &&
    !question.solved &&
    question.attempts < 3;
  const seconds = match
    ? Math.max(
        0,
        Math.ceil(
          (Date.parse(
            match.phase === "countdown" ? match.startsAt : match.endsAt,
          ) -
            now) /
            1000,
        ),
      )
    : 0;
  const sorted = [...(match?.players ?? [])].sort((a, b) => b.score - a.score);
  async function submit() {
    if (!ready || pending || !answer.trim()) return;
    version.current++;
    setPending(true);
    setFeedback("");
    setError("");
    try {
      const result = await answerMatch(
        id,
        selected,
        answer,
        crypto.randomUUID(),
      );
      accept(result.match);
      setFeedback(
        result.correct
          ? "Transmission déchiffrée · +100 points"
          : "Réponse incorrecte.",
      );
      if (result.correct) {
        sfx.play("success");
        write("");
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Vérifiez votre score avant de réessayer.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="screen rooms match">
      <TopBar
        eyebrow="JC · Interceptions compétitives"
        title="Course au chiffre"
        onBack={() => navigate({ name: "rooms" })}
      />
      <main className="screen__content rooms__content screen-enter">
        {!currentLogin() ? (
          <section className="rooms__panel">
            <p>Reconnectez-vous pour reprendre la partie.</p>
            <Button onClick={() => navigate({ name: "settings" })}>
              Accéder à mon compte
            </Button>
          </section>
        ) : !match ? (
          <section className="rooms__panel">
            <p>{error || "Chargement de la partie…"}</p>
          </section>
        ) : (
          <>
            <section className="rooms__panel match__header">
              <div>
                <span className="label label--cyan">
                  {match.phase === "finished"
                    ? "Débriefing"
                    : match.phase === "countdown"
                      ? "Départ imminent"
                      : "Interceptions en cours"}
                </span>
                <h1>
                  {match.phase === "finished"
                    ? "Résultat de la manche"
                    : match.phase === "countdown"
                      ? "À vos postes"
                      : "Déchiffrez les transmissions"}
                </h1>
                <p>
                  Cinq messages · 100 points par message · 3 essais par
                  transmission
                </p>
              </div>
              {match.phase !== "finished" && (
                <div className="mono match__timer" role="timer">
                  {Math.floor(seconds / 60) +
                    ":" +
                    String(seconds % 60).padStart(2, "0")}
                </div>
              )}
            </section>
            <div className="match__grid">
              <section className="rooms__panel" aria-label="Score de la partie">
                <h2>
                  {match.phase === "finished"
                    ? "Classement de la manche"
                    : "Scores"}
                </h2>
                {sorted.map((p) => (
                  <article className="match__player" key={p.id}>
                    <Emblem avatar={isAvatar(p.avatar) ? p.avatar : "owl"} />
                    <div>
                      <strong>{p.alias}</strong>
                      <small>
                        {p.id === match.selfId
                          ? "Vous"
                          : match.phase === "finished"
                            ? "Place " +
                              (1 +
                                sorted.filter((other) => other.score > p.score)
                                  .length)
                            : "Agent"}
                      </small>
                    </div>
                    <strong className="mono">{p.score}</strong>
                  </article>
                ))}
              </section>
              <section className="rooms__panel match__terminal">
                {match.phase === "countdown" ? (
                  <p>Le serveur ouvre les cinq messages au signal de départ.</p>
                ) : match.phase === "finished" ? (
                  <>
                    <h2>
                      {sorted.find((p) => p.id === match.selfId)?.score ===
                        sorted[0]?.score && !!sorted[0]?.score
                        ? "Mission gagnée"
                        : "Mission terminée"}
                    </h2>
                    <p>
                      Résultat enregistré au serveur. Les scores à égalité
                      partagent la même place.
                    </p>
                    <Button
                      variant="primary"
                      onClick={() => navigate({ name: "rooms" })}
                    >
                      Retour au salon
                    </Button>
                    <Button onClick={() => navigate({ name: "records" })}>
                      Classement et décorations
                    </Button>
                  </>
                ) : (
                  <>
                    <nav
                      className="match__questions"
                      aria-label="Transmissions"
                    >
                      {match.questions.map((q) => (
                        <button
                          key={q.index}
                          aria-pressed={q.index === selected}
                          onClick={() => {
                            select(q.index);
                            write("");
                            setFeedback("");
                          }}
                          disabled={pending}
                          className={
                            q.solved
                              ? "solved"
                              : q.attempts >= 3
                                ? "exhausted"
                                : ""
                          }
                        >
                          {q.index + 1}
                          {q.solved ? " ✓" : q.attempts >= 3 ? " · ×" : ""}
                        </button>
                      ))}
                    </nav>
                    {question && (
                      <>
                        <span className="label label--amber">
                          Clé de César · {question.shift}
                        </span>
                        <p className="match__cipher mono">
                          {question.ciphertext}
                        </p>
                        <small>
                          {question.solved
                            ? "Déchiffrée"
                            : question.attempts >= 3
                              ? "Tentatives épuisées"
                              : 3 - question.attempts + " essais restants"}
                        </small>
                        {ready && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void submit();
                            }}
                          >
                            <label htmlFor="match-answer">
                              Message en clair
                            </label>
                            <input
                              id="match-answer"
                              className="field"
                              value={answer}
                              maxLength={240}
                              autoComplete="off"
                              spellCheck={false}
                              disabled={pending || !!error}
                              onChange={(e) => write(e.target.value)}
                            />
                            <Button
                              type="submit"
                              variant="primary"
                              disabled={pending || !answer.trim() || !!error}
                            >
                              Transmettre
                            </Button>
                          </form>
                        )}
                        <div role="status">{feedback}</div>
                      </>
                    )}
                  </>
                )}
              </section>
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="rooms__notice">
            {error} · Actualisation automatique
          </p>
        )}
      </main>
    </div>
  );
}
