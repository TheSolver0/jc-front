import { useState } from "react";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import { useCampaign } from "../../app/useCampaign";
import { PLAYER_ROLE } from "../../cinematics/characters";
import { DEFAULT_CAMPAIGN_ID } from "../../game/content";
import { ENIGMA_TYPE_LABEL } from "../../game/engine/types";
import { Button, Frame, Meter, TopBar } from "../../ui/components";
import { Icon } from "../../ui/Icon";
import "./hq.css";

export function HQScreen() {
  const { progress, missionProgress, setCodename } = useGame();
  const camp = useCampaign(DEFAULT_CAMPAIGN_ID);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(progress.agent.codename);
  const missions = camp.campaign?.missions ?? [];
  const enlisted = new Date(progress.agent.enlistedAt).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const lastReached = [...missions].reverse().find((m) => camp.isUnlocked(m.id));
  const currentIdx = camp.next ? missions.findIndex((m) => m.id === camp.next!.id) : -1;

  const saveName = () => {
    const v = draft.trim().toUpperCase().slice(0, 20);
    if (v) setCodename(v);
    else setDraft(progress.agent.codename);
    setEditing(false);
  };

  return (
    <div className="screen hq">
      <TopBar
        eyebrow="JC · Division Chiffre"
        title="Quartier général"
        onBack={() => navigate({ name: "home" })}
        actions={<Button variant="ghost" icon="settings" aria-label="Paramètres" onClick={() => navigate({ name: "settings" })} />}
      />
      <div className="screen__content hq__grid screen-enter">
        <section className="hq__agent" aria-labelledby="agent-h">
          <span className="label">Identité d'agent</span>
          {editing ? (
            <form
              className="hq__name-form"
              onSubmit={(e) => {
                e.preventDefault();
                saveName();
              }}
            >
              <label htmlFor="codename" className="sr-only">
                Indicatif
              </label>
              <input
                id="codename"
                className="field"
                value={draft}
                maxLength={20}
                autoFocus
                autoCapitalize="characters"
                onChange={(e) => setDraft(e.target.value)}
                onBlur={saveName}
              />
            </form>
          ) : (
            <h2 id="agent-h" className="hq__codename">
              {progress.agent.codename}
              <button className="hq__edit" onClick={() => setEditing(true)} aria-label="Modifier l'indicatif">
                Modifier
              </button>
            </h2>
          )}
          <dl className="hq__facts">
            <div>
              <dt className="label">Affectation</dt>
              <dd>{PLAYER_ROLE}</dd>
            </div>
            <div>
              <dt className="label">Recrutement</dt>
              <dd>{enlisted}</dd>
            </div>
            <div>
              <dt className="label">Dernier niveau atteint</dt>
              <dd>{lastReached ? `Mission ${String(lastReached.number).padStart(2, "0")}` : "—"}</dd>
            </div>
          </dl>
          <p className="hq__local">
            <Icon name="lock" size={14} /> Données conservées localement sur cet appareil. Aucune synchronisation.
          </p>
        </section>

        <section className="hq__campaign" aria-labelledby="camp-h">
          <div className="hq__campaign-head">
            <span className="label label--cyan">{camp.campaign?.subtitle ?? "Campagne"} · En cours</span>
            <h2 id="camp-h">{camp.campaign?.title ?? "…"}</h2>
            <p>{camp.campaign?.synopsis}</p>
          </div>
          <div className="hq__progress">
            <div className="hq__progress-row">
              <span className="label">Progression générale</span>
              <span className="mono hq__count">
                {camp.completedCount}/{camp.total}
              </span>
            </div>
            <Meter total={camp.total} done={(i) => camp.completed.has(missions[i]?.id)} current={currentIdx} />
          </div>
          {camp.next ? (
            <div className="hq__resume">
              <div>
                <span className="label label--amber">Mission à poursuivre</span>
                <p className="hq__resume-title">
                  <span className="mono">{String(camp.next.number).padStart(2, "0")}</span> {camp.next.title}
                </p>
              </div>
              <Button variant="primary" size="lg" arrow onClick={() => navigate({ name: "mission", id: camp.next!.id })}>
                {camp.completedCount === 0 ? "Commencer" : "Reprendre"}
              </Button>
            </div>
          ) : (
            camp.finished && (
              <div className="hq__resume hq__resume--done">
                <span className="stamp stamp--cyan">Opération terminée</span>
                <p>Toutes les transmissions ont été déchiffrées. Vous pouvez rejouer chaque mission.</p>
              </div>
            )
          )}
        </section>

        <section className="hq__missions" aria-labelledby="missions-h">
          <h2 id="missions-h" className="label">
            Transmissions · {camp.campaign?.title}
          </h2>
          <ol className="mlist">
            {missions.map((m) => {
              const done = camp.completed.has(m.id);
              const open = camp.isUnlocked(m.id);
              const mp = missionProgress(DEFAULT_CAMPAIGN_ID, m.id);
              const status = done ? "done" : open ? (camp.next?.id === m.id ? "current" : "open") : "locked";
              return (
                <li key={m.id}>
                  <Frame as="div" className={`mrow mrow--${status}`} bodyClassName="mrow__body">
                    <button
                      className="mrow__btn"
                      disabled={!open}
                      onClick={() => navigate({ name: "mission", id: m.id })}
                      aria-label={`Mission ${m.number} : ${m.title}${open ? "" : " (verrouillée)"}`}
                    >
                      <span className="mrow__num mono">{String(m.number).padStart(2, "0")}</span>
                      <span className="mrow__main">
                        <span className="mrow__title">{open ? m.title : "Transmission non interceptée"}</span>
                        <span className="mrow__meta">
                          {m.keyHidden && m.enigmaType ? ENIGMA_TYPE_LABEL[m.enigmaType] : "Clé fournie"}
                          {done && mp.keyFound !== undefined && (
                            <span className="mrow__key mono"> · clé {mp.keyFound}</span>
                          )}
                        </span>
                      </span>
                      <span className="mrow__state">
                        {status === "done" && <Icon name="check" size={18} />}
                        {status === "current" && <span className="mrow__pulse" />}
                        {status === "locked" && <Icon name="lock" size={16} />}
                        {status === "open" && <Icon name="arrow" size={16} />}
                      </span>
                    </button>
                  </Frame>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
