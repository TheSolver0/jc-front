import { useText } from "../../app/i18n";
import { gsap } from "gsap";
import { useLayoutEffect, useRef, useState } from "react";
import { sfx } from "../../audio/sfx";
import { CHARACTERS } from "../../cinematics/characters";
import { Portrait } from "../../cinematics/Portrait";
import type { MissionView } from "../../game/engine/types";
import { Button, Meter } from "../../ui/components";
import { Scramble } from "../../ui/Scramble";

/** Écran « Mission accomplie » : déchiffrement, révélation, progression. */
export function Debrief({
  mission,
  plaintext,
  debrief,
  keyValue,
  completedCount,
  total,
  isCompleted,
  hasNext,
  reduced,
  onNext,
  onHQ,
}: {
  mission: MissionView;
  plaintext: string;
  debrief: string[];
  keyValue?: number;
  completedCount: number;
  total: number;
  isCompleted: (i: number) => boolean;
  hasNext: boolean;
  reduced: boolean;
  onNext: () => void;
  onHQ: () => void;
}) {
  const t = useText();
  const root = useRef<HTMLDivElement>(null);
  const [decoded, setDecoded] = useState(reduced);
  const supervisor = CHARACTERS.supervisor;
  const finished = completedCount === total;

  useLayoutEffect(() => {
    sfx.play("success");
    if (reduced || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".debrief__flash", {
        opacity: 0.9,
        duration: 0.9,
        ease: "power2.out",
      });
      gsap.from(".debrief__stamp", {
        scale: 1.6,
        opacity: 0,
        duration: 0.5,
        ease: "power3.out",
        delay: 0.15,
      });
      gsap.from(".debrief__msg", {
        y: 12,
        opacity: 0,
        duration: 0.6,
        ease: "power2.out",
        delay: 0.25,
      });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  useLayoutEffect(() => {
    if (!decoded || reduced || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".debrief__reveal > *", {
        y: 14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.12,
        ease: "power2.out",
      });
    }, root);
    return () => ctx.revert();
  }, [decoded, reduced]);

  return (
    <div
      className="debrief screen-enter"
      ref={root}
      role="region"
      aria-label={t("Mission accomplie")}
    >
      <div className="debrief__flash" aria-hidden="true" />
      <div className="debrief__inner">
        <div className="debrief__head">
          <span className="debrief__stamp stamp stamp--cyan">
            {t("Transmission déchiffrée")}
          </span>
          <span className="label">
            {t("Mission ")}
            {String(mission.number).padStart(2, "0")} · {mission.title}
          </span>
        </div>

        <p className="debrief__msg mono">
          <Scramble
            from={mission.ciphertext}
            to={plaintext}
            duration={Math.min(2600, 900 + plaintext.length * 18)}
            reduced={reduced}
            onDone={() => setDecoded(true)}
          />
        </p>

        {decoded && (
          <div className="debrief__reveal">
            <div className="debrief__speaker">
              <div className="debrief__portrait">
                <Portrait character={supervisor} />
              </div>
              <div>
                <span className="label label--amber">{supervisor.name}</span>
                <span className="debrief__role">{supervisor.role}</span>
              </div>
            </div>
            <div className="debrief__lines">
              {debrief.map((l, i) => (
                <p key={i}>{l}</p>
              ))}
            </div>

            <div className="debrief__progress">
              <div className="debrief__progress-row">
                <span className="label">
                  {mission.campaignId === "signal-de-nuit"
                    ? t("Signal de nuit")
                    : t("Opération César")}
                </span>
                <span className="mono debrief__count">
                  {completedCount}/{total}
                </span>
              </div>
              <Meter total={total} done={isCompleted} />
              {keyValue !== undefined && (
                <span className="debrief__key label">
                  {t("Clé consignée au QG · décalage ")}
                  {keyValue}
                </span>
              )}
            </div>

            <div className="debrief__actions">
              {hasNext ? (
                <Button
                  variant="primary"
                  size="lg"
                  arrow
                  onClick={onNext}
                  autoFocus
                >
                  {t("Mission suivante")}
                </Button>
              ) : (
                finished && (
                  <p className="debrief__end">
                    {t("Toutes les transmissions ont été déchiffrées.")}
                  </p>
                )
              )}
              <Button
                variant={hasNext ? "secondary" : "primary"}
                size="lg"
                onClick={onHQ}
              >
                {t("Quartier général")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
