import { useState } from "react";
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
                <h2>Commandes sandbox</h2>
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
                              : "Réactivation"}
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
