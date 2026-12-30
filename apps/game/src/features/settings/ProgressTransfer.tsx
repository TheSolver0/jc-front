import { useText } from "../../app/i18n";
import { useRef, useState } from "react";
import { useGame } from "../../app/GameProvider";
import type { PlayerProgress } from "../../game/progress/model";
import { previousProgress } from "../../game/progress/storage";
import {
  exportProgress,
  maxBytes,
  parseProgress,
  summary,
} from "../../game/progress/transfer";
import { Button } from "../../ui/components";
import "./transfer.css";

export function ProgressTransfer() {
  const t = useText();
  const { progress, restoreProgress } = useGame();
  const input = useRef<HTMLInputElement>(null);
  const [candidate, preview] = useState<PlayerProgress | null>(null);
  const [message, report] = useState("");
  const [reading, setReading] = useState(false);
  const previous = previousProgress();
  function download() {
    try {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(exportProgress(progress));
      link.download = "JC-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      report(t("Export demandé. Vérifiez vos téléchargements."));
    } catch {
      report(
        t(
          "Export impossible. Vérifiez le format et la taille de votre progression.",
        ),
      );
    }
  }
  async function inspect(file: File) {
    preview(null);
    report("");
    if (file.size > maxBytes) {
      report(t("Fichier trop volumineux. Maximum 2 Mio."));
      return;
    }
    setReading(true);
    try {
      preview(parseProgress(await file.text()));
    } catch {
      report(
        t("Fichier illisible ou incompatible. Votre partie reste intacte."),
      );
    } finally {
      setReading(false);
    }
  }
  function confirm() {
    if (!candidate) return;
    try {
      restoreProgress(candidate);
      preview(null);
      report(
        t(
          "Progression restaurée. La partie précédente reste disponible sur cet appareil.",
        ),
      );
    } catch {
      report(
        t(
          "Restauration impossible. Vérifiez l’espace disponible et rechargez la page si la partie a changé.",
        ),
      );
    }
  }
  return (
    <div className="transfer">
      <h3 className="set-row__label">{t("Transférer ma partie")}</h3>
      <p className="set-row__hint">
        {t(
          "Le fichier JSON contient votre indicatif, vos missions, vos notes et vos brouillons en clair. Gardez-le privé. Vos réglages restent sur cet appareil.",
        )}
      </p>
      <input
        ref={input}
        type="file"
        hidden
        accept=".json,application/json"
        aria-label={t("Fichier de progression")}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void inspect(file);
        }}
      />
      <div className="transfer__actions">
        <Button onClick={download}>{t("Exporter")}</Button>
        <Button disabled={reading} onClick={() => input.current?.click()}>
          {t("Importer")}
        </Button>
        {previous && (
          <Button
            variant="ghost"
            disabled={reading}
            onClick={() => {
              report("");
              try {
                preview(parseProgress(JSON.stringify(previous)));
              } catch {
                preview(null);
                report(t("Copie locale illisible."));
              }
            }}
          >
            {t("Partie précédente")}
          </Button>
        )}
      </div>
      {candidate && (
        <div className="transfer__preview">
          <strong>{t("Comparer avant de remplacer")}</strong>
          <p>
            {t("Sur cet appareil · ")}
            {summary(progress)}
          </p>
          <p>
            {t("À restaurer · ")}
            {summary(candidate)}
          </p>
          <p className="set-row__hint">
            {t(
              "Les parties ne seront pas fusionnées. La partie actuelle deviendra la seule copie de secours.",
            )}
          </p>
          <div className="transfer__actions">
            <Button variant="amber" onClick={confirm}>
              {t("Remplacer ma partie")}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                preview(null);
                report("");
              }}
            >
              {t("Annuler")}
            </Button>
          </div>
        </div>
      )}
      <div role="status">{reading ? t("Lecture en cours…") : message}</div>
    </div>
  );
}
