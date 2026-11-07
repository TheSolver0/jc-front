import { gsap } from "gsap";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { sfx } from "../../audio/sfx";
import { City } from "../../ui/art/City";
import { Icon } from "../../ui/Icon";
import { CHARACTERS } from "../characters";
import { Backdrop } from "../Backdrop";
import { Portrait } from "../Portrait";
import { INTRO_SCRIPT as S } from "./script";
import "./intro.css";

/** Texte découpé en caractères pour les apparitions « machine à écrire ». */
function Typed({ text, className }: { text: string; className?: string }) {
  return (
    <span className={className} aria-label={text}>
      {text.split("").map((c, i) =>
        c === " " ? (
          " "
        ) : (
          <span key={i} className="ch" aria-hidden="true">
            {c}
          </span>
        ),
      )}
    </span>
  );
}

export interface IntroCinematicProps {
  /** Message intercepté, affiché sur les écrans (celui de la mission 1). */
  message: string;
  /** Transmission analysée au plan 2 (par défaut : `message`). */
  analysisMessage?: string;
  reduced: boolean;
  sound: boolean;
  onToggleSound: () => void;
  /** Appelé en fin de cinématique ou après « Ignorer ». */
  onFinish: (how: "complete" | "skip") => void;
}

/**
 * Cinématique d'introduction (≈30 s). Indépendante du moteur de jeu : elle
 * ne reçoit qu'un message à afficher et signale sa fin.
 */
export function IntroCinematic({ message, analysisMessage, reduced, sound, onToggleSound, onFinish }: IntroCinematicProps) {
  const root = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const voices = useRef<HTMLAudioElement[]>([]);
  const finished = useRef(false);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  // Référence stable : un nouveau rendu du parent (ex. couper le son)
  // ne doit jamais reconstruire la timeline.
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const progressRef = useRef<HTMLSpanElement>(null);
  const supervisor = CHARACTERS.supervisor;

  const finish = useCallback(
    (how: "complete" | "skip") => {
      if (finished.current) return;
      finished.current = true;
      tlRef.current?.pause();
      voices.current.forEach((a) => a.pause());
      if (how === "skip") sfx.stopAll();
      if (how === "skip" && root.current && !reduced) {
        gsap.to(root.current.querySelector(".cine__fade"), {
          opacity: 1,
          duration: 0.35,
          ease: "power1.in",
          onComplete: () => onFinishRef.current(how),
        });
      } else onFinishRef.current(how);
    },
    [reduced],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish("skip");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  useLayoutEffect(() => {
    if (!root.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
        onUpdate: () => {
          if (progressRef.current) progressRef.current.style.transform = `scaleX(${tl.progress()})`;
        },
        onComplete: () => finish("complete"),
      });
      tlRef.current = tl;
      const R = reduced;
      /** Mouvement de caméra : neutralisé en mouvement réduit. */
      const cam = (target: string, vars: gsap.TweenVars, at: number) => {
        if (!R) tl.to(target, vars, at);
      };
      const type = (target: string, at: number, per = 0.035) => {
        if (R) tl.fromTo(`${target}`, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, at);
        else {
          tl.set(target, { autoAlpha: 1 }, at);
          tl.fromTo(`${target} .ch`, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: per }, at);
        }
      };
      const shotIn = (sel: string, at: number, dur = 0.8) => tl.to(sel, { autoAlpha: 1, duration: R ? 0.6 : dur }, at);
      const shotOut = (sel: string, at: number, dur = 0.6) => tl.to(sel, { autoAlpha: 0, duration: dur }, at);

      gsap.set([".shot", ".js-hide"], { autoAlpha: 0 });
      gsap.set(".cine__fade", { opacity: 0 });

      /* ---------------- Plan 1 — L'interception (0–6 s) ---------------- */
      shotIn(".shot--intercept", 0.1, 0.4);
      tl.fromTo(".s1-city", { opacity: 0 }, { opacity: 1, duration: 2.2, ease: "power1.inOut" }, 0.8);
      tl.fromTo(".s1-scope", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.3);
      if (!R) {
        tl.fromTo(".s1-cam", { scale: 1.04, yPercent: 2 }, { scale: 1.18, yPercent: -1, duration: 6, ease: "none" }, 0);
        tl.to(".s1-scope path", { strokeDashoffset: -400, duration: 6, ease: "none" }, 0);
        tl.fromTo(
          ".city-wave",
          { attr: { r: 6 }, opacity: 0.9 },
          { attr: { r: 160 }, opacity: 0, duration: 1.8, stagger: { each: 0.6, repeat: 2 }, ease: "power1.out" },
          1.6,
        );
        tl.to(".city-beacon, .city-beacon-glow", { opacity: 0.2, duration: 0.25, repeat: 11, yoyo: true, ease: "steps(1)" }, 0.8);
      }
      shotIn(".s1-hud", 0.9, 0.6);
      const freq = { v: 88 };
      tl.to(
        freq,
        {
          v: 142.8,
          duration: R ? 0.1 : 2,
          ease: "power3.inOut",
          onUpdate: () => {
            const el = root.current?.querySelector(".s1-freq");
            if (el) el.textContent = `${freq.v.toFixed(3)} MHz`;
          },
        },
        1.2,
      );
      if (S.backdrops.city) {
        // Réticule accroché à la tour émettrice, dans le repère du décor.
        const c = S.backdrops.city.crop!;
        const origin = `${(S.signalOrigin.x / 100) * c.w} ${(S.signalOrigin.y / 100) * c.h}`;
        tl.fromTo(
          ".s1-lock",
          { scale: R ? 1 : 2.2, autoAlpha: 0, svgOrigin: origin },
          { scale: 1, autoAlpha: 1, svgOrigin: origin, duration: 0.5, ease: "back.out(2)" },
          2.8,
        );
        tl.to(".s1-lock", { stroke: "#edae62", duration: 0.1 }, 3.2);
      } else {
        tl.fromTo(".s1-reticle", { scale: R ? 1 : 1.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(2)" }, 2.8);
        tl.to(".s1-reticle", { borderColor: "#edae62", duration: 0.1 }, 3.2);
      }
      type(".s1-title", 3.4, 0.04);
      tl.fromTo(".s1-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power3.out" }, 4.5);
      tl.fromTo(".s1-origin", { autoAlpha: 0, y: R ? 0 : 6 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 4.7);
      if (!R) {
        // Parasites de transmission puis panoramique filé vers la salle.
        tl.fromTo(".cine__glitch", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05, repeat: 5, yoyo: true, ease: "steps(1)" }, 5.4);
        tl.to(".shot--intercept", { xPercent: -14, filter: "blur(10px)", duration: 0.45, ease: "power2.in" }, 5.6);
        tl.fromTo(
          ".shot--threat",
          { xPercent: 14, filter: "blur(10px)" },
          { xPercent: 0, filter: "blur(0px)", duration: 0.7, ease: "power3.out", clearProps: "filter" },
          5.9,
        );
      }
      shotOut(".shot--intercept", 5.8, 0.35);

      /* ---------------- Plan 2 — La menace (6–13 s) ---------------- */
      shotIn(".shot--threat", 6.0, 0.6);
      cam(".s2-cam", { scale: 1.12, xPercent: -1, duration: 7, ease: "none" }, 6.0);
      tl.fromTo(".s2-screen", { autoAlpha: 0, y: R ? 0 : 14 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 6.4);
      type(".s2-cipher", 6.8, 0.012);
      tl.fromTo(".s2-bar-fill", { scaleX: 0 }, { scaleX: 0.87, duration: 2.6, ease: "power1.inOut" }, 7.6);
      S.texts.attempts.forEach((_, i) => {
        tl.fromTo(`.s2-attempt-${i}`, { autoAlpha: 0, x: R ? 0 : -8 }, { autoAlpha: 1, x: 0, duration: 0.3 }, 8.0 + i * 0.8);
        tl.fromTo(`.s2-attempt-${i} .s2-fail`, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 8.45 + i * 0.8);
      });
      tl.to(".s2-bar-fill", { backgroundColor: "#e0645a", duration: 0.2 }, 10.1);
      tl.fromTo(".s2-alert", { autoAlpha: 0, scale: R ? 1 : 1.08 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: "power4.out" }, 10.2);
      if (!R) {
        tl.to(".s2-alert", { opacity: 0.55, duration: 0.45, repeat: 4, yoyo: true, ease: "sine.inOut" }, 10.6);
        tl.to(".s2-cam", { x: 6, duration: 0.06, repeat: 7, yoyo: true, ease: "sine.inOut" }, 10.2);
      }
      tl.to(".s2-vignette", { opacity: 1, duration: 2.2, ease: "power1.in" }, 10.3);
      tl.to(".s2-room", { filter: "brightness(0.55) saturate(0.7)", duration: 2.2 }, 10.4);
      shotOut(".shot--threat", 12.6, 0.6);

      /* ---------------- Plan 3 — Le recrutement (13–22 s) ---------------- */
      shotIn(".shot--recruit", 13.0, 1.0);
      tl.fromTo(".s3-subject", { opacity: 0, filter: "brightness(0.25)" }, { opacity: 1, filter: "brightness(1)", duration: 2.2, ease: "power1.out" }, 13.1);
      if (!R) {
        // Lampe de bureau qui vacille légèrement : le plan reste vivant.
        tl.fromTo(".s3-light", { opacity: 0 }, { opacity: 1, duration: 1.6 }, 13.6);
        tl.to(".s3-light", { opacity: 0.55, duration: 0.9, repeat: 6, yoyo: true, ease: "sine.inOut" }, 15.2);
      }
      cam(".s3-cam", { scale: 1.08, xPercent: R ? 0 : -2, duration: 9, ease: "none" }, 13.0);
      if (!R) tl.to(".s3-bokeh span", { x: "random(-30, 30)", y: "random(-12, 12)", duration: 9, ease: "none" }, 13.0);
      tl.fromTo(".s3-lower", { autoAlpha: 0, x: R ? 0 : -16 }, { autoAlpha: 1, x: 0, duration: 0.6 }, 13.8);
      S.dialogue.forEach((line, i) => {
        const sel = `.s3-line-${i}`;
        tl.fromTo(sel, { autoAlpha: 0, y: R ? 0 : 8 }, { autoAlpha: 1, y: 0, duration: 0.35 }, line.at);
        tl.to(sel, { autoAlpha: 0, duration: 0.3 }, line.at + line.duration - 0.3);
        if (line.voice) {
          tl.call(
            () => {
              if (!soundRef.current) return;
              const a = new Audio(line.voice);
              voices.current.push(a);
              void a.play().catch(() => undefined);
            },
            undefined,
            line.at,
          );
        }
      });
      tl.to(".s3-lower", { autoAlpha: 0, duration: 0.4 }, 21.2);
      if (!R) tl.to(".s3-cam", { scale: 1.6, duration: 0.8, ease: "power3.in" }, 21.4);
      shotOut(".shot--recruit", 21.5, 0.7);

      /* ---------------- Plan 4 — La mission (22–30 s) ---------------- */
      shotIn(".shot--mission", 21.8, 0.8);
      if (!R) {
        tl.fromTo(".s4-bg", { scale: 1.25, opacity: 0 }, { scale: 1.05, opacity: 1, duration: 8, ease: "power1.out" }, 21.8);
        tl.fromTo(".s4-grid", { scale: 1.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.4, ease: "power3.out" }, 21.8);
        tl.fromTo(".s4-scan", { yPercent: -100 }, { yPercent: 100, duration: 2.4, ease: "none" }, 22.0);
      } else tl.to(".s4-grid, .s4-bg", { opacity: 1, duration: 0.6 }, 21.8);
      tl.fromTo(
        ".s4-mark",
        { clipPath: R ? "inset(0 0 0 0)" : "inset(0 100% 0 0)", autoAlpha: R ? 0 : 1 },
        { clipPath: "inset(0 0% 0 0)", autoAlpha: 1, duration: R ? 0.6 : 0.9, ease: "power4.inOut" },
        22.6,
      );
      tl.set(".s4-mark", { clearProps: "clipPath" }, 23.55);
      tl.fromTo(
        ".s4-campaign .ch",
        { opacity: 0, y: R ? 0 : 10 },
        { opacity: 1, y: 0, duration: 0.4, stagger: R ? 0 : 0.05 },
        23.6,
      );
      tl.set(".s4-campaign", { autoAlpha: 1 }, 23.6);
      tl.fromTo(".s4-rule", { autoAlpha: 1, scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power3.inOut" }, 24.6);
      tl.fromTo(".s4-label", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 25.2);
      type(".s4-message", 25.6, 0.022);
      tl.fromTo(".s4-handover", { autoAlpha: 0, y: R ? 0 : 6 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 27.6);
      tl.fromTo(".s4-cursor", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, repeat: 3, yoyo: true, ease: "steps(1)" }, 27.9);
      tl.to(".cine__fade", { opacity: 1, duration: 1.0, ease: "power1.in" }, 29.0);

      /* ---------------- Sons ---------------- */
      S.sfx.forEach((c) => tl.call(() => sfx.play(c.name), undefined, c.at));
      // ticks de saisie
      if (!R) [6.9, 7.2, 7.5, 25.7, 26.1, 26.5, 26.9].forEach((t) => tl.call(() => sfx.play("type"), undefined, t));
    }, root);

    return () => {
      ctx.revert();
      sfx.stopAll();
      voices.current.forEach((a) => a.pause());
    };
  }, [reduced, finish]);

  return (
    <div className="cine" ref={root} role="region" aria-label="Introduction : Opération César">
      {/* Plan 1 */}
      <section className="shot shot--intercept">
        <div className="s1-cam cine__cam">
          {S.backdrops.city ? (
            <Backdrop asset={S.backdrops.city} className="s1-city">
              <SignalOverlay />
            </Backdrop>
          ) : (
            <City className="s1-city cine__backdrop" signal />
          )}
        </div>
        <div className="cine__shade" />
        <div className="s1-hud js-hide">
          <span className="label label--cyan">{S.texts.station}</span>
          <span className="s1-freq mono">88.000 MHz</span>
        </div>
        {!S.backdrops.city && <div className="s1-reticle js-hide" aria-hidden="true" />}
        <svg className="s1-scope js-hide" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true">
          <path
            className="s1-wave"
            d="M0 40 Q 10 10 20 40 T 40 40 T 60 40 Q 70 70 80 40 T 100 40 Q 110 15 120 40 T 140 40 T 160 40 Q 170 64 180 40 Q 190 8 200 40 T 220 40 T 240 40 Q 250 72 260 40 T 280 40 Q 290 20 300 40 T 320 40 T 340 40 Q 350 60 360 40 T 380 40 T 400 40"
            strokeDasharray="6 4"
          />
        </svg>
        <div className="s1-text">
          <Typed text={S.texts.detected} className="s1-title js-hide" />
          <span className="s1-rule js-hide" />
          <span className="s1-origin mono js-hide">{S.texts.origin}</span>
        </div>
      </section>

      {/* Plan 2 */}
      <section className="shot shot--threat">
        <div className="s2-cam cine__cam">
          <div className="s2-room">
            {S.backdrops.room ? <Backdrop asset={S.backdrops.room} /> : <RoomBackdrop />}
          </div>
        </div>
        <div className="s2-screen js-hide">
          <div className="s2-screen-head">
            <span className="label label--cyan">{S.texts.analysis}</span>
            <span className="mono s2-id">TX-0417</span>
          </div>
          <Typed text={analysisMessage ?? message} className="s2-cipher mono js-hide" />
          <div className="s2-bar">
            <span className="s2-bar-fill" />
          </div>
          <ul className="s2-attempts">
            {S.texts.attempts.map((a, i) => (
              <li key={a} className={`s2-attempt-${i} js-hide`}>
                <span>{a}</span>
                <span className="s2-fail js-hide">ÉCHEC</span>
              </li>
            ))}
          </ul>
          <div className="s2-alert js-hide" role="presentation">
            <span className="s2-alert-icon">!</span>
            {S.texts.failure}
          </div>
        </div>
        <div className="s2-vignette" />
      </section>

      {/* Plan 3 */}
      <section className="shot shot--recruit">
        <div className="s3-cam cine__cam">
          <div className="s3-bokeh" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} style={{ left: `${(i * 37) % 100}%`, top: `${15 + ((i * 23) % 60)}%`, ["--d" as string]: `${40 + ((i * 17) % 60)}px` }} data-warm={i % 3 === 0} />
            ))}
          </div>
          {S.backdrops.briefing ? (
            <Backdrop asset={S.backdrops.briefing} className="s3-subject" />
          ) : (
            <div className="s3-portrait s3-subject">
              <Portrait character={supervisor} className="s3-portrait-img" />
            </div>
          )}
          <div className="s3-light" aria-hidden="true" />
        </div>
        <div className="cine__shade cine__shade--bottom" />
        <div className="s3-lower js-hide">
          <span className="s3-name">{supervisor.name}</span>
          <span className="s3-role">{supervisor.role}</span>
        </div>
        <div className="s3-subs" aria-live="polite">
          {S.dialogue.map((l, i) => (
            <p key={i} className={`s3-line s3-line-${i} js-hide`}>
              {l.text}
            </p>
          ))}
        </div>
      </section>

      {/* Plan 4 */}
      <section className="shot shot--mission">
        {S.backdrops.terminal && <Backdrop asset={S.backdrops.terminal} className="s4-bg" />}
        <div className="s4-grid" aria-hidden="true" />
        <div className="s4-scan" aria-hidden="true" />
        <div className="s4-content">
          <div className="s4-mark js-hide" aria-label="JC">
            JC
          </div>
          <Typed text={S.texts.campaign} className="s4-campaign js-hide" />
          <span className="s4-rule js-hide" />
          <span className="s4-label label label--amber js-hide">{S.texts.missionLabel}</span>
          <Typed text={message} className="s4-message mono js-hide" />
          <p className="s4-handover js-hide">
            {S.texts.handover}
            <span className="s4-cursor js-hide">▌</span>
          </p>
        </div>
      </section>

      <div className="cine__glitch js-hide" aria-hidden="true" />
      <div className="cine__fade" aria-hidden="true" />

      <div className="cine__controls">
        <button type="button" className="cine__btn" onClick={onToggleSound} aria-pressed={sound} aria-label={sound ? "Couper le son" : "Activer le son"}>
          <Icon name={sound ? "sound" : "mute"} size={18} />
        </button>
        <button type="button" className="cine__btn cine__skip" onClick={() => finish("skip")}>
          Ignorer
          <Icon name="skip" size={16} />
        </button>
      </div>
      <div className="cine__progress" aria-hidden="true">
        <span ref={progressRef} />
      </div>
    </div>
  );
}

/** Ondes radio et balise posées sur la tour du décor « city ». */
function SignalOverlay() {
  const c = S.backdrops.city!.crop!;
  const cx = (S.signalOrigin.x / 100) * c.w;
  const cy = (S.signalOrigin.y / 100) * c.h;
  return (
    <svg className="s1-signal" viewBox={`0 0 ${c.w} ${c.h}`} preserveAspectRatio="none">
      <defs>
        <radialGradient id="sig-beacon">
          <stop offset="0" stopColor="#ff8a7f" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff8a7f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g fill="none" stroke="#54c4c2" strokeWidth="1.2">
        {[0, 1, 2].map((i) => (
          <circle key={i} className="city-wave" cx={cx} cy={cy} r="6" opacity="0" />
        ))}
      </g>
      <g className="s1-lock" fill="none" stroke="#54c4c2" strokeWidth="1" opacity="0">
        <circle cx={cx} cy={cy} r="16" vectorEffect="non-scaling-stroke" />
        <path
          d={`M${cx} ${cy - 24}v6M${cx} ${cy + 18}v6M${cx - 24} ${cy}h6M${cx + 18} ${cy}h6`}
          vectorEffect="non-scaling-stroke"
        />
      </g>
      <circle className="city-beacon-glow" cx={cx} cy={cy - 2} r="9" fill="url(#sig-beacon)" />
      <circle className="city-beacon" cx={cx} cy={cy - 2} r="1.6" fill="#ffb3aa" />
    </svg>
  );
}

/** Salle de renseignement provisoire : mur d'écrans et postes en silhouette. */
function RoomBackdrop() {
  return (
    <svg className="cine__backdrop" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="rm-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060b14" />
          <stop offset="1" stopColor="#0f1a2a" />
        </linearGradient>
        <radialGradient id="rm-glow" cx="0.5" cy="0.42" r="0.5">
          <stop offset="0" stopColor="#54c4c2" stopOpacity="0.22" />
          <stop offset="1" stopColor="#54c4c2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="700" fill="url(#rm-wall)" />
      <rect width="1200" height="700" fill="url(#rm-glow)" />
      {Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 7 }, (_, c) => {
          const x = 90 + c * 150;
          const y = 70 + r * 92;
          const lit = (r * 7 + c) % 3 !== 0;
          return (
            <g key={`${r}-${c}`} opacity={0.35 + ((r + c) % 3) * 0.12}>
              <rect x={x} y={y} width="130" height="76" fill="#0b1522" stroke="#1d3047" />
              {lit &&
                [0, 1, 2, 3].map((l) => (
                  <rect key={l} x={x + 10} y={y + 12 + l * 14} width={40 + ((c * 13 + l * 29) % 70)} height="3" fill={l === 0 && c % 4 === 1 ? "#edae62" : "#54c4c2"} opacity="0.5" />
                ))}
            </g>
          );
        }),
      )}
      {/* postes au premier plan */}
      <path d="M0 560 L1200 520 L1200 700 L0 700 Z" fill="#05090f" />
      <rect x="120" y="500" width="220" height="70" fill="#070d17" />
      <rect x="860" y="480" width="240" height="80" fill="#070d17" />
      <rect x="140" y="508" width="180" height="4" fill="#54c4c2" opacity="0.4" />
      <rect x="880" y="488" width="200" height="4" fill="#edae62" opacity="0.35" />
    </svg>
  );
}
