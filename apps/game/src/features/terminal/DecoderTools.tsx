import { useText } from "../../app/i18n";
import { useState } from "react";
import { AlphabetStrip } from "./AlphabetStrip";
import "./terminal.css";
import "./decoder-tools.css";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function DecoderTools({ shift }: { shift?: number }) {
  const t = useText();
  const [trial, setTrial] = useState(3);
  const [notes, setNotes] = useState("");
  const key = shift ?? trial;
  return (
    <details className="decoder-tools" open>
      <summary>{t("Outils de déchiffrement")}</summary>
      <AlphabetStrip />
      {shift === undefined && (
        <label>
          {t("Décalage d’essai")}{" "}
          <input
            type="number"
            min={0}
            max={25}
            value={trial}
            onChange={(e) =>
              setTrial(Math.min(25, Math.max(0, Number(e.target.value))))
            }
          />
        </label>
      )}
      <div
        className="decoder-tools__mapping"
        aria-label={t("Correspondances chiffré vers clair")}
      >
        {[...letters].map((letter, index) => (
          <span key={letter}>
            {letter}
            <small>↓</small>
            <strong>{letters[(index - key + 26) % 26]}</strong>
          </span>
        ))}
      </div>
      <label>
        {t("Notes personnelles")}
        <textarea
          className="field"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1000}
        />
      </label>
    </details>
  );
}
