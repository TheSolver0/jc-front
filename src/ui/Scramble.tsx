import { useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * Révèle un texte lettre par lettre en partant d'un texte source (le
 * message chiffré) : chaque caractère « défile » avant de se figer.
 * Purement décoratif : utilisé après validation d'une réponse.
 */
export function Scramble({
  from,
  to,
  duration = 1600,
  reduced,
  onDone,
  className,
}: {
  from: string;
  to: string;
  duration?: number;
  reduced?: boolean;
  onDone?: () => void;
  className?: string;
}) {
  const [text, setText] = useState(reduced ? to : from);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (reduced) {
      setText(to);
      done.current?.();
      return;
    }
    const n = to.length;
    // Chaque position se fige à un instant échelonné de gauche à droite.
    const lockAt = Array.from({ length: n }, (_, i) => (i / Math.max(1, n)) * duration * 0.75 + Math.random() * duration * 0.25);
    const start = performance.now();
    let raf = 0;
    let lastFrame = 0;
    const step = (now: number) => {
      const t = now - start;
      if (now - lastFrame > 45) {
        lastFrame = now;
        let out = "";
        for (let i = 0; i < n; i++) {
          const target = to[i];
          if (t >= lockAt[i] || !/[A-Z]/.test(target)) out += target;
          else out += t < lockAt[i] * 0.35 ? from[i] ?? target : GLYPHS[(Math.random() * 26) | 0];
        }
        setText(out);
      }
      if (t < duration) raf = requestAnimationFrame(step);
      else {
        setText(to);
        done.current?.();
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [from, to, duration, reduced]);

  return (
    <span className={className} aria-label={to}>
      <span aria-hidden="true">{text}</span>
    </span>
  );
}
