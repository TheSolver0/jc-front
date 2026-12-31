import { useText } from "../../app/i18n";
import { useEffect, useState } from "react";
import { useGame } from "../../app/GameProvider";
import { parseProgress, summary } from "../../game/progress/transfer";
import { Button } from "../../ui/components";
import {
  authenticate,
  currentLogin,
  disconnect,
  sync,
  type Remote,
} from "./cloud";
import { RecoveryForm } from "./RecoveryForm";
import { AnalyticsPreference } from "./analytics";
import "./account.css";
export function AccountPanel({
  initialCreating = false,
  onSignedIn,
}: { initialCreating?: boolean; onSignedIn?: () => void } = {}) {
  const t = useText();
  const { progress, restoreProgress } = useGame();
  const [login, setLogin] = useState(currentLogin);
  const [creating, create] = useState(initialCreating);
  const [busy, wait] = useState(false);
  const [message, report] = useState("");
  const [remote, show] = useState<Remote | null>(null);
  const [choice, choose] = useState<"send" | "receive" | null>(null);
  async function run(operation: () => Promise<void>) {
    wait(true);
    report("");
    choose(null);
    try {
      await operation();
    } catch (e) {
      show(null);
      report(e instanceof Error ? e.message : t("Opération impossible."));
    } finally {
      setLogin(currentLogin());
      wait(false);
    }
  }
  async function refresh() {
    show(await sync());
  }
  useEffect(() => {
    if (currentLogin()) void run(refresh);
  }, []);
  async function confirm() {
    if (!remote) return;
    if (choice === "send") {
      const snapshot = JSON.stringify(progress);
      parseProgress(snapshot);
      const body = { revision: remote.revision, snapshot };
      if (
        snapshot.length > 65536 ||
        new Blob([JSON.stringify(body)]).size > 90000
      )
        throw Error(t("Dossier trop volumineux. Utilisez l’export JSON."));
      show(await sync(body));
      report(t("Partie enregistrée sur le serveur."));
    } else if (choice === "receive" && remote.progress) {
      const fresh = await sync();
      if (fresh.revision !== remote.revision)
        throw Error(
          t("La partie distante a changé. Actualisez avant de choisir."),
        );
      restoreProgress(remote.progress);
      report(
        t(
          "Partie restaurée. Votre ancienne partie reste accessible dans Partie précédente.",
        ),
      );
    }
  }
  return (
    <section className="set-group cloud" aria-label={t("Compte de jeu")}>
      <h2 className="label label--cyan">{t("Compte de jeu · Facultatif")}</h2>
      <fieldset disabled={busy}>
        {!login ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                data = new FormData(form);
              void run(async () => {
                await authenticate(
                  creating ? "register" : "login",
                  String(data.get("login")),
                  String(data.get("password")),
                );
                form.reset();
                if (onSignedIn) {
                  onSignedIn();
                  return;
                }
                await refresh();
              });
            }}
          >
            <p>
              {t(
                "Jouez en invité ou retrouvez votre partie sur un autre appareil. Aucune copie automatique.",
              )}
            </p>
            <label>
              {t("Identifiant du compte")}
              <input
                className="field"
                name="login"
                autoComplete="username"
                required
                pattern="[a-zA-Z0-9_\-]{3,32}"
                maxLength={32}
                title="3 à 32 caractères, lettres sans accent, chiffres, tiret ou soulignement"
              />
            </label>
            <label>
              {t("Mot de passe · 8 caractères minimum")}
              <input
                className="field"
                name="password"
                type="password"
                autoComplete={creating ? "new-password" : "current-password"}
                minLength={8}
                maxLength={128}
                required
              />
            </label>
            {creating && (
              <p>
                {t(
                  "Identifiant distinct de l’indicatif. Conservez votre mot de passe et générez un code de secours après votre inscription.",
                )}
              </p>
            )}
            <div>
              <Button variant="primary" type="submit">
                {creating ? t("Créer mon compte") : t("Se connecter")}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  create(!creating);
                  report("");
                }}
              >
                {creating ? t("Déjà inscrit") : t("Créer un compte")}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div>
              <strong>{login}</strong>
              <Button onClick={() => run(refresh)}>{t("Actualiser")}</Button>
              <Button
                variant="ghost"
                onClick={() =>
                  run(async () => {
                    show(null);
                    await disconnect();
                    create(false);
                  })
                }
              >
                {t("Déconnexion")}
              </Button>
            </div>
            <p>
              {t(
                "Session limitée à cet onglet, jusqu’au rechargement. La déconnexion conserve la partie locale.",
              )}
            </p>
            {remote && (
              <>
                <p>
                  {t("Appareil · ")}
                  {summary(progress)}
                </p>
                <p>
                  {t("Serveur ·")}{" "}
                  {remote.progress
                    ? summary(remote.progress)
                    : t("Aucune partie")}{" "}
                  {remote.savedAt &&
                    " · " + new Date(remote.savedAt).toLocaleString("fr-FR")}
                </p>
                {!choice ? (
                  <div>
                    <Button onClick={() => choose("send")}>
                      {t("Envoyer ma partie")}
                    </Button>
                    {remote.progress && (
                      <Button onClick={() => choose("receive")}>
                        {t("Restaurer du serveur")}
                      </Button>
                    )}
                  </div>
                ) : (
                  <>
                    <p>
                      {choice === "send"
                        ? t(
                            "Votre profil, vos missions, notes et brouillons seront transmis et remplaceront la copie distante.",
                          )
                        : t(
                            "Votre partie locale sera remplacée. Une seule copie de secours sera conservée sur cet appareil.",
                          )}
                    </p>
                    <div>
                      <Button variant="amber" onClick={() => run(confirm)}>
                        {choice === "send"
                          ? t("Confirmer l’envoi")
                          : t("Confirmer la restauration")}
                      </Button>
                      <Button onClick={() => choose(null)}>
                        {t("Annuler")}
                      </Button>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </fieldset>
      <RecoveryForm
        key={login ?? "guest"}
        connected={!!login}
        onDone={(text) => {
          setLogin(currentLogin());
          if (!currentLogin()) show(null);
          report(text);
        }}
      />
      {login && <AnalyticsPreference key={login} login={login} />}
      <p role="status">{busy ? t("Connexion en cours…") : message}</p>
    </section>
  );
}
