import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { synchronize, type Mix } from "@jc/audio-engine";
import { timeline, interpolate, type Film, type Identity } from "./timeline";
export * from "./timeline";
export type { Mix } from "@jc/audio-engine";

function Media({
  video = false,
  src,
  time,
  playing,
  volume,
  position,
}: {
  video?: boolean;
  src: string;
  time: number;
  playing: boolean;
  volume: number;
  position?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current!;
    return () => {
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, []);
  useEffect(() => {
    const el = ref.current!;
    if (!el.getAttribute("src")) el.src = src;
    synchronize(el, time, playing, volume);
  }, [src, time, playing, volume]);
  return video ? (
    <video
      ref={ref}
      muted
      playsInline
      style={{ objectPosition: position }}
      src={src}
    />
  ) : (
    <audio ref={ref} preload="auto" src={src} />
  );
}
type Props = {
  film: Film;
  vars: Identity;
  mix: Mix;
  reduced: boolean;
  onFinish: () => void;
  studio?: boolean;
  language?: "fr" | "en";
  children?: ReactNode;
};
export function Player({
  film,
  vars,
  mix,
  reduced,
  onFinish,
  studio,
  language = "fr",
  children,
}: Props) {
  const clock = useMemo(() => timeline(film.scenes), [film]);
  const [time, seek] = useState(0);
  const [playing, play] = useState(!studio);
  const [silent, mute] = useState(false);
  const scene = clock.at(time);
  const local = time - scene.start;
  const fraction = local / scene.seconds;
  const done = time >= clock.duration;
  const previous = useRef(0);
  useEffect(() => {
    const last = previous.current;
    previous.current = time;
    if (playing && !silent && mix.effects > 0 && time - last < 0.3)
      film.cues?.forEach((c) => {
        if (c.at > last && c.at <= time) c.play();
      });
  }, [film, time, playing, silent, mix.effects]);
  useEffect(() => () => film.stop?.(), [film, playing, silent]);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  useEffect(() => {
    const hide = () => {
      if (document.hidden) play(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish.current();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    if (done) {
      play(false);
      if (!studio) finish.current();
      return;
    }
    let last = performance.now();
    const handle = setInterval(
      () => {
        const now = performance.now(),
          delta = (now - last) / 1000;
        last = now;
        seek((t) => Math.min(clock.duration, t + delta));
      },
      reduced ? 100 : 33,
    );
    return () => clearInterval(handle);
  }, [playing, done, clock, studio, reduced]);
  useEffect(() => {
    const next = clock.cuts.find((c) => c.start === scene.end);
    const images = next?.layers.flatMap((l) => {
      if (l.kind !== "image") return [];
      const img = new Image();
      img.src = l.src;
      return [img];
    });
    return () => images?.forEach((i) => i.removeAttribute("src"));
  }, [scene, clock]);
  const edge = Math.min(1, local * 3, (scene.end - time) * 3);
  const restart = (at = 0) => {
    seek(at);
    play(true);
  };
  return (
    <section className="jc-film" aria-label={film.title}>
      <div
        className="jc-stage"
        key={scene.start}
        style={{
          opacity: scene.transition === "fade" ? edge : 1,
          clipPath:
            !reduced && scene.transition === "iris"
              ? "circle(" + edge * 76 + "% at center)"
              : undefined,
        }}
      >
        {scene.layers.map((l, i) => {
          if (l.kind === "art") {
            const Art = l.render;
            return (
              <Art key={i} fraction={fraction} reduced={reduced} vars={vars} />
            );
          }
          return l.kind === "video" ? (
            <Media
              key={i}
              src={l.src}
              time={local}
              playing={playing}
              volume={0}
              video
              position={l.position}
            />
          ) : (
            <img
              key={i}
              alt={l.alt ?? ""}
              src={l.src}
              onError={(e) => {
                if (l.fallback && !e.currentTarget.src.endsWith(l.fallback))
                  e.currentTarget.src = l.fallback;
              }}
              style={{
                objectPosition: l.position,
                transform:
                  "scale(" +
                  (1 + (reduced ? 0 : (l.zoom ?? 0) * fraction)) +
                  ")",
              }}
            />
          );
        })}
      </div>
      {film.tracks.map(
        (track, i) =>
          mix[track.bus] > 0 &&
          time >= track.at &&
          time < track.end && (
            <Media
              key={track.src + i}
              src={track.src}
              time={time - track.at}
              playing={playing && !silent && mix[track.bus] > 0}
              volume={silent ? 0 : mix[track.bus]}
            />
          ),
      )}
      {scene.caption && (
        <div className="jc-caption">
          <b>{scene.speaker}</b>
          {interpolate(scene.caption, vars)}
        </div>
      )}
      <div className="jc-controls">
        <button onClick={() => (done ? restart() : play(!playing))}>
          {done
            ? language === "en"
              ? "Replay"
              : "Rejouer"
            : playing
              ? "Pause"
              : language === "en"
                ? "Play"
                : "Lire"}
        </button>
        <button onClick={() => mute(!silent)} aria-pressed={silent}>
          {silent
            ? language === "en"
              ? "Unmute"
              : "Activer le son"
            : language === "en"
              ? "Mute"
              : "Muet"}
        </button>
        <button onClick={() => restart()}>
          {language === "en" ? "Replay" : "Revoir"}
        </button>
        <button onClick={onFinish}>
          {language === "en" ? "Skip" : "Ignorer"}
        </button>
      </div>
      <progress value={time} max={clock.duration} aria-label="Avancement" />
      {studio && (
        <div className="jc-scrub">
          <select
            aria-label="Plan"
            value={scene.start}
            onChange={(e) => {
              play(false);
              seek(+e.target.value);
            }}
          >
            {clock.cuts.map((c) => (
              <option key={c.start} value={c.start}>
                {c.name}
              </option>
            ))}
          </select>
          <button onClick={() => restart(scene.start)}>Rejouer le plan</button>
          <input
            aria-label="Temps"
            type="range"
            min={0}
            max={clock.duration}
            step={0.01}
            value={time}
            onChange={(e) => {
              play(false);
              seek(+e.target.value);
            }}
          />
          {time.toFixed(1)} s
        </div>
      )}
      {children}
    </section>
  );
}
