import { useText } from "../../app/i18n";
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
  const t = useText();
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
      setError(e instanceof Error ? e.message : t("Liaison indisponible."));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (currentLogin()) void refresh();
  }, []);
  const medals = [
    {
      name: t("Première interception"),
      text: t("Déchiffrer la mission 1"),
      unlocked: count >= 1,
      symbol: "Ⅰ",
    },
    {
      name: t("Sang-froid"),
      text: t("Terminer une mission sans indice"),
      unlocked: solo.some((m) => !!m.completedAt && m.hintsRevealed === 0),
      symbol: "◇",
    },
    {
      name: t("Analyste"),
      text: t("Terminer 5 missions"),
      unlocked: count >= 5,
      symbol: "Ⅴ",
    },
    {
      name: t("Dossier ARGUS"),
      text: t("Terminer les 15 missions"),
      unlocked: count >= 15,
      symbol: "ⅩⅤ",
    },
    {
      name: t("Sur la ligne"),
      text: t("Terminer une manche multijoueur"),
      unlocked: (stats?.played ?? 0) >= 1,
      symbol: "◎",
      remote: true,
    },
    {
      name: t("Cinq interceptions"),
      text: t("Marquer 500 points dans une manche"),
      unlocked: (stats?.bestScore ?? 0) >= 500,
      symbol: "✦",
      remote: true,
    },
    {
      name: t("Insigne des archives"),
      text: t("Valider une commande sandbox"),
      unlocked: archive,
      symbol: "✦",
      remote: true,
      sandbox: true,
    },
  ];
  return (
    <div className="screen rooms records">
      <TopBar
        eyebrow={t("JC · Dossier de carrière")}
        title={t("Palmarès")}
        onBack={() => navigate({ name: "home" })}
      />
      <main className="screen__content rooms__content screen-enter">
        <section className="rooms__panel">
          <h1>{t("Décorations")}</h1>
          <div className="records__medals">
            {medals
              .filter((m) => !m.sandbox || (import.meta.env.DEV && archive))
              .map((m) => (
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
                          ? t("Compétition")
                          : t("Campagne")}
                    </span>
                    <h2>{m.name}</h2>
                    <p>{m.text}</p>
                    <span className="label label--cyan">
                      {m.unlocked
                        ? t("Débloquée")
                        : m.remote && !stats
                          ? t("Compte requis")
                          : t("Verrouillée")}
                    </span>
                  </div>
                </article>
              ))}
          </div>
        </section>
        {(import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API) && (
          <section className="rooms__panel">
            <h1>{t("Compétitions")}</h1>
            {!currentLogin() ? (
              <>
                <p>
                  {t("Connectez-vous pour consulter vos résultats en ligne.")}
                </p>
                <Button
                  onClick={() =>
                    navigate({
                      name: "account",
                      mode: "login",
                      returnTo: "records",
                    })
                  }
                >
                  {t("Connexion")}
                </Button>
              </>
            ) : (
              <>
                {stats && (
                  <>
                    <div className="records__metrics">
                      {[
                        [stats.played, t("Manches")],
                        [stats.points, t("Points")],
                        [stats.bestScore, t("Meilleur score")],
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
                      {t(
                        "Afficher mon indicatif et mes scores au classement général",
                      )}
                    </label>
                    <h2>{t("Classement général · 20 premiers")}</h2>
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
                      <p>{t("Aucun score publié.")}</p>
                    )}
                    <h2>{t("Dernières manches")}</h2>
                    {history.length ? (
                      <ul className="records__list">
                        {history.map((h) => (
                          <li key={h.id}>
                            <span>
                              {new Date(h.at).toLocaleDateString("fr-FR")}
                              {t(" · Place ")}
                              {h.rank}/{h.players}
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
                      <p>{t("Aucune manche terminée.")}</p>
                    )}
                  </>
                )}
                <Button disabled={busy} onClick={refresh}>
                  {t("Actualiser")}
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
