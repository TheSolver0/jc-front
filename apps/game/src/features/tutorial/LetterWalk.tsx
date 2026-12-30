import { useText } from "../../app/i18n";
import { useEffect, useState } from "react";
import { ALPHABET, walk } from "../../game/tutorial/tutorial";

/**
 * Démonstration animée sur UNE lettre : un repère avance (ou recule) de
 * `steps` positions dans une fenêtre de l'alphabet. Réservé au tutoriel.
 */
export function LetterWalk({
  letter,
  steps,
  reduced,
  replayKey = 0,
}: {
  letter: string;
  steps: number;
  reduced: boolean;
  replayKey?: number;
}) {
  const t = useText();
  const path = walk(letter, steps);
  const n = Math.abs(steps);
  const [pos, setPos] = useState(reduced ? n : 0);

  useEffect(() => {
    if (reduced) {
      setPos(n);
      return;
    }
    setPos(0);
    let i = 0;
    const t = setInterval(() => {
      i++;
      setPos(i);
      if (i >= n) clearInterval(t);
    }, 520);
    return () => clearInterval(t);
  }, [letter, steps, reduced, replayKey, n]);

  // Fenêtre : une lettre de marge de part et d'autre du trajet.
  const start = ALPHABET.indexOf(letter);
  const from = steps > 0 ? start - 1 : start + steps - 1;
  const cells = Array.from(
    { length: n + 3 },
    (_, i) => ALPHABET[(((from + i) % 26) + 26) % 26],
  );
  const startIdx = steps > 0 ? 1 : n + 1;
  const target = path[n - 1];
  const done = pos >= n;
  const sign = steps > 0 ? "+" : "−";

  return (
    <div className="walk" aria-live="polite">
      <ol className="walk__strip" aria-hidden="true">
        {cells.map((c, i) => {
          const offset = steps > 0 ? i - startIdx : startIdx - i; // nb de pas depuis le départ
          const state =
            i === startIdx
              ? "start"
              : offset >= 1 && offset <= pos
                ? offset === n
                  ? "target"
                  : "path"
                : "idle";
          return (
            <li key={`${c}-${i}`} className={`walk__cell is-${state}`}>
              <span className="walk__letter">{c}</span>
              <span className="walk__step mono">
                {state === "path" || state === "target"
                  ? `${sign}${offset}`
                  : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <p className={`walk__result mono ${done ? "is-done" : ""}`}>
        <span className="walk__from">{letter}</span>
        <span className="walk__op">
          {sign}
          {n}
        </span>
        <span className="walk__arrow">→</span>
        <span className="walk__to">{done ? target : "?"}</span>
      </p>
      <span className="sr-only">
        {letter} {steps > 0 ? t("avance") : t("recule")} de {n}
        {t(" positions et devient ")}
        {target}.
      </span>
    </div>
  );
}
