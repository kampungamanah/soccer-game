// Synthesised match audio: whistle, kicks, posts, tackles and crowd swells.
// Everything is generated with WebAudio; the game ships no sound files.
export class MatchAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.crowdGain = null;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.context.destination);
    this.startCrowdBed();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  startCrowdBed() {
    const ctx = this.context;
    const seconds = 3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let smoothed = 0;
    for (let i = 0; i < data.length; i++) {
      smoothed = smoothed * 0.96 + (Math.random() * 2 - 1) * 0.04;
      data[i] = smoothed * 2.4;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 620;
    filter.Q.value = 0.45;
    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0.05;
    source.connect(filter).connect(this.crowdGain).connect(this.master);
    source.start();
  }

  crowdSwell(strength = 1) {
    if (!this.context || !this.crowdGain) return;
    const now = this.context.currentTime;
    const gain = this.crowdGain.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0.05 + 0.22 * strength, now + 0.18);
    gain.exponentialRampToValueAtTime(0.055, now + 2.6);
  }

  tone(frequency, seconds, type = 'sine', volume = 0.18, slideTo = null, delay = 0) {
    if (!this.context) return;
    const ctx = this.context;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  noiseBurst(seconds, volume, filterFrequency) {
    if (!this.context) return;
    const ctx = this.context;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
  }

  kick(power = 0.5) {
    this.tone(118 - power * 34, 0.13, 'sine', 0.22 + power * 0.2, 52);
    this.noiseBurst(0.06, 0.1 + power * 0.1, 900);
  }

  pass() { this.kick(0.28); }
  tackle() { this.noiseBurst(0.16, 0.2, 520); this.tone(84, 0.14, 'triangle', 0.16, 48); }
  post() { this.tone(1180, 0.5, 'triangle', 0.16, 1120); this.tone(1760, 0.32, 'sine', 0.07); }
  save() { this.noiseBurst(0.12, 0.22, 1100); this.crowdSwell(0.55); }
  bounce() { this.tone(150, 0.07, 'sine', 0.06, 90); }

  whistle(blasts = 1) {
    for (let i = 0; i < blasts; i++) {
      this.tone(2350, blasts > 1 && i === blasts - 1 ? 0.55 : 0.22, 'square', 0.045, 2280, i * 0.3);
    }
  }

  goalHorn() {
    this.crowdSwell(1);
    [392, 523, 659, 784].forEach((note, index) => {
      this.tone(note, 0.42, 'triangle', 0.16, null, index * 0.11);
    });
    this.whistle(1);
  }

  fullTime() {
    this.whistle(3);
    this.crowdSwell(0.8);
  }
}
