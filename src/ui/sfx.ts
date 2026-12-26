/** Everything you hear is synthesised, so there are no audio files to load. */
export class Sfx {
  private ac: AudioContext | null = null;
  private out!: GainNode;
  private music!: GainNode;
  private noise!: AudioBuffer;
  muted = false;
  private timer = 0;

  /** Browsers only allow this after a click. */
  start() {
    if (this.ac) return void this.ac.resume();
    try {
      const ac = (this.ac = new AudioContext());
      this.out = ac.createGain();
      this.out.gain.value = this.muted ? 0 : 0.7;
      this.out.connect(ac.destination);
      this.music = ac.createGain();
      this.music.gain.value = 0.16;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1500;
      this.music.connect(lp).connect(this.out);
      this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.radio();
    } catch { this.ac = null; }
  }
  mute(m: boolean) {
    this.muted = m;
    if (this.ac) this.out.gain.setTargetAtTime(m ? 0 : 0.7, this.ac.currentTime, 0.03);
  }
  private tone(f: number, t: number, len: number, vol: number, type: OscillatorType = 'sine', to?: AudioNode, slide = 1) {
    const ac = this.ac!;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(to ?? this.out);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  private hiss(t: number, len: number, vol: number, f: number, q = 1, to?: AudioNode) {
    const ac = this.ac!;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b).connect(g).connect(to ?? this.out);
    s.start(t, Math.random() * 0.8);
    s.stop(t + len);
  }
  play(k: 'slide' | 'grab' | 'open' | 'back' | 'step' | 'cash' | 'buzz' | 'tap' | 'tag' | 'hype' | 'grail' | 'no' | 'door') {
    if (!this.ac || this.muted) return;
    const t = this.ac.currentTime + 0.005, r = 0.92 + Math.random() * 0.16;
    switch (k) {
      case 'slide': this.hiss(t, 0.13, 0.16, 3400 * r, 3); this.tone(2300 * r, t + 0.05, 0.07, 0.03, 'triangle'); break;
      case 'grab': this.hiss(t, 0.18, 0.28, 900 * r, 0.8); break;
      case 'open': this.hiss(t, 0.22, 0.16, 1500 * r, 0.9); break;
      case 'back': this.hiss(t, 0.16, 0.14, 700 * r, 0.9); break;
      case 'step': this.hiss(t, 0.07, 0.05, 340 * r, 1.2); break;
      case 'tap': this.tone(620, t, 0.05, 0.08, 'triangle'); break;
      case 'tag': this.hiss(t, 0.09, 0.2, 2600, 1.4); this.tone(480, t + 0.04, 0.1, 0.07, 'triangle'); break;
      case 'no': this.tone(210, t, 0.12, 0.12, 'square'); this.tone(160, t + 0.11, 0.18, 0.12, 'square'); break;
      case 'buzz': for (const d of [0, 0.16]) this.tone(150, t + d, 0.11, 0.16, 'square'); this.tone(1318, t + 0.3, 0.18, 0.08); this.tone(1760, t + 0.4, 0.26, 0.08); break;
      case 'cash': this.hiss(t, 0.05, 0.3, 4200, 2); [1568, 2093, 2637].forEach((f, i) => this.tone(f, t + 0.05 + i * 0.05, 0.5, 0.11)); break;
      case 'door': this.tone(1318, t, 0.7, 0.13); this.tone(1046, t + 0.28, 0.9, 0.13); break;
      case 'hype': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, t + i * 0.07, 0.42, 0.12, 'triangle')); break;
      case 'grail': [392, 523, 659, 784, 1046, 1318].forEach((f, i) => { this.tone(f, t + i * 0.1, 1.5, 0.12, 'triangle'); this.tone(f * 2, t + i * 0.1 + 0.02, 0.9, 0.04); }); this.hiss(t + 0.5, 1.6, 0.07, 7000, 0.6); break;
    }
  }
  /** Tension under the scanner. The better the find, the longer and higher it climbs. */
  scan(len: number, rarity: string) {
    if (!this.ac || this.muted) return;
    const t = this.ac.currentTime, big = rarity === 'grail' || rarity === 'legendary';
    this.hiss(t, len, 0.05, 2600, 2);
    this.tone(180, t, len, 0.05, 'triangle', undefined, big ? 4 : 2);
    if (!big) return;
    const n = Math.round(len * 5);
    for (let i = 0; i < n; i++) this.tone(330 * 2 ** (i / 9), t + (i / n) ** 0.8 * len, 0.16, 0.02 + (i / n) * 0.05, 'triangle');
  }
  /** Dusty chords from a radio somewhere behind the counter. */
  private radio() {
    const ac = this.ac!;
    const CH = [[174.6, 220, 261.6, 329.6], [164.8, 196, 246.9, 293.7], [146.8, 174.6, 220, 261.6], [196, 246.9, 293.7, 349.2]];
    const PENTA = [523.3, 587.3, 659.3, 784, 880];
    const beat = 60 / 76;
    let next = ac.currentTime + 0.3, bar = 0;
    const go = () => {
      while (next < ac.currentTime + 1.2) {
        const c = CH[bar % 4];
        for (const b of [0, 1.5, 2.5]) c.forEach((f, i) => this.tone(f, next + b * beat + i * 0.012, beat * 1.6, 0.13, 'triangle', this.music));
        this.tone(c[0] / 2, next, beat * 1.7, 0.42, 'sine', this.music);
        this.tone(c[2] / 2, next + 2 * beat, beat * 1.5, 0.34, 'sine', this.music);
        for (let k = 0; k < 8; k++) this.hiss(next + (k + (k % 2 ? 0.14 : 0)) * beat / 2, 0.05, k % 2 ? 0.1 : 0.16, 6500, 0.8, this.music);
        for (const k of [0, 2.5]) this.tone(95, next + k * beat, 0.2, 0.7, 'sine', this.music, 0.45);
        for (const k of [1, 3]) this.hiss(next + k * beat, 0.16, 0.42, 1700, 0.7, this.music);
        if (bar % 2) for (let k = 0; k < 4; k++) if (Math.random() < 0.55) this.tone(PENTA[Math.floor(Math.random() * 5)], next + (k + (Math.random() < 0.4 ? 0.5 : 0)) * beat, 0.6, 0.13, 'sine', this.music);
        next += beat * 4;
        bar++;
      }
    };
    go();
    this.timer = window.setInterval(go, 400);
    void this.timer;
  }
}
