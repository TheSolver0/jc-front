import { useEffect, useState } from "react";
import type { CompetitionStats } from "@jc/contracts";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import { profile } from "../../game/progress/identity";
import { DEFAULT_CAMPAIGN_ID } from "../../game/content";
import { Button, TopBar } from "../../ui/components";
import { currentLogin } from "../account/cloud";
import {
  competitionStats,
  leaderboardPreference,
  matchHistory,
  type MatchHistory,
} from "../matches/api";
import "../matches/matches.css";
import "./records.css";
import { sandboxState } from "../shop/ShopScreen";
export function RecordsScreen() {
  const { progress } = useGame();
  const count = profile(progress).completed;
  const solo = Object.values(
    progress.campaigns[DEFAULT_CAMPAIGN_ID]?.missions ?? {},
  );
  const [stats, setStats] = useState<CompetitionStats | null>(null),
    [history, setHistory] = useState<MatchHistory[]>([]);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [archive, setArchive] = useState(false);
  async function refresh() {
    setBusy(true);
    setError("");
    try {
      const [s, h] = await Promise.all([competitionStats(), matchHistory()]);
      setStats(s);
      setHistory(h);
      const store = await sandboxState().catch(() => null);
      setArchive(!!store?.owned.includes("archive_insignia"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Liaison indisponible.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (currentLogin()) void refresh();
  }, []);
  const medals = [
    {
      name: "Première interception",
      text: "Déchiffrer la mission 1",
      unlocked: count >= 1,
      symbol: "Ⅰ",
    },
    {
      name: "Sang-froid",
      text: "Terminer une mission sans indice",
      unlocked: solo.some((m) => !!m.completedAt && m.hintsRevealed === 0),
      symbol: "◇",
    },
    {
      name: "Analyste",
      text: "Terminer 5 missions",
      unlocked: count >= 5,
      symbol: "Ⅴ",
    },
    {
      name: "Dossier ARGUS",
      text: "Terminer les 15 missions",
      unlocked: count >= 15,
      symbol: "ⅩⅤ",
    },
    {
      name: "Sur la ligne",
      text: "Terminer une manche multijoueur",
      unlocked: (stats?.played ?? 0) >= 1,
      symbol: "◎",
      remote: true,
    },
    {
      name: "Cinq interceptions",
      text: "Marquer 500 points dans une manche",
      unlocked: (stats?.bestScore ?? 0) >= 500,
      symbol: "✦",
      remote: true,
    },
    {
      name: "Insigne des archives",
      text: "Valider une commande sandbox",
      unlocked: archive,
      symbol: "✦",
      remote: true,
      sandbox: true,
    },
  ];
  return (
    <div className="screen rooms records">
      <TopBar
        eyebrow="JC · Dossier de carrière"
        title="Palmarès"
        onBack={() => navigate({ name: "home" })}
      />
      <main className="screen__content rooms__content screen-enter">
        <section className="rooms__panel">
          <h1>Décorations</h1>
          <div className="records__medals">
            {medals.map((m) => (
              <article
                key={m.name}
                className={"records__medal " + (m.unlocked ? "unlocked" : "")}
              >
                <div className="records__badge">{m.symbol}</div>
                <div>
                  <span className="label">
                    {"sandbox" in m && m.sandbox
                      ? "Sandbox"
                      : m.remote
                        ? "Compétition"
                        : "Campagne"}
                  </span>
                  <h2>{m.name}</h2>
                  <p>{m.text}</p>
                  <span className="label label--cyan">
                    {m.unlocked
                      ? "Débloquée"
                      : m.remote && !stats
                        ? "Compte requis"
                        : "Verrouillée"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
        {(import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API) && (
          <section className="rooms__panel">
            <h1>Compétitions</h1>
            {!currentLogin() ? (
              <>
                <p>Connectez-vous pour consulter vos résultats en ligne.</p>
                <Button onClick={() => navigate({ name: "settings" })}>
                  Connexion
                </Button>
              </>
            ) : (
              <>
                {stats && (
                  <>
                    <div className="records__metrics">
                      {[
                        [stats.played, "Manches"],
                        [stats.points, "Points"],
                        [stats.bestScore, "Meilleur score"],
                      ].map(([value, label]) => (
                        <div key={label}>
                          <strong>{value}</strong>
                          <span>{label}</span>
                        </div>
                      ))}
                    </div>
                    <label>
                      <input
                        type="checkbox"
                        checked={stats.leaderboardOptIn}
                        disabled={busy}
                        onChange={async (e) => {
                          setBusy(true);
                          try {
                            setStats(
                              await leaderboardPreference(e.target.checked),
                            );
                            setError("");
                          } catch (error) {
                            setError(
                              error instanceof Error ? error.message : "Échec",
                            );
                          } finally {
                            setBusy(false);
                          }
                        }}
                      />{" "}
                      Afficher mon indicatif et mes scores au classement général
                    </label>
                    <h2>Classement général · 20 premiers</h2>
                    {stats.leaderboard.length ? (
                      <ol className="records__list">
                        {stats.leaderboard.map((p, i) => (
                          <li key={i}>
                            <span>
                              {i + 1}. {p.alias}
                            </span>
                            <span className="mono">{p.points} pts</span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p>Aucun score publié.</p>
                    )}
                    <h2>Dernières manches</h2>
                    {history.length ? (
                      <ul className="records__list">
                        {history.map((h) => (
                          <li key={h.id}>
                            <span>
                              {new Date(h.at).toLocaleDateString("fr-FR")} ·
                              Place {h.rank}/{h.players}
                            </span>
                            <Button
                              variant="ghost"
                              onClick={() =>
                                navigate({ name: "match", id: h.id })
                              }
                            >
                              {h.score} pts
                            </Button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>Aucune manche terminée.</p>
                    )}
                  </>
                )}
                <Button disabled={busy} onClick={refresh}>
                  Actualiser
                </Button>
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </section>
        )}
      </main>
    </div>
  );
}
