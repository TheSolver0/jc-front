import { useEffect, useState } from "react";
import type { AdminOverview } from "@jc/contracts";
import { Division } from "@jc/ui";
const base =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3100/api/v1";
class HttpError extends Error {
  constructor(readonly status: number) {
    super(
      status === 401
        ? "Connexion expirée ou identifiants incorrects."
        : status === 403
          ? "Ce compte ne dispose pas du rôle administrateur."
          : "Opération indisponible (HTTP " + status + ").",
    );
  }
}
async function call(
  path: string,
  body: unknown,
  token?: string,
  method = "POST",
) {
  const res = await fetch(base + "/" + path, {
    method,
    cache: "no-store",
    redirect: "error",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new HttpError(res.status);
  return res.json();
}
const eventLabels: Record<string, string> = {
  solo_start: "Lancement du solo",
  intro_complete: "Sortie d’introduction",
  mission_complete: "Mission déchiffrée",
};
const metric = (value: number, label: string) => (
  <div className="metric" key={label}>
    <small>{label}</small>
    <strong>{value.toLocaleString("fr-FR")}</strong>
  </div>
);
function ButtonEligibility({
  verified,
  disabled,
  onApprove,
}: {
  verified: boolean;
  disabled: boolean;
  onApprove: (phone?: string) => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={() => {
        if (
          window.confirm(
            verified
              ? "Retirer cette habilitation ?"
              : "Confirmez que l’identité et la majorité du joueur ont été vérifiées et que son compte est autorisé à participer aux mises réelles.",
          )
        ) {
          const phone = verified
            ? undefined
            : window.prompt(
                "Numéro Mobile Money du joueur dont la propriété a été vérifiée (9 chiffres)",
              );
          if (verified || (phone && /^6[0-9]{8}$/.test(phone)))
            onApprove(phone ?? undefined);
        }
      }}
    >
      {verified ? "Habilité · retirer" : "Habiliter"}
    </button>
  );
}
export function Supervision() {
  const [session, setSession] = useState(""),
    [overview, setOverview] = useState<AdminOverview | null>(null),
    [search, setSearch] = useState("");
  const [error, setError] = useState(""),
    [pending, setPending] = useState(false),
    [chosen, choose] = useState<AdminOverview["players"][number] | null>(null);
  async function run(work: () => Promise<void>) {
    setPending(true);
    setError("");
    try {
      await work();
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) {
        setSession("");
        setOverview(null);
      }
      setError(e instanceof Error ? e.message : "Connexion impossible.");
    } finally {
      setPending(false);
    }
  }
  async function refresh(token = session) {
    setOverview(await call("admin/overview", { search: search.trim() }, token));
  }
  useEffect(() => {
    if (!session) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const data = await call(
          "admin/overview",
          { search: search.trim() },
          session,
        );
        if (active) {
          setOverview(data);
          setError("");
        }
      } catch (e) {
        if (active) {
          setError("Actualisation indisponible");
          if (e instanceof HttpError && [401, 403].includes(e.status)) {
            setSession("");
            setOverview(null);
          }
        }
      } finally {
        if (active) timer = setTimeout(poll, 3000);
      }
    }
    timer = setTimeout(poll, 3000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [session, search]);
  if (!session)
    return (
      <div className="admin-login">
        <Division />
        <h1>Supervision de l’agence</h1>
        <p>Accès réservé aux comptes administrateurs.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            void run(async () => {
              const result = await call("account/login", {
                login: String(data.get("login")),
                password: String(data.get("password")),
              });
              try {
                await refresh(result.token);
                setSession(result.token);
              } catch (error) {
                await call(
                  "account/session",
                  undefined,
                  result.token,
                  "DELETE",
                ).catch(() => {});
                throw error;
              }
            });
          }}
        >
          <label>
            Identifiant
            <input required name="login" autoComplete="username" />
          </label>
          <label>
            Mot de passe
            <input
              required
              type="password"
              name="password"
              autoComplete="current-password"
            />
          </label>
          <button disabled={pending}>Se connecter</button>
        </form>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  return (
    <div className="admin-shell">
      <aside>
        <Division />
        <h2>Supervision</h2>
        <a href="#overview">Vue d’ensemble</a>
        <a href="#live">En direct</a>
        <a href="#players">Comptes joueurs</a>
        <a href="#audit">Journal</a>
        <button
          onClick={() =>
            run(async () => {
              try {
                await call("account/session", undefined, session, "DELETE");
              } finally {
                setSession("");
                setOverview(null);
              }
            })
          }
        >
          Déconnexion
        </button>
      </aside>
      <div className="admin-body">
        <header className="admin-header">
          <div>
            <small>DIVISION CHIFFRE</small>
            <h1>Activité opérationnelle</h1>
          </div>
          <button disabled={pending} onClick={() => run(() => refresh())}>
            Actualiser
          </button>
        </header>
        {error && <p role="alert">{error}</p>}
        {overview && (
          <>
            <section id="overview" className="metrics">
              {metric(overview.accounts, "Comptes")}
              {metric(overview.activeSessions, "Sessions actives")}
              {metric(overview.rooms, "Salons")}
              {metric(overview.finishedMatches, "Parties terminées")}
              {metric(overview.matches, "Parties créées")}
              {metric(overview.suspended, "Comptes suspendus")}
            </section>
            <section id="live" className="card">
              <h2>Parties en direct</h2>
              <small>Actualisation toutes les 3 secondes</small>
              {overview.liveMatches.length ? (
                overview.liveMatches.map((m) => (
                  <article key={m.id}>
                    <h3>Salon {m.roomCode ?? m.id}</h3>
                    <p>
                      Fin prévue à{" "}
                      {new Date(m.endsAt).toLocaleTimeString("fr-FR")}
                    </p>
                    <ul>
                      {m.players.map((p) => (
                        <li key={p.id}>
                          {p.alias} · {p.score} points
                        </li>
                      ))}
                    </ul>
                  </article>
                ))
              ) : (
                <p>Aucune partie en cours.</p>
              )}
              <h2>Joueurs solo en direct</h2>
              <small>Comptes ayant accepté les statistiques</small>
              {overview.liveSolo.length ? (
                <ul>
                  {overview.liveSolo.map((p) => (
                    <li key={p.code}>
                      {p.alias} ·{" "}
                      {p.activity === "mission"
                        ? "Mission"
                        : p.activity === "training"
                          ? "Entraînement"
                          : p.activity === "tutorial"
                            ? "Tutoriel"
                            : "Introduction"}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Aucune activité solo signalée.</p>
              )}
              <h2>Salons actifs</h2>
              {overview.liveRooms.length ? (
                overview.liveRooms.map((r) => (
                  <article key={r.code}>
                    <h3>{r.code}</h3>
                    <ul>
                      {r.players.map((p) => (
                        <li key={p.id}>
                          {p.alias} ·{" "}
                          {p.online
                            ? p.ready
                              ? "Prêt"
                              : "En ligne"
                            : "Hors ligne"}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))
              ) : (
                <p>Aucun salon actif.</p>
              )}
            </section>
            <div className="charts">
              <section className="card">
                <h2>Activité consentie</h2>
                <small>7 derniers jours</small>
                {Object.entries(eventLabels).map(([kind, label]) => {
                  const count =
                    overview.events.find((e) => e.kind === kind)?.count ?? 0;
                  const max = Math.max(
                    1,
                    ...overview.events.map((e) => e.count),
                  );
                  return (
                    <div className="bar-row" key={kind}>
                      <div>
                        {label}
                        <strong>{count}</strong>
                      </div>
                      <div className="bar-track">
                        <div style={{ width: (100 * count) / max + "%" }} />
                      </div>
                    </div>
                  );
                })}
              </section>
              <section className="card">
                <h2>Commandes de test historiques</h2>
                <small>Montants de simulation en FCFA</small>
                {["pending", "approved", "declined"].map((status) => {
                  const row = overview.orders.find((o) => o.status === status);
                  const label =
                    status === "pending"
                      ? "En attente"
                      : status === "approved"
                        ? "Approuvées"
                        : "Refusées";
                  return (
                    <div className="bar-row" key={status}>
                      <div>
                        {label}
                        <strong>{row?.count ?? 0}</strong>
                      </div>
                      <small>
                        {(row?.amount ?? 0).toLocaleString("fr-FR")} FCFA de
                        test
                      </small>
                    </div>
                  );
                })}
              </section>
            </div>
            {!!overview.walletTransfers.length && (
              <section className="card">
                <h2>Transactions Fapshi</h2>
                <div className="admin-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Joueur</th>
                        <th>Opération</th>
                        <th>Montant</th>
                        <th>État</th>
                        <th>Référence JC / Fapshi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.walletTransfers.map((t) => (
                        <tr key={t.id}>
                          <td>{t.alias}</td>
                          <td>
                            {t.kind === "deposit" ? "Recharge" : "Retrait"}
                          </td>
                          <td>
                            {t.amount} FCFA ·{" "}
                            {t.environment === "live" ? "réel" : "test"}
                          </td>
                          <td>
                            {t.status}{" "}
                            {(t.status === "REVIEW" ||
                              t.status === "SUBMITTING") && (
                              <button
                                disabled={pending}
                                onClick={() => {
                                  const providerId = window.prompt(
                                    "Référence de transaction Fapshi vérifiée",
                                  );
                                  if (providerId)
                                    void run(async () => {
                                      await call(
                                        "admin/wallet/reconcile",
                                        {
                                          id: t.id,
                                          providerId: providerId.trim(),
                                        },
                                        session,
                                      );
                                      await refresh();
                                    });
                                }}
                              >
                                Rapprocher
                              </button>
                            )}
                          </td>
                          <td>
                            {t.id}
                            <br />
                            {t.providerId}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
            <section id="players" className="card">
              <header className="admin-header">
                <div>
                  <h2>Comptes joueurs</h2>
                  <small>
                    50 résultats maximum · rechercher par code ou indicatif
                  </small>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(() => refresh());
                  }}
                >
                  <input
                    aria-label="Recherche de compte"
                    placeholder="Indicatif ou code"
                    maxLength={36}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <button disabled={pending}>Rechercher</button>
                </form>
              </header>
              {overview.players.length ? (
                <div className="admin-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Agent</th>
                        <th>Code public</th>
                        <th>Rôle</th>
                        <th>Consentement</th>
                        <th>Mises réelles</th>
                        <th>État</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.players.map((p) => (
                        <tr key={p.code}>
                          <td>{p.alias}</td>
                          <td className="code">{p.code}</td>
                          <td>{p.role}</td>
                          <td>{p.analytics ? "Actif" : "Désactivé"}</td>
                          <td>
                            {p.role !== "ADMIN" && (
                              <ButtonEligibility
                                verified={p.wagerVerified}
                                disabled={pending}
                                onApprove={(phone) =>
                                  run(async () => {
                                    await call(
                                      "admin/wager-eligibility",
                                      {
                                        code: p.code,
                                        verified: !p.wagerVerified,
                                        phone,
                                      },
                                      session,
                                    );
                                    await refresh();
                                  })
                                }
                              />
                            )}
                          </td>
                          <td>{p.suspended ? "Suspendu" : "Actif"}</td>
                          <td>
                            {p.role !== "ADMIN" && (
                              <button
                                disabled={pending}
                                onClick={() => choose(p)}
                              >
                                {p.suspended ? "Réactiver" : "Suspendre"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Aucun compte trouvé.</p>
              )}
              {chosen && (
                <div className="moderation">
                  <p>
                    {chosen.suspended ? "Réactiver" : "Suspendre"}{" "}
                    {chosen.alias} ({chosen.code}) ?{" "}
                    {chosen.suspended
                      ? "Le joueur pourra se reconnecter."
                      : "Les sessions du joueur seront révoquées."}
                  </p>
                  <button
                    disabled={pending}
                    onClick={() =>
                      run(async () => {
                        await call(
                          "admin/moderate",
                          { code: chosen.code, suspended: !chosen.suspended },
                          session,
                        );
                        choose(null);
                        await refresh();
                      })
                    }
                  >
                    Confirmer
                  </button>
                  <button onClick={() => choose(null)}>Annuler</button>
                </div>
              )}
            </section>
            <section id="audit" className="card">
              <h2>Journal de modération</h2>
              {overview.audit.length ? (
                <div className="admin-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Action</th>
                        <th>Compte</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.audit.map((a) => (
                        <tr key={a.id}>
                          <td>{new Date(a.at).toLocaleString("fr-FR")}</td>
                          <td>
                            {a.action === "suspend"
                              ? "Suspension"
                              : a.action === "reactivate"
                                ? "Réactivation"
                                : a.action === "wager_verify"
                                  ? "Habilitation mises réelles"
                                  : a.action === "wager_revoke"
                                    ? "Retrait habilitation"
                                    : a.action}
                          </td>
                          <td className="code">{a.target}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Aucune intervention enregistrée.</p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
