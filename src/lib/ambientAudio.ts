// Subtle synthesized ambient sound loops for showcase clips using Web Audio API
const TRACK_SCALES: Record<string, { notes: number[]; tempoMs: number; wave: OscillatorType; gain: number }> = {
  desert: { notes: [220, 246.94, 293.66, 329.63, 293.66, 220], tempoMs: 680, wave: 'triangle', gain: 0.035 },
  coffee: { notes: [261.63, 329.63, 392.0, 493.88, 392.0], tempoMs: 620, wave: 'sine', gain: 0.032 },
  calisthenics: { notes: [196, 246.94, 293.66, 392, 329.63, 246.94], tempoMs: 360, wave: 'triangle', gain: 0.028 },
  pottery: { notes: [293.66, 349.23, 440, 392, 329.63], tempoMs: 740, wave: 'sine', gain: 0.03 },
  oud: { notes: [185, 220, 233.08, 277.18, 293.66, 220], tempoMs: 520, wave: 'triangle', gain: 0.035 },
  cooking: { notes: [246.94, 293.66, 369.99, 440, 369.99, 329.63], tempoMs: 460, wave: 'sine', gain: 0.03 },
};

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private step = 0;
  private activeTrackId: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  play(trackId: string, speed = 1): void {
    const config = TRACK_SCALES[trackId] || TRACK_SCALES.desert;
    if (this.activeTrackId === trackId && this.timer !== null) return;
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.activeTrackId = trackId;
    this.step = 0;

    const triggerNote = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const freq = config.notes[this.step % config.notes.length];
      this.step += 1;

      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = config.wave;
      osc.frequency.setValueAtTime(freq, now);

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.exponentialRampToValueAtTime(config.gain, now + 0.08);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(config.tempoMs / 1000, 0.9));

      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + Math.min(config.tempoMs / 1000 + 0.05, 1.0));
    };

    triggerNote();
    const interval = Math.max(180, Math.round(config.tempoMs / Math.max(0.5, speed)));
    this.timer = window.setInterval(triggerNote, interval);
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.activeTrackId = null;
  }
}

export const ambientAudio = new AmbientAudioEngine();
