import type { SVGProps } from "react";

export type IconName =
  | "back"
  | "close"
  | "alphabet"
  | "hint"
  | "notes"
  | "sound"
  | "mute"
  | "settings"
  | "lock"
  | "check"
  | "arrow"
  | "replay"
  | "key"
  | "target"
  | "dossier"
  | "skip";

const paths: Record<IconName, JSX.Element> = {
  back: <path d="M15 5l-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  alphabet: (
    <>
      <path d="M3 18l4.5-12L12 18M4.7 14h5.6" />
      <path d="M14 6h5.5a2.5 2.5 0 010 5H14zM14 11h6a3 3 0 010 6h-6z" transform="scale(.9) translate(2.5 1.5)" />
    </>
  ),
  hint: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z" />
    </>
  ),
  notes: (
    <>
      <path d="M5 3h10l4 4v14H5z" />
      <path d="M9 11h6M9 15h6M9 7h3" />
    </>
  ),
  sound: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M17 9l5 6M22 9l-5 6" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </>
  ),
  check: <path d="M4 12.5l5 5L20 6.5" />,
  arrow: <path d="M4 12h15M13 6l6 6-6 6" />,
  replay: (
    <>
      <path d="M4 12a8 8 0 108-8H8" />
      <path d="M10 1L7 4l3 3" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9M16 7l3 3M14 9l2 2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 1v5M12 18v5M1 12h5M18 12h5" />
    </>
  ),
  dossier: (
    <>
      <path d="M3 6h7l2 2h9v12H3z" />
      <path d="M3 10h18" />
    </>
  ),
  skip: (
    <>
      <path d="M5 5l9 7-9 7z" />
      <path d="M18 5v14" />
    </>
  ),
};

export function Icon({ name, size = 20, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}
