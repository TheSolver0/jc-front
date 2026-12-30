import { useText } from "../../app/i18n";
import { AgentCard } from "../agent/AgentCard";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import { useCampaign } from "../../app/useCampaign";
import { CampaignPicker } from "./CampaignPicker";
import { ENIGMA_TYPE_LABEL } from "../../game/engine/types";
import { Button, Frame, Meter, TopBar } from "../../ui/components";
import { Icon } from "../../ui/Icon";
import "./hq.css";

export function HQScreen() {
  const t = useText();
  const { missionProgress, settings } = useGame();
  const campaignId = settings.campaignId;
  const camp = useCampaign(campaignId);
  const missions = camp.campaign?.missions ?? [];
  const currentIdx = camp.next
    ? missions.findIndex((m) => m.id === camp.next!.id)
    : -1;

  return (
    <div className="screen hq">
      <TopBar
        eyebrow={t("JC · Division Chiffre")}
        title={t("Quartier général")}
        onBack={() => navigate({ name: "home" })}
        actions={
          <Button
            variant="ghost"
            icon="settings"
            aria-label={t("Paramètres")}
            onClick={() => navigate({ name: "settings" })}
          />
        }
      />
      <div className="screen__content hq__grid screen-enter">
        <AgentCard />

        <section className="hq__campaign" aria-labelledby="camp-h">
          <div className="hq__campaign-head">
            <CampaignPicker />
            <span className="label label--cyan">
              {camp.campaign?.subtitle ?? t("Campagne")} ·{" "}
              {camp.finished ? t("Terminée") : t("En cours")}
            </span>
            <h2 id="camp-h">{camp.campaign?.title ?? "…"}</h2>
            <p>{camp.campaign?.synopsis}</p>
          </div>
          <div className="hq__progress">
            <div className="hq__progress-row">
              <span className="label">{t("Progression générale")}</span>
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
                <span className="label label--amber">
                  {t("Mission à poursuivre")}
                </span>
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
                {camp.completedCount === 0 ? t("Commencer") : t("Reprendre")}
              </Button>
            </div>
          ) : (
            camp.finished && (
              <div className="hq__resume hq__resume--done">
                <span className="stamp stamp--cyan">
                  {t("Opération terminée")}
                </span>
                <p>
                  {t(
                    "Toutes les transmissions ont été déchiffrées. Vous pouvez rejouer chaque mission.",
                  )}
                </p>
              </div>
            )
          )}
        </section>

        <section className="hq__missions" aria-labelledby="missions-h">
          <h2 id="missions-h" className="label">
            {t("Transmissions · ")}
            {camp.campaign?.title}
          </h2>
          <ol className="mlist">
            {missions.map((m) => {
              const done = camp.completed.has(m.id);
              const open = camp.isUnlocked(m.id);
              const mp = missionProgress(campaignId, m.id);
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
                          {open ? m.title : t("Transmission non interceptée")}
                        </span>
                        <span className="mrow__meta">
                          {m.keyHidden && m.enigmaType
                            ? t(ENIGMA_TYPE_LABEL[m.enigmaType])
                            : t("Clé fournie")}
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
