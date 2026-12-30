import { useText } from "../../app/i18n";
import { useEffect, useRef, useState } from "react";
import type { RoomView } from "@jc/contracts";
import { navigate } from "../../app/router";
import { useGame } from "../../app/GameProvider";
import { isAvatar, profile } from "../../game/progress/identity";
import { Button, TopBar } from "../../ui/components";
import { Emblem } from "../agent/Emblem";
import {
  currentLogin,
  roomAction,
  roomStatus,
  subscribeRealtime,
} from "../account/cloud";
import "./rooms.css";
import { currentMatch, startMatch, resetLobby } from "../matches/api";

export function RoomsScreen() {
  const t = useText();
  const { progress } = useGame();
  const agent = profile(progress);
  const [connected, setConnected] = useState(!!currentLogin());
  const [room, setRoom] = useState<RoomView | null>(null);
  const [pending, setPending] = useState(true);
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const [notice, setNotice] = useState("");
  const [connectionError, setConnectionError] = useState("");
  const [invitation, setInvitation] = useState("");
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [copied, setCopied] = useState(false);
  const version = useRef(0);
  const lastRoom = useRef<RoomView | null>(null);
  const readyCount =
    room?.members.filter((member) => member.online && member.ready).length ?? 0;
  const me = room?.members.find((m) => m.id === room.selfId);
  useEffect(() => {
    if (!connected || busy) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let running = false;
    async function poll() {
      if (running || !active) return;
      running = true;
      clearTimeout(timer);
      const requested = version.current;
      try {
        if (document.hidden) return;
        const value = await roomStatus();
        if (active && requested === version.current) {
          if (lastRoom.current && !value)
            setNotice(t("Le salon a été fermé ou vous en êtes sorti."));
          lastRoom.current = value;
          setRoom(value);
          if (value?.matchActive && value.matchId) {
            navigate({ name: "match", id: value.matchId });
            return;
          }
          if (!value) {
            const activeMatch = await currentMatch();
            if (
              active &&
              requested === version.current &&
              activeMatch?.phase !== "finished" &&
              activeMatch
            )
              navigate({ name: "match", id: activeMatch.id });
          }
          setStale(false);
          setConnectionError("");
        }
      } catch (error) {
        if (active && requested === version.current) {
          setConnected(!!currentLogin());
          setStale(true);
          setConnectionError(
            error instanceof Error ? error.message : t("Liaison indisponible."),
          );
        }
      } finally {
        running = false;
        if (active) {
          if (requested === version.current) setPending(false);
          timer = setTimeout(poll, 3000);
        }
      }
    }
    const unsubscribe = subscribeRealtime("rooms", () => void poll());
    void poll();
    return () => {
      unsubscribe();
      active = false;
      clearTimeout(timer);
    };
  }, [connected, busy]);
  async function command(operation: () => Promise<RoomView | null>) {
    version.current++;
    setBusy(true);
    setConfirmLeave(false);
    setNotice("");
    try {
      const value = await operation();
      lastRoom.current = value;
      setRoom(value);
      setStale(false);
      setConnectionError("");
      setCopied(false);
    } catch (error) {
      setStale(true);
      setNotice(
        error instanceof Error
          ? error.message
          : t("Vérifiez le salon avant de réessayer."),
      );
    } finally {
      setConnected(!!currentLogin());
      setBusy(false);
    }
  }
  async function copyCode() {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
    } catch {
      setNotice(t("Sélectionnez le code d’invitation pour le copier."));
    }
  }
  return (
    <div className="screen rooms">
      <TopBar
        eyebrow={t("JC · Opérations conjointes")}
        title={t("Salons privés")}
        onBack={() => navigate({ name: "home" })}
      />
      <main className="screen__content rooms__content screen-enter">
        {!connected ? (
          <section className="rooms__panel">
            <span className="label label--cyan">{t("Accès agence")}</span>
            <h1>{t("Retrouver votre équipe")}</h1>
            <p>
              {t(
                "Connectez-vous à votre compte de jeu pour créer un salon ou rejoindre une invitation.",
              )}
            </p>
            <Button
              variant="primary"
              onClick={() => navigate({ name: "settings" })}
            >
              {t("Accéder à mon compte")}
            </Button>
          </section>
        ) : pending ? (
          <section className="rooms__panel" aria-busy="true">
            <p>{t("Connexion au réseau de l’agence…")}</p>
          </section>
        ) : !room ? (
          <div className="rooms__launch">
            <section className="rooms__panel">
              <div className="rooms__identity">
                <Emblem avatar={agent.avatar} />
                <div>
                  <span className="label label--cyan">
                    {t("Votre indicatif")}
                  </span>
                  <h1>{agent.codename}</h1>
                  <p>{t("Salon privé · jusqu’à 4 agents")}</p>
                </div>
              </div>
              <Button
                variant="primary"
                block
                disabled={busy || stale}
                onClick={() =>
                  command(() =>
                    roomAction({
                      action: "create",
                      alias: agent.codename,
                      avatar: agent.avatar,
                    }),
                  )
                }
              >
                {t("Créer un salon")}
              </Button>
            </section>
            <form
              className="rooms__panel"
              onSubmit={(e) => {
                e.preventDefault();
                void command(() =>
                  roomAction({
                    action: "join",
                    code: invitation,
                    alias: agent.codename,
                    avatar: agent.avatar,
                  }),
                );
              }}
            >
              <h2>{t("Rejoindre un salon")}</h2>
              <label htmlFor="invitation">{t("Code d’invitation")}</label>
              <input
                className="field mono"
                id="invitation"
                value={invitation}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={16}
                pattern="[A-F0-9]{16}"
                required
                onChange={(e) =>
                  setInvitation(
                    e.target.value.toUpperCase().replace(/[^A-F0-9]/g, ""),
                  )
                }
              />
              <Button
                variant="primary"
                block
                type="submit"
                disabled={busy || stale || invitation.length !== 16}
              >
                {t("Rejoindre")}
              </Button>
            </form>
          </div>
        ) : (
          <>
            <section className="rooms__panel rooms__brief">
              <div>
                <span className="label label--cyan">{t("Canal privé")}</span>
                <h1>{t("Salon opérationnel")}</h1>
                <p>
                  {room.members.length} / {room.capacity}
                  {t(" agents · ")}
                  {readyCount}{" "}
                  {readyCount === 1 ? t("agent prêt") : t("agents prêts")}
                </p>
              </div>
              <div className="rooms__invite">
                <label htmlFor="room-code">{t("Invitation")}</label>
                <input
                  id="room-code"
                  className="field mono"
                  value={room.code}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
                <Button onClick={copyCode}>
                  {copied ? t("Copié") : t("Copier le code")}
                </Button>
              </div>
            </section>
            <section
              aria-label={t("Agents du salon")}
              className="rooms__roster"
            >
              {room.members.map((member) => (
                <article className="rooms__member" key={member.id}>
                  <Emblem
                    avatar={isAvatar(member.avatar) ? member.avatar : "owl"}
                  />
                  <div>
                    <span className="label">
                      {member.host ? t("Hôte") : t("Agent")}
                      {member.id === room.selfId ? t(" · Vous") : ""}
                    </span>
                    <h2>{member.alias}</h2>
                    <span
                      className={
                        "rooms__state" + (member.online ? " online" : "")
                      }
                    >
                      {member.online
                        ? member.ready
                          ? t("Prêt")
                          : t("Disponible")
                        : t("Hors ligne")}
                    </span>
                  </div>
                </article>
              ))}
              {Array.from(
                { length: room.capacity - room.members.length },
                (_, i) => (
                  <article className="rooms__member rooms__empty" key={i}>
                    <span className="rooms__slot">+</span>
                    <span>{t("Place disponible")}</span>
                  </article>
                ),
              )}
            </section>
            <section className="rooms__panel rooms__actions">
              <div>
                <h2>{t("Préparation de l’équipe")}</h2>
                <p>
                  {room.matchId
                    ? t("La manche est en cours ou en débriefing.")
                    : t(
                        "Dès que deux agents au moins sont présents et que chacun est prêt, l’hôte peut lancer la manche.",
                      )}
                </p>
              </div>
              <div>
                {room.matchId ? (
                  <>
                    <Button
                      variant="primary"
                      onClick={() =>
                        navigate({ name: "match", id: room.matchId! })
                      }
                    >
                      {room.matchActive
                        ? t("Reprendre la manche")
                        : t("Voir le résultat")}
                    </Button>
                    {me?.host && !room.matchActive && (
                      <Button
                        disabled={busy || stale}
                        onClick={() =>
                          command(async () => {
                            await resetLobby(room.code);
                            return roomStatus();
                          })
                        }
                      >
                        {t("Nouvelle manche")}
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      disabled={busy || stale || !me}
                      onClick={() =>
                        command(() =>
                          roomAction({
                            action: "ready",
                            code: room.code,
                            ready: !me?.ready,
                          }),
                        )
                      }
                    >
                      {me?.ready
                        ? t("Annuler ma disponibilité")
                        : t("Je suis prêt")}
                    </Button>
                    {me?.host && (
                      <Button
                        variant="amber"
                        disabled={
                          busy ||
                          stale ||
                          room.members.length < 2 ||
                          readyCount !== room.members.length
                        }
                        onClick={() =>
                          command(async () => {
                            const match = await startMatch(room.code);
                            navigate({ name: "match", id: match.id });
                            return roomStatus();
                          })
                        }
                      >
                        {t("Lancer la manche")}
                      </Button>
                    )}
                  </>
                )}
                {!confirmLeave ? (
                  <Button
                    variant="ghost"
                    disabled={busy || stale || room.matchActive}
                    onClick={() => setConfirmLeave(true)}
                  >
                    {me?.host ? t("Fermer le salon") : t("Quitter le salon")}
                  </Button>
                ) : (
                  <>
                    <p>
                      {me?.host
                        ? t("Le salon sera fermé pour tous les agents.")
                        : t("Vous quitterez le salon.")}
                    </p>
                    <Button
                      variant="danger"
                      disabled={stale || busy}
                      onClick={() =>
                        command(() =>
                          roomAction({ action: "leave", code: room.code }),
                        )
                      }
                    >
                      {t("Confirmer")}
                    </Button>
                    <Button onClick={() => setConfirmLeave(false)}>
                      {t("Annuler")}
                    </Button>
                  </>
                )}
              </div>
            </section>
          </>
        )}
        {(notice || connectionError) && (
          <p className="rooms__notice" role="status">
            {connectionError || notice}
            {stale && connected
              ? t(" · Nouvelle vérification automatique en cours.")
              : ""}
          </p>
        )}
      </main>
    </div>
  );
}
