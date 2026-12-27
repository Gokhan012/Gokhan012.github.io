import type { SoundName } from "../shell/site";

const QUIET = 0.0001;

/** Short sounds made in the browser; there are no sound files. Silent until the visitor turns them on. */
export class SoundEffects {
  private context: AudioContext | undefined;
  private output: GainNode | undefined;
  private noise: AudioBuffer | undefined;
  private motor: { low: OscillatorNode; high: OscillatorNode; volume: GainNode; speed: number } | undefined;
  private isOn = false;

  get on() {
    return this.isOn;
  }

  /** Browsers allow sound only after a tap or a key press, so call this in an event handler. */
  set on(on: boolean) {
    this.isOn = on;
    if (on) this.resume();
    else if (this.motor && this.context) {
      this.motor.volume.gain.setTargetAtTime(0, this.context.currentTime, 0.05);
      this.motor.speed = 0;
    }
  }

  /** The visitor touched the page: sound that was saved as "on" may start now. */
  resume() {
    if (!this.isOn) return;
    this.context ??= this.start();
    if (this.context && this.context.state !== "running") this.context.resume().catch(() => undefined);
  }

  play(name: SoundName) {
    const { context } = this;
    if (!this.isOn || context?.state !== "running" || document.hidden) return;
    this.sounds[name](context.currentTime + 0.005);
  }

  /** The robot's motors; `speed` from 0 to 1. */
  drive(speed: number) {
    const { context, output } = this;
    if (!this.isOn || !output || context?.state !== "running") return;
    const wanted = document.hidden ? 0 : Math.min(1, speed);
    if (!this.motor) {
      if (wanted < 0.02) return;
      this.motor = this.startMotor(context, output);
    }
    const { motor } = this;
    if (Math.abs(wanted - motor.speed) < 0.01) return;
    motor.speed = wanted;
    const now = context.currentTime;
    motor.volume.gain.setTargetAtTime(wanted < 0.02 ? 0 : 0.05 + 0.07 * wanted, now, 0.07);
    motor.low.frequency.setTargetAtTime(62 + 70 * wanted, now, 0.09);
    motor.high.frequency.setTargetAtTime(125 + 142 * wanted, now, 0.09);
  }

  dispose() {
    this.isOn = false;
    this.context?.close().catch(() => undefined);
    this.context = this.motor = undefined;
  }

  private start(): AudioContext | undefined {
    if (typeof AudioContext === "undefined") return undefined;
    const context = new AudioContext();
    this.output = context.createGain();
    this.output.gain.value = 0.55;
    this.output.connect(context.destination);
    this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = this.noise.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = seed / 1073741823.5 - 1;
    }
    return context;
  }

  private startMotor(context: AudioContext, output: GainNode) {
    const low = context.createOscillator();
    const high = context.createOscillator();
    const filter = context.createBiquadFilter();
    const volume = context.createGain();
    low.type = "sawtooth";
    high.type = "triangle";
    filter.type = "lowpass";
    filter.frequency.value = 520;
    volume.gain.value = 0;
    low.connect(filter);
    high.connect(filter);
    filter.connect(volume);
    volume.connect(output);
    low.start();
    high.start();
    return { low, high, volume, speed: 0 };
  }

  /** A gain that rises at once and dies away within `length` seconds. */
  private envelope(context: AudioContext, output: GainNode, at: number, volume: number, length: number) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(QUIET, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(QUIET, at + length);
    gain.connect(output);
    return gain;
  }

  /** Filtered noise: clicks and friction. */
  private hiss(at: number, pitch: number, sharpness: number, volume: number, length: number, low = false) {
    const { context, output, noise } = this;
    if (!context || !output || !noise) return;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = low ? "lowpass" : "bandpass";
    filter.frequency.value = pitch;
    filter.Q.value = sharpness;
    source.connect(filter);
    filter.connect(this.envelope(context, output, at, volume, length));
    source.start(at, Math.random() * 0.5);
    source.stop(at + length + 0.05);
  }

  /** A tone that slides from one pitch to another: the body of a sound. */
  private tone(at: number, from: number, to: number, volume: number, length: number, bright = false) {
    const { context, output } = this;
    if (!context || !output) return;
    const source = context.createOscillator();
    source.type = bright ? "triangle" : "sine";
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + length);
    source.connect(this.envelope(context, output, at, volume, length));
    source.start(at);
    source.stop(at + length + 0.05);
  }

  private readonly sounds: Record<SoundName, (at: number) => void> = {
    tik: (at) => {
      this.hiss(at, 3200, 2, 0.35, 0.03);
      this.tone(at, 420, 260, 0.12, 0.03);
    },
    tak: (at) => {
      this.hiss(at, 1700, 1.4, 0.6, 0.05);
      this.tone(at, 190, 90, 0.4, 0.09);
      this.hiss(at + 0.045, 3600, 3, 0.3, 0.03);
    },
    cek: (at) => {
      this.hiss(at, 2600, 1, 0.3, 0.12);
      this.hiss(at + 0.07, 1300, 1.5, 0.4, 0.05);
    },
    kapak: (at) => {
      this.tone(at, 120, 58, 0.6, 0.16);
      this.hiss(at, 700, 0.8, 0.4, 0.09);
    },
    ac: (at) => {
      this.hiss(at, 900, 0.8, 0.12, 0.3, true);
      this.hiss(at + 0.02, 2400, 3, 0.2, 0.03);
    },
    kilit: (at) => {
      this.hiss(at, 2100, 2, 0.5, 0.04);
      this.tone(at, 240, 110, 0.4, 0.06);
      this.hiss(at + 0.11, 1500, 2, 0.5, 0.05);
      this.tone(at + 0.11, 170, 80, 0.4, 0.09);
    },
    bip: (at) => {
      this.tone(at, 880, 880, 0.14, 0.09, true);
      this.tone(at + 0.14, 1320, 1320, 0.14, 0.12, true);
    },
    kon: (at) => {
      this.tone(at, 210, 95, 0.5, 0.12);
      this.hiss(at, 1000, 1, 0.3, 0.07);
    },
    lamba: (at) => {
      this.hiss(at, 2800, 2, 0.45, 0.03);
      this.hiss(at + 0.05, 1900, 2, 0.3, 0.03);
    },
  };
}
