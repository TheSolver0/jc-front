import { useText } from "../../app/i18n";
import { useEffect, useRef, useState } from "react";
import type { SocialView } from "@jc/contracts";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import { profile } from "../../game/progress/identity";
import { Button, TopBar } from "../../ui/components";
import {
  currentLogin,
  request,
  roomAction,
  subscribeRealtime,
} from "../account/cloud";
import "../rooms/rooms.css";
import "./social.css";
const labels: Record<string, string> = {
  friend_request: "vous adresse une demande de contact",
  friend_accepted: "a accepté votre demande",
  room_invite: "vous invite dans un salon privé",
};
export function SocialScreen() {
  const t = useText();
  const { progress } = useGame(),
    agent = profile(progress);
  const [data, setData] = useState<SocialView | null>(null);
  const [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const version = useRef(0);
  useEffect(() => {
    if (!currentLogin() || busy) return;
    let live = true,
      timer: ReturnType<typeof setTimeout>;
    let running = false;
    async function poll() {
      if (running || !live) return;
      running = true;
      clearTimeout(timer);
      const v = version.current;
      try {
        if (!document.hidden) {
          const value = await request("social/state", "POST", {
            alias: agent.codename,
          });
          if (live && version.current === v) {
            setData(value);
            setError("");
          }
        }
      } catch (e) {
        if (live && version.current === v)
          setError(
            e instanceof Error ? e.message : t("Connexion interrompue."),
          );
      } finally {
        running = false;
        if (live && currentLogin()) timer = setTimeout(poll, 5000);
      }
    }
    const unsubscribe = subscribeRealtime("social", () => void poll());
    void poll();
    return () => {
      unsubscribe();
      live = false;
      clearTimeout(timer);
    };
  }, [busy, agent.codename]);
  async function act(action: string, body?: unknown) {
    version.current++;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await request("social/" + action, "POST", body);
      setData(await request("social/state", "POST", { alias: agent.codename }));
      if (action === "request") {
        setCode("");
        setNotice(t("Demande enregistrée."));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Opération impossible."));
    } finally {
      setBusy(false);
    }
  }
  async function join(roomCode: string) {
    version.current++;
    setBusy(true);
    setNotice("");
    try {
      await roomAction({
        action: "join",
        code: roomCode,
        alias: agent.codename,
        avatar: agent.avatar,
      });
      navigate({ name: "rooms" });
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Invitation indisponible."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="screen rooms">
      <TopBar
        eyebrow={t("JC · Réseau d’agents")}
        title={t("Contacts")}
        onBack={() => navigate({ name: "home" })}
      />
      <main className="screen__content rooms__content screen-enter">
        {!currentLogin() ? (
          <section className="rooms__panel">
            <h1>{t("Connectez votre compte")}</h1>
            <p>{t("Les contacts et invitations sont associés au compte.")}</p>
            <Button
              onClick={() =>
                navigate({ name: "account", mode: "login", returnTo: "social" })
              }
            >
              {t("Accéder au compte")}
            </Button>
          </section>
        ) : !data ? (
          <section className="rooms__panel">
            <p>{error || t("Connexion au réseau…")}</p>
          </section>
        ) : (
          <>
            <div className="rooms__launch">
              <section className="rooms__panel">
                <h1>{t("Votre code de contact")}</h1>
                <p>
                  {t(
                    "Partagez ce code avec les personnes que vous souhaitez ajouter.",
                  )}
                </p>
                <input
                  className="field mono"
                  aria-label={t("Mon code de contact")}
                  readOnly
                  value={data.code}
                  onFocus={(e) => e.target.select()}
                />
                <Button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(data.code);
                      setNotice(t("Code copié."));
                    } catch {
                      setNotice(t("Sélectionnez votre code pour le copier."));
                    }
                  }}
                >
                  {t("Copier le code")}
                </Button>
              </section>
              <form
                className="rooms__panel"
                onSubmit={(e) => {
                  e.preventDefault();
                  void act("request", { code: code.trim().toLowerCase() });
                }}
              >
                <h2>{t("Ajouter un contact")}</h2>
                <label htmlFor="friend-code">{t("Code d’un agent")}</label>
                <input
                  className="field mono"
                  id="friend-code"
                  value={code}
                  maxLength={36}
                  required
                  onChange={(e) => setCode(e.target.value)}
                />
                <Button
                  variant="primary"
                  disabled={busy || !!error || code.trim().length !== 36}
                  type="submit"
                >
                  {t("Envoyer la demande")}
                </Button>
              </form>
            </div>
            <section className="rooms__panel">
              <h2>
                {t("Mes contacts ·")}{" "}
                {data.contacts.filter((c) => c.status === "friend").length}
              </h2>
              {data.contacts.length ? (
                data.contacts.map((c) => (
                  <article className="social-row" key={c.id}>
                    <div>
                      <strong>{c.alias}</strong>
                      <span className="label">
                        {c.status === "incoming"
                          ? t("Demande reçue")
                          : c.status === "outgoing"
                            ? t("En attente")
                            : c.online
                              ? t("Sur le réseau")
                              : t("Indisponible")}
                      </span>
                    </div>
                    <div>
                      {c.status === "incoming" ? (
                        <>
                          <Button
                            disabled={busy}
                            onClick={() =>
                              act("decide", { id: c.id, accept: true })
                            }
                          >
                            {t("Accepter")}
                          </Button>
                          <Button
                            disabled={busy}
                            onClick={() =>
                              act("decide", { id: c.id, accept: false })
                            }
                          >
                            {t("Refuser")}
                          </Button>
                        </>
                      ) : (
                        <>
                          {c.status === "friend" && data.roomCode && (
                            <Button
                              disabled={busy}
                              onClick={() =>
                                act("invite", {
                                  id: c.id,
                                  roomCode: data.roomCode,
                                })
                              }
                            >
                              {t("Inviter au salon")}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            disabled={busy}
                            onClick={() => act("remove", { id: c.id })}
                          >
                            {c.status === "friend"
                              ? t("Retirer")
                              : t("Annuler")}
                          </Button>
                        </>
                      )}
                    </div>
                  </article>
                ))
              ) : (
                <p>{t("Aucun contact enregistré.")}</p>
              )}
            </section>
            <section className="rooms__panel">
              <header className="social-row">
                <h2>
                  {t("Notifications ·")}{" "}
                  {data.notifications.filter((n) => !n.read).length}
                  {t(" non lues")}
                </h2>
                <Button
                  variant="ghost"
                  disabled={busy || data.notifications.every((n) => n.read)}
                  onClick={() => act("read")}
                >
                  {t("Tout marquer lu")}
                </Button>
              </header>
              {data.notifications.length ? (
                data.notifications.map((n) => (
                  <article
                    className={"social-row" + (!n.read ? " unread" : "")}
                    key={n.id}
                  >
                    <div>
                      <span>
                        <strong>{n.actor}</strong>{" "}
                        {labels[n.kind] ?? "a envoyé une notification"}.
                      </span>
                      <small>{new Date(n.at).toLocaleString("fr-FR")}</small>
                    </div>
                    {n.roomCode && n.kind === "room_invite" && (
                      <Button disabled={busy} onClick={() => join(n.roomCode!)}>
                        {t("Rejoindre le salon")}
                      </Button>
                    )}
                  </article>
                ))
              ) : (
                <p>{t("Aucune notification reçue.")}</p>
              )}
            </section>
          </>
        )}
        {notice && (
          <p role="status" className="rooms__notice">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="rooms__notice">
            {error}
          </p>
        )}
      </main>
    </div>
  );
}
