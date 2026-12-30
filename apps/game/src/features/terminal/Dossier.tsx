import { useText } from "../../app/i18n";
import { ENIGMA_TYPE_LABEL, type MissionView } from "../../game/engine/types";
import { Evidence } from "./Evidence";

export function Dossier({ mission }: { mission: MissionView }) {
  const t = useText();
  return (
    <div className="dossier">
      <section className="dossier__brief" aria-labelledby="brief-h">
        <h2 id="brief-h" className="label label--cyan">
          {t("Contexte")}
        </h2>
        {mission.briefing.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </section>

      {mission.enigma && (
        <section className="dossier__enigma" aria-labelledby="enigma-h">
          <div className="dossier__enigma-head">
            <h2 id="enigma-h" className="label label--amber">
              {t("Énigme · ")}
              {t(ENIGMA_TYPE_LABEL[mission.enigma.type])}
            </h2>
          </div>
          <p className="dossier__prompt">{mission.enigma.prompt}</p>
          <div className="dossier__evidence">
            {mission.enigma.evidence.map((e, i) => (
              <Evidence key={i} item={e} index={i} />
            ))}
          </div>
          <p className="dossier__question">
            <span className="label">{t("Question")}</span>
            {mission.enigma.question}
          </p>
        </section>
      )}
    </div>
  );
}
