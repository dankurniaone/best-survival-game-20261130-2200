// Emberfall Vale — procedural sound. No audio files: every chop,
// pickup, growl and crackle is synthesized with WebAudio on the fly,
// so the game ships zero assets and loads nothing over the network.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.fireNodes = null;
    this.windNodes = null;
  }

  // Browsers only allow audio after a gesture; call from the first click.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startAmbience();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol = 0.2, filterFreq = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  chop() {
    this.noise(0.09, 0.35, 900);
    this.tone(140, 0.08, 'triangle', 0.25, 70);
  }

  treeFall() {
    this.noise(0.5, 0.3, 500);
    this.tone(90, 0.4, 'sine', 0.2, 45);
  }

  pickup() {
    this.tone(660, 0.09, 'sine', 0.18);
    this.tone(990, 0.12, 'sine', 0.15, null, 0.07);
  }

  craft() {
    this.tone(520, 0.1, 'triangle', 0.2);
    this.tone(780, 0.14, 'triangle', 0.2, null, 0.09);
    this.tone(1040, 0.18, 'triangle', 0.16, null, 0.18);
  }

  denied() {
    this.tone(180, 0.16, 'square', 0.12, 120);
  }

  swing() {
    this.noise(0.12, 0.14, 2400);
  }

  hit() {
    this.noise(0.08, 0.3, 700);
    this.tone(200, 0.1, 'square', 0.14, 90);
  }

  hurt() {
    this.tone(220, 0.22, 'sawtooth', 0.2, 90);
  }

  eat() {
    this.tone(420, 0.08, 'sine', 0.16);
    this.tone(560, 0.1, 'sine', 0.14, null, 0.08);
  }

  wolfGrowl() {
    this.tone(85, 0.7, 'sawtooth', 0.16, 55);
    this.noise(0.5, 0.1, 300);
  }

  wolfDie() {
    this.tone(320, 0.35, 'sawtooth', 0.16, 70);
  }

  fireLit() {
    this.noise(0.4, 0.2, 1800);
    this.tone(300, 0.3, 'sine', 0.1, 600);
  }

  dawnChime() {
    this.tone(523, 0.5, 'sine', 0.14);
    this.tone(659, 0.5, 'sine', 0.12, null, 0.15);
    this.tone(784, 0.7, 'sine', 0.12, null, 0.3);
  }

  // Wind through the vale and the crackle of a fire, looped quietly.
  startAmbience() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + (Math.random() * 2 - 1) * 0.02) * 0.98;
      data[i] = last * 3;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    this.windNodes = { src, gain };
    // Slow swell: wind breathes in and out every few seconds.
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
  }
}
