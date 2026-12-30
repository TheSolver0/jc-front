import { useText } from "../app/i18n";
import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { sfx } from "../audio/sfx";
import { Icon, type IconName } from "./Icon";

type Variant = "primary" | "secondary" | "ghost" | "amber" | "danger";

export function Button({
  variant = "secondary",
  size,
  block,
  icon,
  arrow,
  children,
  className = "",
  onClick,
  silent,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "lg";
  block?: boolean;
  icon?: IconName;
  arrow?: boolean;
  silent?: boolean;
}) {
  const cls = [
    "btn",
    `btn--${variant}`,
    size === "lg" && "btn--lg",
    block && "btn--block",
    !children && icon && "btn--icon",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type="button"
      className={cls}
      onClick={(e) => {
        sfx.unlock();
        if (!silent) sfx.play("tick");
        onClick?.(e);
      }}
      {...rest}
    >
      {icon && <Icon name={icon} size={18} />}
      {children}
      {arrow && <Icon name="arrow" size={16} className="btn__arrow" />}
    </button>
  );
}

export function Frame({
  label,
  aside,
  accent,
  className = "",
  bodyClassName = "",
  children,
  as: Tag = "section",
}: {
  label?: ReactNode;
  aside?: ReactNode;
  accent?: "cyan" | "amber";
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
  as?: "section" | "div" | "article";
}) {
  return (
    <Tag className={`frame ${accent ? `frame--${accent}` : ""} ${className}`}>
      {(label || aside) && (
        <header className="frame__head">
          {typeof label === "string" ? (
            <span className="label">{label}</span>
          ) : (
            label
          )}
          {aside}
        </header>
      )}
      <div className={`frame__body ${bodyClassName}`}>{children}</div>
    </Tag>
  );
}

export function Meter({
  total,
  done,
  current,
}: {
  total: number;
  done: (i: number) => boolean;
  current?: number;
}) {
  return (
    <div className="meter" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className="meter__seg"
          data-state={done(i) ? "done" : current === i ? "current" : "todo"}
        />
      ))}
    </div>
  );
}

export function TopBar({
  title,
  eyebrow,
  onBack,
  backLabel = "Retour",
  actions,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="topbar">
      {onBack && (
        <Button
          variant="ghost"
          icon="back"
          onClick={onBack}
          aria-label={backLabel}
        />
      )}
      <div className="topbar__title">
        {eyebrow && <span className="label label--cyan">{eyebrow}</span>}
        <h1>{title}</h1>
      </div>
      {actions && <div className="topbar__actions">{actions}</div>}
    </header>
  );
}

/** Feuille modale : en bas sur mobile, panneau latéral sur grand écran. */
export function Sheet({
  title,
  icon,
  onClose,
  children,
}: {
  title: string;
  icon?: IconName;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useText();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <>
      <div className="sheet-scrim" onClick={onClose} />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <div className="sheet__head">
          {icon && <Icon name={icon} />}
          <h2>{title}</h2>
          <Button
            variant="ghost"
            icon="close"
            onClick={onClose}
            aria-label={t("Fermer")}
          />
        </div>
        <div className="sheet__body">{children}</div>
      </div>
    </>
  );
}

export function SoundToggle({
  on,
  onToggle,
}: {
  on: boolean;
  onToggle: () => void;
}) {
  const t = useText();
  return (
    <Button
      variant="ghost"
      icon={on ? "sound" : "mute"}
      onClick={onToggle}
      aria-label={on ? t("Couper le son") : t("Activer le son")}
      aria-pressed={on}
      silent
    />
  );
}
