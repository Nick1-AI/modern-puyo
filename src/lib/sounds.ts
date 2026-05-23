'use client';

class SoundManager {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const win = window as Window & { webkitAudioContext?: typeof AudioContext };
      this.ctx = new (win.webkitAudioContext || window.AudioContext)();
    }
  }

  playTone(freq: number, duration: number, type: OscillatorType = 'sine') {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playMove() {
    this.playTone(440, 0.05, 'square');
  }

  playRotate() {
    this.playTone(554, 0.05, 'square');
  }

  playMatch(combo: number) {
    const base = 523.25;
    this.playTone(base * Math.pow(1.059, combo * 2), 0.3, 'sine');
  }

  playGameOver() {
    this.playTone(220, 0.5, 'sawtooth');
  }
}

export const sounds = new SoundManager();
