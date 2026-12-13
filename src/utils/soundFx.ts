class RoyalSoundEngine {
  private ctx: AudioContext | null = null;
  public sfxMuted: boolean = false;
  public musicEnabled: boolean = true;
  private musicTimer: number | null = null;
  private musicStep: number = 0;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureCtx();
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number
  ) {
    if (this.sfxMuted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playUiTap() {
    this.playTone(620, 0, 0.05, 'sine', 0.04, 480);
  }

  public playMatchStart() {
    const flourish = [
      { f: 392.0, t: 0, d: 0.16 },
      { f: 493.88, t: 0.08, d: 0.16 },
      { f: 587.33, t: 0.16, d: 0.2 },
      { f: 783.99, t: 0.25, d: 0.42 },
    ];
    flourish.forEach((n) => this.playTone(n.f, n.t, n.d, 'triangle', 0.085));
  }

  public playDiceTick() {
    const pitch = 210 + Math.random() * 130;
    this.playTone(pitch, 0, 0.045, 'triangle', 0.06, pitch * 0.55);
  }

  public playDiceLand(isSix: boolean) {
    this.playTone(170, 0, 0.12, 'sine', 0.14, 72);
    this.playTone(340, 0.01, 0.09, 'triangle', 0.06, 220);

    if (isSix) {
      this.playTone(587.33, 0.03, 0.24, 'triangle', 0.09);
      this.playTone(880.0, 0.09, 0.28, 'triangle', 0.08);
      this.playTone(1174.66, 0.15, 0.36, 'sine', 0.08);
    }
  }

  public playTokenHop(stepIndex = 0) {
    const baseFreq = 350 + Math.min(stepIndex, 6) * 34;
    this.playTone(baseFreq, 0, 0.085, 'sine', 0.09, baseFreq * 1.24);
  }

  public playNoMoves() {
    this.playTone(220, 0, 0.12, 'sine', 0.06, 165);
  }

  public playCapture() {
    this.playTone(130, 0, 0.24, 'sine', 0.16, 55);
    this.playTone(440, 0.02, 0.16, 'sawtooth', 0.055, 392);
    this.playTone(329.63, 0.12, 0.2, 'sawtooth', 0.05, 293.66);
    this.playTone(523.25, 0.2, 0.34, 'triangle', 0.08);
  }

  public playHomeGoal() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, idx * 0.075, 0.34, 'triangle', 0.09);
    });
  }

  public playVictory() {
    const fanfare = [
      { f: 523.25, t: 0, d: 0.22 },
      { f: 659.25, t: 0.11, d: 0.22 },
      { f: 783.99, t: 0.22, d: 0.22 },
      { f: 1046.5, t: 0.34, d: 0.55 },
      { f: 783.99, t: 0.34, d: 0.55 },
      { f: 1318.51, t: 0.5, d: 0.65 },
    ];
    fanfare.forEach((n) => {
      this.playTone(n.f, n.t, n.d, 'triangle', 0.1);
    });
  }

  public startRoyalAmbience() {
    if (!this.musicEnabled || this.musicTimer !== null) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    // Gentle D-major pentatonic harp pattern (D4, F#4, A4, B4, D5, A4, F#4, E4)
    const melody = [293.66, 369.99, 440.0, 493.88, 587.33, 440.0, 369.99, 329.63];

    const playHarpNote = () => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const freq = melody[this.musicStep % melody.length];
      this.musicStep += 1;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.018, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.85);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
    };

    playHarpNote();
    this.musicTimer = window.setInterval(playHarpNote, 720);
  }

  public stopRoyalAmbience() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundFx = new RoyalSoundEngine();
