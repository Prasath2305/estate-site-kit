/**
 * The sound of the home page, made in the browser so there is nothing to download: wind over open
 * land, birds by day, crickets after dark and a train somewhere on the line. Off until asked for.
 */
export class Ambience {
  private ctx: AudioContext;
  private out: GainNode;
  private wind: GainNode;
  private crickets: GainNode;
  private rumble: GainNode;
  private birdLevel = 0;
  private trainLevel = 0;
  private timer = 0;
  private train = 0;

  constructor() {
    this.ctx = new AudioContext();
    this.out = this.ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(this.ctx.destination);
    const noise = this.noise();

    // Wind: noise through a low filter that drifts, swelling and falling.
    this.wind = this.ctx.createGain();
    const low = this.ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 420;
    const drift = this.lfo(0.07, 180);
    drift.connect(low.frequency);
    const swell = this.lfo(0.11, 0.35);
    const sway = this.ctx.createGain();
    sway.gain.value = 0.65;
    swell.connect(sway.gain);
    noise.connect(low).connect(sway).connect(this.wind).connect(this.out);

    // Crickets: a high note pulsed thirty times a second, in bursts.
    this.crickets = this.ctx.createGain();
    this.crickets.gain.value = 0;
    const chirp = this.ctx.createOscillator();
    chirp.frequency.value = 4700;
    const pulse = this.ctx.createGain();
    pulse.gain.value = 0;
    this.lfo(31, 0.5, 0.5).connect(pulse.gain);
    const burst = this.ctx.createGain();
    burst.gain.value = 0;
    this.lfo(0.9, 0.5, 0.5).connect(burst.gain);
    chirp.connect(pulse).connect(burst).connect(this.crickets).connect(this.out);
    chirp.start();

    // A train far off: low noise that comes and goes.
    this.rumble = this.ctx.createGain();
    this.rumble.gain.value = 0;
    const deep = this.ctx.createBiquadFilter();
    deep.type = "lowpass";
    deep.frequency.value = 140;
    const clack = this.ctx.createGain();
    clack.gain.value = 0.8;
    this.lfo(3.2, 0.2).connect(clack.gain);
    this.noise().connect(deep).connect(clack).connect(this.rumble).connect(this.out);

    this.timer = window.setInterval(() => this.tick(), 250);
  }

  private noise() {
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    // Brown noise: softer than white, like air rather than hiss.
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start();
    return src;
  }

  /** A slow wave of `depth` around `base`. */
  private lfo(rate: number, depth: number, base = 0) {
    const o = this.ctx.createOscillator();
    o.frequency.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = depth;
    o.connect(g);
    o.start();
    if (!base) return g;
    const c = this.ctx.createConstantSource();
    c.offset.value = base;
    c.start();
    const sum = this.ctx.createGain();
    g.connect(sum);
    c.connect(sum);
    return sum;
  }

  /** One bird: a few quick notes that rise and fall. */
  private bird() {
    const now = this.ctx.currentTime, base = 2300 + Math.random() * 1600, notes = 2 + Math.floor(Math.random() * 4);
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(this.out);
    for (let i = 0; i < notes; i++) {
      const t = now + i * (0.13 + Math.random() * 0.08);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.4), t + 0.05);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.11);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05 * this.birdLevel, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g).connect(pan);
      o.start(t);
      o.stop(t + 0.14);
    }
  }

  private tick() {
    if (this.birdLevel > 0.05 && Math.random() < 0.12 * this.birdLevel) this.bird();
    // A train passes about once every half minute, over ten seconds.
    this.train = (this.train + 0.25) % 32;
    const pass = this.train < 10 ? Math.sin((this.train / 10) * Math.PI) : 0;
    this.rumble.gain.setTargetAtTime(pass * this.trainLevel * 0.5, this.ctx.currentTime, 0.4);
  }

  /** Follow the story: `t` is the place on the home page, from 0 at dawn to 6 over the road. */
  follow(t: number) {
    const now = this.ctx.currentTime;
    const dusk = Math.min(1, Math.max(0, (t - 3.6) / 0.6));
    const high = Math.min(1, Math.max(0, (t - 4.5) / 0.5));
    this.birdLevel = (1 - dusk) * (t < 1.2 ? 1 : 0.6);
    this.trainLevel = high;
    this.wind.gain.setTargetAtTime(0.16 * (1 - 0.5 * dusk) + 0.1 * high, now, 0.5);
    this.crickets.gain.setTargetAtTime(0.012 * dusk * (1 - 0.6 * high), now, 0.5);
  }

  async play(on: boolean) {
    if (on) await this.ctx.resume();
    this.out.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.4);
  }

  close() {
    window.clearInterval(this.timer);
    this.ctx.close();
  }
}
