import { useText } from "../../app/i18n";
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
  const t = useText();
  const [data, show] = useState<SandboxView | null>(null),
    [busy, wait] = useState(false),
    [error, report] = useState("");
  async function act(path: string, body?: unknown) {
    wait(true);
    report("");
    try {
      show(await request("sandbox/" + path, "POST", body));
    } catch (e) {
      report(e instanceof Error ? e.message : t("Boutique indisponible."));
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
        eyebrow={t("JC · Boutique d’essai")}
        title={t("Boutique sandbox")}
        onBack={() => navigate({ name: "home" })}
      />
      <main className="screen__content rooms__content screen-enter">
        {!currentLogin() ? (
          <section className="rooms__panel">
            <h1>{t("Accéder au compte")}</h1>
            <p>{t("Connectez-vous pour tester une commande.")}</p>
            <Button onClick={() => navigate({ name: "settings" })}>
              {t("Connexion")}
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
                  {t("Simulation · Aucun débit réel")}
                </span>
                <h1>{t("Insigne des archives")}</h1>
                <p>
                  {t(
                    "Décoration de test associée au compte, visible dans Palmarès.",
                  )}
                </p>
                <strong className="mono">
                  {data.product.amount}
                  {t(" FCFA de test")}
                </strong>
                {owned ? (
                  <p className="label label--cyan">{t("Insigne débloqué")}</p>
                ) : (
                  <Button
                    variant="primary"
                    disabled={busy || !data.enabled || !!pending}
                    onClick={() => act("create")}
                  >
                    {t("Créer une commande test")}
                  </Button>
                )}
              </div>
            </section>
            {pending && (
              <section className="rooms__panel">
                <h2>{t("Caisse de simulation")}</h2>
                <p>
                  {t("Commande en attente · ")}
                  {pending.amount}
                  {t(" FCFA fictifs. Choisissez le résultat à reproduire.")}
                </p>
                <Button
                  variant="primary"
                  disabled={busy || !data.enabled}
                  onClick={() =>
                    act("settle", { id: pending.id, outcome: "approved" })
                  }
                >
                  {t("Simuler un paiement approuvé")}
                </Button>
                <Button
                  variant="danger"
                  disabled={busy || !data.enabled}
                  onClick={() =>
                    act("settle", { id: pending.id, outcome: "declined" })
                  }
                >
                  {t("Simuler un paiement refusé")}
                </Button>
              </section>
            )}
            <section className="rooms__panel">
              <h2>{t("Historique de test")}</h2>
              {data.orders.length ? (
                data.orders.map((o) => (
                  <div className="shop__order" key={o.id}>
                    <span>{new Date(o.createdAt).toLocaleString("fr-FR")}</span>
                    <strong>
                      {o.status === "approved"
                        ? t("Approuvé")
                        : o.status === "declined"
                          ? t("Refusé")
                          : t("En attente")}
                    </strong>
                    <span>{o.amount} FCFA</span>
                  </div>
                ))
              ) : (
                <p>{t("Aucune commande de test.")}</p>
              )}
            </section>
            {!data.enabled && (
              <p>
                {t(
                  "Le serveur a désactivé les nouvelles transactions de test.",
                )}
              </p>
            )}
          </>
        ) : (
          <section className="rooms__panel">
            <p>{busy ? "Chargement…" : error || t("Boutique indisponible.")}</p>
            <Button onClick={() => act("state")}>{t("Actualiser")}</Button>
          </section>
        )}
        {error && <p role="alert">{error}</p>}
      </main>
    </div>
  );
}
