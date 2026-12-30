import { useEffect, useRef, useState } from "react";
import type { RoomView } from "@jc/contracts";
import { navigate } from "../../app/router";
import { useGame } from "../../app/GameProvider";
import { isAvatar, profile } from "../../game/progress/identity";
import { Button, TopBar } from "../../ui/components";
import { Emblem } from "../agent/Emblem";
import { currentLogin, roomAction, roomStatus } from "../account/cloud";
import "./rooms.css";
import { currentMatch, startMatch, resetLobby } from "../matches/api";

export function RoomsScreen() {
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
    async function poll() {
      const requested = version.current;
      try {
        if (document.hidden) return;
        const value = await roomStatus();
        if (active && requested === version.current) {
          if (lastRoom.current && !value)
            setNotice("Le salon a été fermé ou vous en êtes sorti.");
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
            error instanceof Error ? error.message : "Liaison indisponible.",
          );
        }
      } finally {
        if (active) {
          if (requested === version.current) setPending(false);
          timer = setTimeout(poll, 3000);
        }
      }
    }
    void poll();
    return () => {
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
          : "Vérifiez le salon avant de réessayer.",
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
      setNotice("Sélectionnez le code d’invitation pour le copier.");
    }
  }
  return (
    <div className="screen rooms">
      <TopBar
        eyebrow="JC · Opérations conjointes"
        title="Salons privés"
        onBack={() => navigate({ name: "home" })}
      />
      <main className="screen__content rooms__content screen-enter">
        {!connected ? (
          <section className="rooms__panel">
            <span className="label label--cyan">Accès agence</span>
            <h1>Retrouver votre équipe</h1>
            <p>
              Connectez-vous à votre compte de jeu pour créer un salon ou
              rejoindre une invitation.
            </p>
            <Button
              variant="primary"
              onClick={() => navigate({ name: "settings" })}
            >
              Accéder à mon compte
            </Button>
          </section>
        ) : pending ? (
          <section className="rooms__panel" aria-busy="true">
            <p>Connexion au réseau de l’agence…</p>
          </section>
        ) : !room ? (
          <div className="rooms__launch">
            <section className="rooms__panel">
              <div className="rooms__identity">
                <Emblem avatar={agent.avatar} />
                <div>
                  <span className="label label--cyan">Votre indicatif</span>
                  <h1>{agent.codename}</h1>
                  <p>Salon privé · jusqu’à 4 agents</p>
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
                Créer un salon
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
              <h2>Rejoindre un salon</h2>
              <label htmlFor="invitation">Code d’invitation</label>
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
                Rejoindre
              </Button>
            </form>
          </div>
        ) : (
          <>
            <section className="rooms__panel rooms__brief">
              <div>
                <span className="label label--cyan">Canal privé</span>
                <h1>Salon opérationnel</h1>
                <p>
                  {room.members.length} / {room.capacity} agents · {readyCount}{" "}
                  {readyCount === 1 ? "agent prêt" : "agents prêts"}
                </p>
              </div>
              <div className="rooms__invite">
                <label htmlFor="room-code">Invitation</label>
                <input
                  id="room-code"
                  className="field mono"
                  value={room.code}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
                <Button onClick={copyCode}>
                  {copied ? "Copié" : "Copier le code"}
                </Button>
              </div>
            </section>
            <section aria-label="Agents du salon" className="rooms__roster">
              {room.members.map((member) => (
                <article className="rooms__member" key={member.id}>
                  <Emblem
                    avatar={isAvatar(member.avatar) ? member.avatar : "owl"}
                  />
                  <div>
                    <span className="label">
                      {member.host ? "Hôte" : "Agent"}
                      {member.id === room.selfId ? " · Vous" : ""}
                    </span>
                    <h2>{member.alias}</h2>
                    <span
                      className={
                        "rooms__state" + (member.online ? " online" : "")
                      }
                    >
                      {member.online
                        ? member.ready
                          ? "Prêt"
                          : "Disponible"
                        : "Hors ligne"}
                    </span>
                  </div>
                </article>
              ))}
              {Array.from(
                { length: room.capacity - room.members.length },
                (_, i) => (
                  <article className="rooms__member rooms__empty" key={i}>
                    <span className="rooms__slot">+</span>
                    <span>Place disponible</span>
                  </article>
                ),
              )}
            </section>
            <section className="rooms__panel rooms__actions">
              <div>
                <h2>Préparation de l’équipe</h2>
                <p>
                  {room.matchId
                    ? "La manche est en cours ou en débriefing."
                    : "Dès que deux agents au moins sont présents et que chacun est prêt, l’hôte peut lancer la manche."}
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
                        ? "Reprendre la manche"
                        : "Voir le résultat"}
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
                        Nouvelle manche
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
                      {me?.ready ? "Annuler ma disponibilité" : "Je suis prêt"}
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
                        Lancer la manche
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
                    {me?.host ? "Fermer le salon" : "Quitter le salon"}
                  </Button>
                ) : (
                  <>
                    <p>
                      {me?.host
                        ? "Le salon sera fermé pour tous les agents."
                        : "Vous quitterez le salon."}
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
                      Confirmer
                    </Button>
                    <Button onClick={() => setConfirmLeave(false)}>
                      Annuler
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
              ? " · Nouvelle vérification automatique en cours."
              : ""}
          </p>
        )}
      </main>
    </div>
  );
}
