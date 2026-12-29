export type Bus = "music" | "voice" | "effects";
export type Mix = Record<Bus, number>;
export type Track = { src: string; at: number; end: number; bus: Bus };
export function synchronize(
  el: HTMLMediaElement,
  time: number,
  playing: boolean,
  volume: number,
) {
  el.volume = Math.max(0, Math.min(1, volume));
  if (el.readyState && Math.abs(el.currentTime - time) > 0.15)
    el.currentTime = time;
  if (!playing || time >= el.duration) {
    delete el.dataset.blocked;
    if (!el.paused) el.pause();
    return;
  }
  if (el.paused && !el.error && !el.dataset.blocked)
    void el.play().catch((e: Error) => {
      if (e.name === "NotAllowedError") el.dataset.blocked = "1";
    });
}
