class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem('cati_parkuru_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // ignore storage access issues
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('cati_parkuru_muted', String(this.muted));
    } catch {
      // ignore
    }
    return this.muted;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal: number = 0.12,
    delay: number = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump() {
    this.tone(240, 520, 0.12, 'triangle', 0.11);
  }

  public playDoubleJump() {
    this.tone(380, 760, 0.13, 'sine', 0.11);
  }

  public playWallKick() {
    this.tone(190, 480, 0.11, 'square', 0.06);
  }

  public playSlide() {
    this.tone(180, 95, 0.14, 'triangle', 0.08);
  }

  public playSpring() {
    this.tone(260, 880, 0.22, 'sine', 0.13);
  }

  public playCollect() {
    this.tone(660, 880, 0.09, 'sine', 0.1);
    this.tone(880, 1180, 0.12, 'sine', 0.09, 0.06);
  }

  public playCheckpoint() {
    this.tone(523.25, 523.25, 0.1, 'triangle', 0.1);
    this.tone(659.25, 659.25, 0.12, 'triangle', 0.1, 0.08);
    this.tone(783.99, 783.99, 0.18, 'triangle', 0.11, 0.16);
  }

  public playFail() {
    this.tone(220, 90, 0.24, 'sawtooth', 0.08);
  }

  public playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n, 0.22, 'triangle', 0.12, idx * 0.09);
    });
  }

  public playCarEnter() {
    this.tone(110, 220, 0.16, 'sawtooth', 0.08);
    this.tone(220, 330, 0.14, 'triangle', 0.07, 0.08);
  }

  public playCarExit() {
    this.tone(240, 130, 0.12, 'triangle', 0.08);
  }

  public playCarBoost() {
    this.tone(160, 440, 0.22, 'sawtooth', 0.07);
  }

  public playCarBump() {
    this.tone(130, 55, 0.14, 'square', 0.08);
  }
}

export const sound = new SoundEngine();
