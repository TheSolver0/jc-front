import { useText } from "../../app/i18n";
import { currentLogin } from "../account/cloud";
import { track } from "../account/analytics";
import { gsap } from "gsap";
import { useLayoutEffect, useRef } from "react";
import { sfx } from "../../audio/sfx";
import { useGame } from "../../app/GameProvider";
import { href, navigate, type Route } from "../../app/router";
import { useCampaign } from "../../app/useCampaign";
import { DEFAULT_CAMPAIGN_ID, getCampaign } from "../../game/content";
import { CampaignPicker } from "../headquarters/CampaignPicker";
import { City } from "../../ui/art/City";
import { Button, SoundToggle } from "../../ui/components";
import { Icon, type IconName } from "../../ui/Icon";
import "./home.css";

export function HomeScreen() {
  const t = useText();
  const { settings, updateSettings, progress, reducedMotion } = useGame();
  const campaignId = settings.campaignId;
  const camp = useCampaign(campaignId);
  const fallback = getCampaign(campaignId);
  const root = useRef<HTMLDivElement>(null);
  const started =
    camp.completedCount > 0 || !!progress.campaigns[campaignId]?.lastMissionId;

  useLayoutEffect(() => {
    if (reducedMotion || !root.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".home__city", {
        opacity: 0,
        scale: 1.08,
        duration: 2.4,
        ease: "power2.out",
      })
        .from(
          ".home__mark",
          {
            clipPath: "inset(0 100% 0 0)",
            duration: 1.1,
            ease: "power4.inOut",
          },
          0.3,
        )
        .from(
          ".home__eyebrow, .home__title, .home__synopsis",
          { y: 18, opacity: 0, duration: 0.8, stagger: 0.1 },
          0.7,
        )
        .from(".home__primary", { y: 14, opacity: 0, duration: 0.7 }, 1.0)
        .from(
          ".home__menu li",
          { x: -12, opacity: 0, duration: 0.5, stagger: 0.06 },
          1.1,
        )
        .from(".home__status", { opacity: 0, duration: 0.8 }, 1.3);
      gsap.to(".home__city", {
        xPercent: -2.5,
        duration: 40,
        ease: "none",
        repeat: -1,
        yoyo: true,
      });
      gsap.to(".city-beacon, .city-beacon-glow", {
        opacity: 0.15,
        duration: 0.9,
        repeat: -1,
        yoyo: true,
        ease: "steps(1)",
      });
    }, root);
    return () => ctx.revert();
  }, [reducedMotion]);

  const start = () => {
    sfx.unlock();
    track("solo_start");
    if (campaignId === DEFAULT_CAMPAIGN_ID && !started && !settings.introSeen) {
      navigate({ name: "intro", then: "mission" });
      return;
    }
    const target = camp.next ?? camp.resume;
    if (camp.finished) return navigate({ name: "hq" });
    if (!started && !settings.tutorialDone && !settings.tutorialDeclined)
      return navigate({ name: "tutorial", offer: true, returnTo: target?.id });
    navigate(target ? { name: "mission", id: target.id } : { name: "hq" });
  };

  const primaryLabel = camp.finished
    ? t("Revoir les missions")
    : started
      ? t("Continuer")
      : t("Commencer");
  const nextLabel = camp.finished
    ? t("Opération terminée")
    : camp.next
      ? `Mission ${String(camp.next.number).padStart(2, "0")} · ${camp.next.title}`
      : "";

  const menu: { label: string; icon: IconName; route: Route }[] = [
    { label: t("Quartier général"), icon: "dossier", route: { name: "hq" } },
    {
      label: t("Entraînement libre"),
      icon: "target",
      route: { name: "training" },
    },
    {
      label: t("Revoir l'introduction"),
      icon: "replay",
      route: { name: "intro", then: "home" },
    },
    { label: t("Paramètres"), icon: "settings", route: { name: "settings" } },
  ];
  menu.splice(1, 0, {
    label: t("Palmarès"),
    icon: "check",
    route: { name: "records" },
  });
  if (import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API)
    menu.splice(
      1,
      0,
      {
        label: t("Salons privés"),
        icon: "lock",
        route: { name: "rooms" },
      },
      {
        label: t("Contacts et notifications"),
        icon: "notes",
        route: { name: "social" },
      },
    );

  return (
    <div className="home screen" ref={root}>
      <div className="home__bg" aria-hidden="true">
        <City className="home__city" />
        <div className="home__shade" />
        <div className="home__grid" />
      </div>

      <header className="home__top">
        <span className="stamp">{t("Confidentiel · Division Chiffre")}</span>
        <SoundToggle
          on={settings.sound}
          onToggle={() => updateSettings({ sound: !settings.sound })}
        />
      </header>

      <main className="home__main">
        <div className="home__mark" aria-hidden="true">
          JC
        </div>
        <div className="home__eyebrow">
          <CampaignPicker />
        </div>
        <h1 className="home__title">
          {camp.campaign?.title ?? fallback.title}
        </h1>
        <p className="home__synopsis">
          {camp.campaign?.synopsis ?? fallback.synopsis}
        </p>

        {(import.meta.env.DEV || import.meta.env.VITE_ACCOUNT_API) && (
          <div className="home__account">
            {currentLogin() ? (
              <Button
                onClick={() => navigate({ name: "account", mode: "login" })}
              >
                {t("Mon compte")}
              </Button>
            ) : (
              <>
                <Button
                  variant="primary"
                  onClick={() =>
                    navigate({ name: "account", mode: "register" })
                  }
                >
                  {t("Créer un compte")}
                </Button>
                <Button
                  onClick={() => navigate({ name: "account", mode: "login" })}
                >
                  {t("Se connecter")}
                </Button>
              </>
            )}
          </div>
        )}
        <div className="home__primary">
          <Button
            variant="primary"
            size="lg"
            arrow
            onClick={start}
            silent
            disabled={!camp.campaign}
          >
            {primaryLabel}
          </Button>
          {nextLabel && started && (
            <span className="home__next mono">{nextLabel}</span>
          )}
        </div>

        <nav aria-label={t("Menu principal")}>
          <ol className="home__menu">
            {menu.map((m, i) => (
              <li key={m.label}>
                <a
                  href={href(m.route)}
                  onClick={(e) => {
                    e.preventDefault();
                    sfx.unlock();
                    sfx.play("tick");
                    navigate(m.route);
                  }}
                  className="home__item"
                >
                  <span className="home__item-num mono">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <Icon name={m.icon} size={18} />
                  <span className="home__item-label">{m.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </main>

      <footer className="home__status mono">
        <span>
          {t("AGENT ")}
          <strong>{progress.agent.codename}</strong>
        </span>
        <span>
          {camp.completedCount}/{camp.total || "—"}
          {t(" TRANSMISSIONS")}
        </span>
        <span className="home__local">
          {t("Progression enregistrée sur cet appareil")}
        </span>
      </footer>
    </div>
  );
}
