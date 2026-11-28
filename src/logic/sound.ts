class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(value: boolean) {
    this.muted = value;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14,
    freqEnd?: number,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(540, 0.055, 'triangle', 0.08, 420);
  }

  playFlip() {
    this.playTone(380, 0.08, 'sine', 0.09, 590);
  }

  playMatch() {
    this.playTone(523.25, 0.11, 'triangle', 0.12);
    this.playTone(659.25, 0.15, 'triangle', 0.12, undefined, 0.08);
  }

  playSuccess() {
    this.playTone(587.33, 0.09, 'triangle', 0.12);
    this.playTone(880, 0.16, 'triangle', 0.14, undefined, 0.07);
  }

  playError() {
    this.playTone(210, 0.14, 'sawtooth', 0.08, 130);
  }

  playBatHit(power = 1) {
    const pitchJitter = 0.92 + Math.random() * 0.16;
    this.playTone(240 * pitchJitter, 0.09, 'triangle', 0.16 * power, 95);
    this.playTone(640 * pitchJitter, 0.05, 'sine', 0.1 * power, 320);
  }

  playSix() {
    this.playBatHit(1.2);
    this.playTone(523.25, 0.12, 'triangle', 0.11, undefined, 0.08);
    this.playTone(659.25, 0.12, 'triangle', 0.11, undefined, 0.16);
    this.playTone(783.99, 0.22, 'triangle', 0.13, undefined, 0.24);
  }

  playWicket() {
    this.playTone(170, 0.16, 'square', 0.13, 65);
    this.playTone(120, 0.24, 'sawtooth', 0.11, 55, 0.1);
  }

  playShot() {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(520 * jitter, 0.06, 'sawtooth', 0.12, 110);
  }

  playTargetHit(bullseye = false) {
    if (bullseye) {
      this.playTone(740, 0.08, 'triangle', 0.14);
      this.playTone(1110, 0.14, 'triangle', 0.14, undefined, 0.05);
    } else {
      this.playTone(620, 0.09, 'triangle', 0.11, 840);
    }
  }

  playShuttle(smash = false) {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(smash ? 480 * jitter : 350 * jitter, smash ? 0.09 : 0.06, 'triangle', smash ? 0.16 : 0.1, 140);
  }

  playSwish() {
    this.playTone(440, 0.08, 'sine', 0.11, 680);
    this.playTone(660, 0.14, 'triangle', 0.12, 880, 0.06);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'triangle', 0.13, undefined, idx * 0.09);
    });
  }

  playWin() {
    this.playVictory();
  }

  playLose() {
    this.playTone(260, 0.16, 'triangle', 0.11, 180);
    this.playTone(185, 0.24, 'sawtooth', 0.09, 110, 0.12);
  }

  playHit() {
    this.playBatHit(1);
  }

  playMiss() {
    this.playWicket();
  }

  playTick() {
    this.playTone(720, 0.04, 'sine', 0.07, 560);
  }
}

export const sound = new SoundEngine();
