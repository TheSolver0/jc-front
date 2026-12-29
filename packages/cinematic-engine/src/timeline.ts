import type { Track } from "@jc/audio-engine";
import type { ComponentType } from "react";
export type Identity = {
  agent: {
    codename: string;
    rank: string;
    avatar: string;
    serialNumber: string;
  };
  mission: { title: string; transmission?: string };
  campaign: { title: string };
};
export function interpolate(line: string, vars: Identity) {
  return line.replace(/{{([\w]+)\.([\w]+)}}/g, (_, group, key) => {
    const obj = vars[group as keyof Identity];
    return obj && Object.prototype.hasOwnProperty.call(obj, key)
      ? String(obj[key as keyof typeof obj])
      : "";
  });
}
export type Frame = { fraction: number; reduced: boolean; vars: Identity };
export type Layer =
  | {
      kind: "image" | "video";
      src: string;
      fallback?: string;
      alt?: string;
      position?: string;
      zoom?: number;
    }
  | { kind: "art"; render: ComponentType<Frame> };
export type Scene = {
  name: string;
  seconds: number;
  layers: Layer[];
  caption?: string;
  speaker?: string;
  transition?: "cut" | "fade" | "iris";
};
export type Film = {
  title: string;
  scenes: Scene[];
  tracks: Track[];
  cues?: { at: number; play: () => void }[];
  stop?: () => void;
};
export function timeline(scenes: Scene[]) {
  let duration = 0;
  const cuts = scenes.map((scene) => {
    if (!Number.isFinite(scene.seconds) || scene.seconds <= 0)
      throw Error("Durée invalide");
    const start = duration;
    duration += scene.seconds;
    return { ...scene, start, end: duration };
  });
  if (!cuts.length) throw Error("Séquence vide");
  return {
    cuts,
    duration,
    at: (t: number) => cuts.find((c) => t < c.end) ?? cuts[cuts.length - 1],
  };
}
