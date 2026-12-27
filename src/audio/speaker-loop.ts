/** Melody and bass as MIDI notes, one entry per sixteenth. The loop is 64 sixteenths long. */
const MELODY: readonly (readonly number[])[] = [
  [69, 76],
  [72],
  [76],
  [79],
  [77, 69],
  [76],
  [72],
  [],
  [67, 74],
  [71],
  [74],
  [79],
  [76, 67],
  [74],
  [71],
  [],
];
const BASS = [45, 41, 43, 40];
const SIXTEENTH = 0.2625;
/** Length of the loop in seconds. */
export const LOOP_SECONDS = 64 * SIXTEENTH;

/** A short tune of its own for the speaker on the table. It is made in the browser; there is no sound file. */
export class SpeakerLoop {
  private context: AudioContext | undefined;
  private volume: GainNode | undefined;
  private analyser: AnalyserNode | undefined;
  private readonly bins = new Uint8Array(32);
  private next = 0;
  private step = 0;

  start() {
    try {
      this.context ??= this.build();
      if (!this.context || !this.volume) return;
      void this.context.resume();
      this.volume.gain.cancelScheduledValues(0);
      this.volume.gain.setTargetAtTime(0.5, this.context.currentTime, 0.04);
      this.next = this.context.currentTime + 0.08;
    } catch {
      this.context = undefined; // the picture plays on without sound
    }
  }

  stop() {
    if (this.context) this.volume?.gain.setTargetAtTime(0, this.context.currentTime, 0.06);
  }

  dispose() {
    void this.context?.close();
    this.context = undefined;
  }

  private build() {
    if (!("AudioContext" in window)) return undefined;
    const context = new AudioContext();
    const volume = context.createGain();
    const filter = context.createBiquadFilter();
    const echo = context.createDelay(1);
    const feedback = context.createGain();
    const analyser = context.createAnalyser();
    analyser.fftSize = 64;
    filter.type = "lowpass";
    filter.frequency.value = 3200;
    echo.delayTime.value = 0.3;
    feedback.gain.value = 0.26;
    volume.connect(filter);
    filter.connect(analyser);
    filter.connect(echo);
    echo.connect(feedback);
    feedback.connect(echo);
    echo.connect(analyser);
    analyser.connect(context.destination);
    this.volume = volume;
    this.analyser = analyser;
    return context;
  }

  private note(midi: number, at: number, length: number, volume: number, type: OscillatorType) {
    if (!this.context || !this.volume) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    oscillator.connect(gain);
    gain.connect(this.volume);
    oscillator.start(at);
    oscillator.stop(at + length + 0.05);
  }

  /** Plans the notes of the next quarter second. */
  schedule() {
    if (!this.context) return;
    while (this.next < this.context.currentTime + 0.25) {
      const step = this.step++ % 64;
      const bar = step >> 4;
      const sixteenth = step % 16;
      const shift = sixteenth > 7 ? (bar === 1 ? -4 : bar === 3 ? -5 : 0) : 0;
      for (const midi of MELODY[sixteenth] ?? []) this.note(midi + shift, this.next, 0.7, 0.26, "triangle");
      if (sixteenth % 4 === 0) {
        this.note((BASS[bar] ?? 45) + (sixteenth === 8 ? 7 : 0), this.next, 0.85, 0.42, "sine");
      }
      if (sixteenth % 2) this.note(96, this.next, 0.05, 0.03, "square");
      this.next += SIXTEENTH;
    }
  }

  /** How loud each band is now (0-1), or undefined without sound. */
  bands(): Uint8Array | undefined {
    this.analyser?.getByteFrequencyData(this.bins);
    return this.analyser && this.bins;
  }
}
