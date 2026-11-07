/**
 * Effets sonores synthétisés via Web Audio : aucun fichier à charger,
 * fonctionne hors ligne. Chaque effet peut être remplacé par un fichier
 * audio en renseignant SOUND_FILES (voir README).
 */

export type SfxName =
  | "beep"
  | "static"
  | "lock"
  | "alert"
  | "whoosh"
  | "tick"
  | "type"
  | "error"
  | "success"
  | "open"
  | "drone"
  | "reveal";

/** Fichiers audio optionnels qui remplacent la synthèse (ex. "/audio/alert.mp3"). */
export const SOUND_FILES: Partial<Record<SfxName, string>> = {};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = true;
  private volume = 0.7;
  private live = new Set<AudioScheduledSourceNode>();
  private buffers = new Map<string, AudioBuffer>();
  private noise: AudioBuffer | null = null;

  configure(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = volume;
    if (this.master) this.master.gain.value = enabled ? volume * 0.6 : 0;
    if (!enabled) this.stopAll();
  }

  /** À appeler depuis un geste utilisateur (exigence des navigateurs mobiles). */
  unlock() {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (ctx && ctx.state === "suspended") void ctx.resume();
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor =
      typeof window !== "undefined"
        ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? this.volume * 0.6 : 0;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noise) return this.noise;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    return buf;
  }

  private track(node: AudioScheduledSourceNode) {
    this.live.add(node);
    node.onended = () => this.live.delete(node);
  }

  stopAll() {
    for (const n of this.live) {
      try {
        n.stop();
      } catch {
        /* déjà arrêté */
      }
    }
    this.live.clear();
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, at = 0, slideTo?: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.05);
    this.track(o);
  }

  private noiseBurst(dur: number, gain: number, filter: BiquadFilterType, f0: number, f1?: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx);
    const bq = ctx.createBiquadFilter();
    bq.type = filter;
    bq.frequency.setValueAtTime(f0, t);
    if (f1) bq.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.08, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bq).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + dur + 0.05);
    this.track(src);
  }

  private async playFile(url: string) {
    const ctx = this.ctx!;
    let buf = this.buffers.get(url);
    if (!buf) {
      const res = await fetch(url);
      buf = await ctx.decodeAudioData(await res.arrayBuffer());
      this.buffers.set(url, buf);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.master!);
    src.start();
    this.track(src);
  }

  play(name: SfxName) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx || ctx.state !== "running") return;
    const file = SOUND_FILES[name];
    if (file) {
      void this.playFile(file).catch(() => undefined);
      return;
    }
    switch (name) {
      case "beep":
        this.tone(1320, 0.09, "sine", 0.18);
        this.tone(1320, 0.09, "sine", 0.18, 0.16);
        break;
      case "static":
        this.noiseBurst(1.6, 0.08, "bandpass", 1800, 600);
        break;
      case "lock":
        this.tone(660, 0.07, "square", 0.05);
        this.tone(990, 0.12, "square", 0.05, 0.08);
        break;
      case "alert":
        this.tone(220, 0.35, "sawtooth", 0.09);
        this.tone(196, 0.5, "sawtooth", 0.09, 0.4);
        break;
      case "whoosh":
        this.noiseBurst(0.7, 0.12, "lowpass", 300, 4000);
        break;
      case "tick":
        this.tone(2400, 0.025, "square", 0.03);
        break;
      case "type":
        this.noiseBurst(0.03, 0.05, "highpass", 3000);
        break;
      case "error":
        this.tone(160, 0.18, "square", 0.06);
        this.tone(120, 0.24, "square", 0.06, 0.12);
        break;
      case "success":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.9 - i * 0.1, "triangle", 0.08, i * 0.09));
        break;
      case "open":
        this.tone(880, 0.05, "sine", 0.06, 0, 1320);
        break;
      case "reveal":
        this.tone(110, 2.2, "sine", 0.16, 0, 55);
        this.tone(440, 1.6, "triangle", 0.05, 0.1);
        this.tone(659.25, 1.8, "triangle", 0.04, 0.25);
        break;
      case "drone": {
        this.tone(55, 7, "sine", 0.12);
        this.tone(82.4, 7, "sine", 0.05, 0.4);
        break;
      }
    }
  }
}

export const sfx = new SoundEngine();
