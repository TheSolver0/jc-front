import { AgentCard } from "../agent/AgentCard";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import { useCampaign } from "../../app/useCampaign";
import { DEFAULT_CAMPAIGN_ID } from "../../game/content";
import { ENIGMA_TYPE_LABEL } from "../../game/engine/types";
import { Button, Frame, Meter, TopBar } from "../../ui/components";
import { Icon } from "../../ui/Icon";
import "./hq.css";

export function HQScreen() {
  const { missionProgress } = useGame();
  const camp = useCampaign(DEFAULT_CAMPAIGN_ID);
  const missions = camp.campaign?.missions ?? [];
  const currentIdx = camp.next
    ? missions.findIndex((m) => m.id === camp.next!.id)
    : -1;

  return (
    <div className="screen hq">
      <TopBar
        eyebrow="JC · Division Chiffre"
        title="Quartier général"
        onBack={() => navigate({ name: "home" })}
        actions={
          <Button
            variant="ghost"
            icon="settings"
            aria-label="Paramètres"
            onClick={() => navigate({ name: "settings" })}
          />
        }
      />
      <div className="screen__content hq__grid screen-enter">
        <AgentCard />

        <section className="hq__campaign" aria-labelledby="camp-h">
          <div className="hq__campaign-head">
            <span className="label label--cyan">
              {camp.campaign?.subtitle ?? "Campagne"} ·{" "}
              {camp.finished ? "Terminée" : "En cours"}
            </span>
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
            <Meter
              total={camp.total}
              done={(i) => camp.completed.has(missions[i]?.id)}
              current={currentIdx}
            />
          </div>
          {camp.next ? (
            <div className="hq__resume">
              <div>
                <span className="label label--amber">Mission à poursuivre</span>
                <p className="hq__resume-title">
                  <span className="mono">
                    {String(camp.next.number).padStart(2, "0")}
                  </span>{" "}
                  {camp.next.title}
                </p>
              </div>
              <Button
                variant="primary"
                size="lg"
                arrow
                onClick={() => navigate({ name: "mission", id: camp.next!.id })}
              >
                {camp.completedCount === 0 ? "Commencer" : "Reprendre"}
              </Button>
            </div>
          ) : (
            camp.finished && (
              <div className="hq__resume hq__resume--done">
                <span className="stamp stamp--cyan">Opération terminée</span>
                <p>
                  Toutes les transmissions ont été déchiffrées. Vous pouvez
                  rejouer chaque mission.
                </p>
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
              const status = done
                ? "done"
                : open
                  ? camp.next?.id === m.id
                    ? "current"
                    : "open"
                  : "locked";
              return (
                <li key={m.id}>
                  <Frame
                    as="div"
                    className={`mrow mrow--${status}`}
                    bodyClassName="mrow__body"
                  >
                    <button
                      className="mrow__btn"
                      disabled={!open}
                      onClick={() => navigate({ name: "mission", id: m.id })}
                      aria-label={`Mission ${m.number} : ${m.title}${open ? "" : " (verrouillée)"}`}
                    >
                      <span className="mrow__num mono">
                        {String(m.number).padStart(2, "0")}
                      </span>
                      <span className="mrow__main">
                        <span className="mrow__title">
                          {open ? m.title : "Transmission non interceptée"}
                        </span>
                        <span className="mrow__meta">
                          {m.keyHidden && m.enigmaType
                            ? ENIGMA_TYPE_LABEL[m.enigmaType]
                            : "Clé fournie"}
                          {done && mp.keyFound !== undefined && (
                            <span className="mrow__key mono">
                              {" "}
                              · clé {mp.keyFound}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="mrow__state">
                        {status === "done" && <Icon name="check" size={18} />}
                        {status === "current" && (
                          <span className="mrow__pulse" />
                        )}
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
