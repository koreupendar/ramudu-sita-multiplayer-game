/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioEngine {
  private ctx: AudioContext | null = null;

  private initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Play a beautiful traditional Indian sitar-like or tanpura pluck sound
  playPluck(frequency: number = 440, duration: number = 0.5) {
    try {
      this.initContext();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
      // Subtle pitch bend for traditional sitar pluck effect
      osc.frequency.exponentialRampToValueAtTime(frequency * 0.98, this.ctx.currentTime + duration);

      gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio play block preset:', e);
    }
  }

  // Card Flip Sound
  playFlip() {
    try {
      this.initContext();
      if (!this.ctx) return;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.15);
    } catch {}
  }

  // Success Chime - high celestial harmony
  playSuccess() {
    try {
      this.initContext();
      if (!this.ctx) return;
      
      // Traditional positive pentatonic notes
      const scale = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      scale.forEach((freq, idx) => {
        const timeOffset = idx * 0.08;
        this.playChordTone(freq, 0.4, timeOffset, 'sine');
      });
    } catch {}
  }

  // Wrong / Error Chime - deep low rumble
  playWrong() {
    try {
      this.initContext();
      if (!this.ctx) return;

      this.playChordTone(220, 0.3, 0, 'sawtooth');
      this.playChordTone(165, 0.4, 0.05, 'sawtooth');
    } catch {}
  }

  private playChordTone(frequency: number, duration: number, delay: number, type: OscillatorType) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, this.ctx.currentTime + delay);

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(this.ctx.currentTime + delay);
    osc.stop(this.ctx.currentTime + delay + duration);
  }
}

export const audio = new AudioEngine();
