import { useText } from "../../app/i18n";
import { track } from "../account/analytics";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { sfx } from "../../audio/sfx";
import { useGame } from "../../app/GameProvider";
import { navigate } from "../../app/router";
import { useCampaign } from "../../app/useCampaign";
import { DEFAULT_CAMPAIGN_ID, campaignForMission } from "../../game/content";
import { countLetters } from "../../game/engine/answer";
import type { Hint, MissionView } from "../../game/engine/types";
import type { AnswerResult } from "../../services/api";
import { Button, Sheet, SoundToggle, TopBar } from "../../ui/components";
import { useMediaQuery } from "../../ui/hooks";
import { Icon } from "../../ui/Icon";
import { AlphabetStrip } from "./AlphabetStrip";
import { CipherText } from "./CipherText";
import { Debrief } from "./Debrief";
import { Dossier } from "./Dossier";
import { HintsPanel } from "./HintsPanel";
import { KeySlot } from "./KeySlot";
import "./terminal.css";

type Tab = "brief" | "transmission";
type MobileTool = "hints" | "notes" | null;

export function TerminalScreen({ missionId }: { missionId: string }) {
  const t = useText();
  const campaignId = campaignForMission(missionId) ?? DEFAULT_CAMPAIGN_ID;
  const ref = useMemo(
    () => ({ campaignId, missionId }),
    [campaignId, missionId],
  );
  const game = useGame();
  const {
    api,
    updateMission,
    completeMission,
    reducedMotion,
    settings,
    updateSettings,
  } = game;
  useEffect(() => {
    if (settings.campaignId !== campaignId) updateSettings({ campaignId });
  }, [campaignId, settings.campaignId, updateSettings]);
  const camp = useCampaign(campaignId);
  const mp = game.missionProgress(campaignId, missionId);
  const isDesktop = useMediaQuery("(min-width: 960px)");

  const [mission, setMission] = useState<MissionView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answer, setAnswer] = useState(mp.draft ?? "");
  const [notes, setNotes] = useState(mp.notes ?? "");
  const [status, setStatus] = useState<"idle" | "checking" | "error">("idle");
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [hints, setHints] = useState<Hint[]>([]);
  const [hintLoading, setHintLoading] = useState(false);
  const [tool, setTool] = useState<MobileTool>(null);
  const [alphabetOpen, setAlphabetOpen] = useState(false);
  const [aligned, setAligned] = useState(true);
  const [tab, setTab] = useState<Tab>(
    mp.draft || mp.hintsRevealed || mp.completedAt ? "transmission" : "brief",
  );
  const [shake, setShake] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  /* Chargement de la mission et des indices déjà obtenus */
  useEffect(() => {
    let alive = true;
    api
      .getMission(ref)
      .then((m) => alive && setMission(m))
      .catch((e: Error) => alive && setLoadError(e.message));
    const already = mp.hintsRevealed;
    if (already > 0) {
      Promise.all(
        Array.from({ length: already }, (_, i) => api.getHint(ref, i)),
      )
        .then((h) => alive && setHints(h))
        .catch(() => undefined);
    }
    return () => {
      alive = false;
    };
    // Les indices suivants sont ajoutés par l'action du joueur.
  }, [api, ref]);

  /* Champ de réponse : hauteur ajustée au contenu (jusqu'à 5 lignes) */
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 5 * 26 + 22)}px`;
  }, [answer, tab]);

  const submit = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      if (!answer.trim() || status === "checking") return;
      setStatus("checking");
      try {
        const r = await api.submitAnswer(ref, answer);
        if (r.correct) {
          completeMission(campaignId, missionId);
          track("mission_complete");
          if (r.keyValue !== undefined)
            updateMission(campaignId, missionId, { keyFound: r.keyValue });
          inputRef.current?.blur();
          setStatus("idle");
          setResult(r);
        } else {
          setStatus("error");
          setShake((n) => n + 1);
          sfx.play("error");
        }
      } catch {
        setStatus("error");
      }
    },
    [
      answer,
      status,
      api,
      ref,
      completeMission,
      updateMission,
      campaignId,
      missionId,
    ],
  );

  const revealHint = useCallback(async () => {
    if (!mission || hints.length >= mission.hintCount) return;
    setHintLoading(true);
    try {
      const h = await api.getHint(ref, hints.length);
      sfx.play("open");
      setHints((prev) => [...prev, h]);
      updateMission(campaignId, missionId, { hintsRevealed: hints.length + 1 });
    } finally {
      setHintLoading(false);
    }
  }, [mission, hints.length, api, ref, updateMission, campaignId, missionId]);

  const submitKey = useCallback(
    async (key: number) => {
      const r = await api.submitKey(ref, key);
      if (r.correct) {
        sfx.play("lock");
        updateMission(campaignId, missionId, { keyFound: key });
      } else sfx.play("error");
      return r.correct;
    },
    [api, ref, updateMission, campaignId, missionId],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  };

  const goHQ = () => navigate({ name: "hq" });

  /* ------------------------------ États limites ------------------------------ */
  if (loadError) {
    return (
      <div className="screen">
        <TopBar title={t("Liaison interrompue")} onBack={goHQ} />
        <div className="screen__content">
          <p>{loadError}</p>
        </div>
      </div>
    );
  }
  if (!mission || !camp.campaign) {
    return (
      <div className="screen terminal-loading" aria-busy="true">
        <span className="label label--cyan">{t("Ouverture du canal…")}</span>
      </div>
    );
  }
  if (!camp.isUnlocked(missionId)) {
    return (
      <div className="screen">
        <TopBar
          title={`Mission ${String(mission.number).padStart(2, "0")}`}
          onBack={goHQ}
        />
        <div className="screen__content terminal-locked">
          <Icon name="lock" size={28} />
          <h2>{t("Accès refusé")}</h2>
          <p>
            {t(
              "Cette transmission n'a pas encore été interceptée. Terminez les missions précédentes.",
            )}
          </p>
          <Button variant="primary" onClick={goHQ}>
            {t("Quartier général")}
          </Button>
        </div>
      </div>
    );
  }

  const total = countLetters(mission.ciphertext);
  const typed = countLetters(answer);
  const nn = String(mission.number).padStart(2, "0");
  const missions = camp.campaign.missions;
  const keyKnown = mission.key.visibility === "given" ? mission.key : undefined;

  const hintsPanel = (
    <HintsPanel
      levels={mission.hintLevels}
      revealed={hints}
      loading={hintLoading}
      onReveal={revealHint}
      onTutorial={() =>
        navigate({ name: "tutorial", offer: false, returnTo: missionId })
      }
    />
  );
  const notesPanel = (
    <div className="notes">
      <label className="label" htmlFor={`notes-${isDesktop ? "d" : "m"}`}>
        {t("Carnet de l'agent · conservé sur cet appareil")}
      </label>
      <textarea
        id={`notes-${isDesktop ? "d" : "m"}`}
        className="field notes__field"
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          updateMission(campaignId, missionId, {
            notes: e.target.value || undefined,
          });
        }}
        placeholder={t("Hypothèses, lettres déjà trouvées…")}
        rows={8}
        spellCheck={false}
      />
    </div>
  );

  return (
    <div className="terminal" data-tab={tab}>
      <TopBar
        eyebrow={`Mission ${nn} · ${mission.algorithmLabel}`}
        title={mission.title}
        onBack={goHQ}
        backLabel="Retour au quartier général"
        actions={
          <SoundToggle
            on={settings.sound}
            onToggle={() => updateSettings({ sound: !settings.sound })}
          />
        }
      />

      <div
        className="terminal__tabs"
        role="tablist"
        aria-label={t("Sections de la mission")}
      >
        <button
          role="tab"
          aria-selected={tab === "brief"}
          onClick={() => setTab("brief")}
          className="terminal__tab"
        >
          {t("Dossier")}
          {mission.enigma && (
            <span className="terminal__tab-badge">{t("Énigme")}</span>
          )}
        </button>
        <button
          role="tab"
          aria-selected={tab === "transmission"}
          onClick={() => setTab("transmission")}
          className="terminal__tab"
        >
          {t("Transmission")}
        </button>
      </div>

      <div className="terminal__body">
        <aside
          className="terminal__dossier"
          aria-label={t("Dossier de mission")}
        >
          <Dossier mission={mission} />
          <div className="terminal__to-transmission">
            <Button
              variant="primary"
              block
              arrow
              onClick={() => setTab("transmission")}
            >
              {t("Ouvrir la transmission")}
            </Button>
          </div>
        </aside>

        <main className="terminal__work">
          <div className="terminal__scroll">
            <KeySlot
              given={keyKnown}
              found={mp.keyFound}
              onSubmit={submitKey}
            />

            <section
              className={`transmission frame frame--cyan ${status === "error" ? "is-error" : ""}`}
              key={shake}
            >
              <header className="frame__head">
                <span className="label label--cyan">
                  {t("Transmission interceptée")}
                </span>
                <label className="transmission__toggle">
                  <input
                    type="checkbox"
                    checked={aligned}
                    onChange={(e) => setAligned(e.target.checked)}
                  />
                  <span>{t("Vue alignée")}</span>
                </label>
              </header>
              <div className="frame__body">
                <CipherText
                  ciphertext={mission.ciphertext}
                  answer={answer}
                  aligned={aligned}
                />
              </div>
              {mp.completedAt && (
                <footer className="transmission__done">
                  <Icon name="check" size={14} />
                  {t(" Déjà déchiffrée. Vous pouvez la rejouer.")}
                </footer>
              )}
            </section>
          </div>

          {alphabetOpen && <AlphabetStrip id="alphabet-tool" />}

          <form className="dock" onSubmit={submit}>
            <div className="dock__tools">
              <button
                type="button"
                className={`dock__tool ${alphabetOpen ? "is-on" : ""}`}
                aria-expanded={alphabetOpen}
                aria-controls="alphabet-tool"
                onClick={() => {
                  sfx.play("open");
                  setAlphabetOpen((v) => !v);
                }}
              >
                <Icon name="alphabet" size={18} />
                <span>{t("Alphabet")}</span>
              </button>
              {!isDesktop && (
                <>
                  <button
                    type="button"
                    className="dock__tool"
                    onClick={() => setTool("hints")}
                  >
                    <Icon name="hint" size={18} />
                    <span>
                      {t("Indices")}{" "}
                      <span className="mono">
                        {hints.length}/{mission.hintCount}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="dock__tool"
                    onClick={() => setTool("notes")}
                  >
                    <Icon name="notes" size={18} />
                    <span>{t("Carnet")}</span>
                  </button>
                </>
              )}
              <span
                className={`dock__count mono ${typed === total ? "is-full" : ""}`}
                aria-live="off"
              >
                {typed}/{total}
                <span className="sr-only">{t(" lettres saisies")}</span>
              </span>
            </div>
            <div className="dock__row">
              <label htmlFor="answer" className="sr-only">
                {t("Message déchiffré")}
              </label>
              <textarea
                id="answer"
                ref={inputRef}
                className="field dock__input"
                rows={1}
                value={answer}
                placeholder={t("Saisissez le message en clair…")}
                autoCapitalize="characters"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="send"
                aria-invalid={status === "error"}
                aria-describedby="answer-feedback"
                onChange={(e) => {
                  setAnswer(e.target.value);
                  updateMission(campaignId, missionId, {
                    draft: e.target.value || undefined,
                  });
                  if (status === "error") setStatus("idle");
                }}
                onKeyDown={onKeyDown}
              />
              <Button
                type="submit"
                variant="primary"
                disabled={!answer.trim() || status === "checking"}
                silent
              >
                <span className="dock__send-label">{t("Transmettre")}</span>
                <Icon name="arrow" size={18} className="dock__send-icon" />
              </Button>
            </div>
            <p
              id="answer-feedback"
              className={`dock__feedback ${status === "error" ? "is-error" : ""}`}
              role="status"
            >
              {status === "error"
                ? t(
                    "Transmission rejetée : le texte ne correspond pas au message d'origine.",
                  )
                : t("Majuscules, accents et ponctuation sont ignorés.")}
            </p>
          </form>
        </main>

        {isDesktop && (
          <aside
            className="terminal__tools"
            aria-label={t("Outils de l'agent")}
          >
            <section>
              <h2 className="terminal__tools-h">
                <Icon name="hint" size={16} />
                {t(" Indices")}
              </h2>
              {hintsPanel}
            </section>
            <section>
              <h2 className="terminal__tools-h">
                <Icon name="notes" size={16} />
                {t(" Carnet")}
              </h2>
              {notesPanel}
            </section>
          </aside>
        )}
      </div>

      {!isDesktop && tool === "hints" && (
        <Sheet title={t("Indices")} icon="hint" onClose={() => setTool(null)}>
          {hintsPanel}
        </Sheet>
      )}
      {!isDesktop && tool === "notes" && (
        <Sheet title={t("Carnet")} icon="notes" onClose={() => setTool(null)}>
          {notesPanel}
        </Sheet>
      )}

      {result && result.plaintext && (
        <Debrief
          mission={mission}
          plaintext={result.plaintext}
          debrief={result.debrief ?? []}
          keyValue={result.keyValue}
          completedCount={camp.completedCount}
          total={camp.total}
          isCompleted={(i) => camp.completed.has(missions[i]?.id)}
          hasNext={!!camp.next}
          reduced={reducedMotion}
          onNext={() =>
            camp.next && navigate({ name: "mission", id: camp.next.id })
          }
          onHQ={goHQ}
        />
      )}
    </div>
  );
}
