import { useEffect, useState } from "react";
import type { SandboxView } from "@jc/contracts";
import { navigate } from "../../app/router";
import { Button, TopBar } from "../../ui/components";
import { currentLogin, request } from "../account/cloud";
import "../rooms/rooms.css";
import "./shop.css";
export async function sandboxState(): Promise<SandboxView> {
  return request("sandbox/state", "POST");
}
export function ShopScreen() {
  const [data, show] = useState<SandboxView | null>(null),
    [busy, wait] = useState(false),
    [error, report] = useState("");
  async function act(path: string, body?: unknown) {
    wait(true);
    report("");
    try {
      show(await request("sandbox/" + path, "POST", body));
    } catch (e) {
      report(e instanceof Error ? e.message : "Boutique indisponible.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (currentLogin()) void act("state");
  }, []);
  const pending = data?.orders.find((o) => o.status === "pending");
  const owned = data?.owned.includes("archive_insignia");
  return (
    <div className="screen rooms">
      <TopBar
        eyebrow="JC · Boutique d’essai"
        title="Boutique sandbox"
        onBack={() => navigate({ name: "home" })}
      />
      <main className="screen__content rooms__content screen-enter">
        {!currentLogin() ? (
          <section className="rooms__panel">
            <h1>Accéder au compte</h1>
            <p>Connectez-vous pour tester une commande.</p>
            <Button onClick={() => navigate({ name: "settings" })}>
              Connexion
            </Button>
          </section>
        ) : data ? (
          <>
            <section className="rooms__panel shop__product">
              <div className="shop__insignia" aria-hidden>
                ✦
              </div>
              <div>
                <span className="label label--amber">
                  Simulation · Aucun débit réel
                </span>
                <h1>Insigne des archives</h1>
                <p>
                  Décoration de test associée au compte, visible dans Palmarès.
                </p>
                <strong className="mono">
                  {data.product.amount} FCFA de test
                </strong>
                {owned ? (
                  <p className="label label--cyan">Insigne débloqué</p>
                ) : (
                  <Button
                    variant="primary"
                    disabled={busy || !data.enabled || !!pending}
                    onClick={() => act("create")}
                  >
                    Créer une commande test
                  </Button>
                )}
              </div>
            </section>
            {pending && (
              <section className="rooms__panel">
                <h2>Caisse de simulation</h2>
                <p>
                  Commande en attente · {pending.amount} FCFA fictifs.
                  Choisissez le résultat à reproduire.
                </p>
                <Button
                  variant="primary"
                  disabled={busy || !data.enabled}
                  onClick={() =>
                    act("settle", { id: pending.id, outcome: "approved" })
                  }
                >
                  Simuler un paiement approuvé
                </Button>
                <Button
                  variant="danger"
                  disabled={busy || !data.enabled}
                  onClick={() =>
                    act("settle", { id: pending.id, outcome: "declined" })
                  }
                >
                  Simuler un paiement refusé
                </Button>
              </section>
            )}
            <section className="rooms__panel">
              <h2>Historique de test</h2>
              {data.orders.length ? (
                data.orders.map((o) => (
                  <div className="shop__order" key={o.id}>
                    <span>{new Date(o.createdAt).toLocaleString("fr-FR")}</span>
                    <strong>
                      {o.status === "approved"
                        ? "Approuvé"
                        : o.status === "declined"
                          ? "Refusé"
                          : "En attente"}
                    </strong>
                    <span>{o.amount} FCFA</span>
                  </div>
                ))
              ) : (
                <p>Aucune commande de test.</p>
              )}
            </section>
            {!data.enabled && (
              <p>Le serveur a désactivé les nouvelles transactions de test.</p>
            )}
          </>
        ) : (
          <section className="rooms__panel">
            <p>{busy ? "Chargement…" : error || "Boutique indisponible."}</p>
            <Button onClick={() => act("state")}>Actualiser</Button>
          </section>
        )}
        {error && <p role="alert">{error}</p>}
      </main>
    </div>
  );
}
