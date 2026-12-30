import { useText } from "../../app/i18n";
import {
  HINT_LEVEL_LABEL,
  type Hint,
  type HintLevel,
} from "../../game/engine/types";
import { Button } from "../../ui/components";
import { Icon } from "../../ui/Icon";

export function HintsPanel({
  levels,
  revealed,
  loading,
  onReveal,
  onTutorial,
}: {
  levels: HintLevel[];
  revealed: Hint[];
  loading: boolean;
  onReveal: () => void;
  onTutorial?: () => void;
}) {
  const t = useText();
  const nextIndex = revealed.length;
  return (
    <div className="hints">
      <p className="hints__intro">
        {t(
          "Les indices se débloquent un par un, du plus discret au plus explicite. Aucun ne donne la réponse complète.",
        )}
      </p>
      <ol className="hints__list">
        {levels.map((level, i) => {
          const hint = revealed[i];
          const isNext = i === nextIndex;
          return (
            <li
              key={i}
              className={`hint ${hint ? "is-open" : isNext ? "is-next" : "is-locked"}`}
            >
              <div className="hint__head">
                <span className="hint__num mono">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="hint__level">{HINT_LEVEL_LABEL[level]}</span>
                {!hint && !isNext && <Icon name="lock" size={14} />}
              </div>
              {hint && <p className="hint__text">{hint.text}</p>}
              {isNext && (
                <Button
                  variant="amber"
                  block
                  onClick={onReveal}
                  disabled={loading}
                  icon="hint"
                >
                  {loading ? "Transmission…" : `Demander l'indice ${i + 1}`}
                </Button>
              )}
            </li>
          );
        })}
      </ol>
      {onTutorial && (
        <button type="button" className="hints__tutorial" onClick={onTutorial}>
          <Icon name="replay" size={14} />
          {t(" Revoir l'initiation au protocole César")}
        </button>
      )}
    </div>
  );
}
