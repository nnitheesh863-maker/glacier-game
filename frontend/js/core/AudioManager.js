/**
 * Procedural Web Audio synthesizer for alpine wind, stroboscope pulses, and stage cues.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.windSource = null;
    this.windFilter = null;
    this.musicVolume = 0.55;
    this.sfxVolume = 0.75;
    this.muted = false;
    this.unlocked = false;
    this._stormIntensity = 0.25;
  }

  initOnGesture() {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this._applyVolumes();
    this._startAmbientWind();
    this.unlocked = true;
  }

  setSettings({ musicVolume, sfxVolume, muted }) {
    if (typeof musicVolume === 'number') this.musicVolume = musicVolume;
    if (typeof sfxVolume === 'number') this.sfxVolume = sfxVolume;
    if (typeof muted === 'boolean') this.muted = muted;
    this._applyVolumes();
  }

  setStormIntensity(level) {
    this._stormIntensity = Math.max(0.15, Math.min(1, level));
    if (this.windFilter && this.ctx) {
      const targetFreq = 220 + this._stormIntensity * 680;
      this.windFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.4);
    }
  }

  _applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.45, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.65, now, 0.04);
  }

  _startAmbientWind() {
    if (!this.ctx || this.windSource) return;
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 2.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.4;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 130;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    noise.connect(filter);
    filter.connect(this.musicGain);
    noise.start();

    this.windSource = noise;
    this.windFilter = filter;
  }

  _tone({ freq, endFreq, duration, type = 'sine', gain = 0.25, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }
    amp.gain.setValueAtTime(0.001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp);
    amp.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playFootstep() {
    this._tone({ freq: 140 + Math.random() * 40, endFreq: 70, duration: 0.065, type: 'triangle', gain: 0.08 });
  }

  playJump() {
    this._tone({ freq: 210, endFreq: 420, duration: 0.14, type: 'sine', gain: 0.16 });
  }

  playLand() {
    this._tone({ freq: 150, endFreq: 55, duration: 0.11, type: 'triangle', gain: 0.18 });
  }

  playGearTick() {
    this._tone({ freq: 720, endFreq: 380, duration: 0.04, type: 'square', gain: 0.05 });
  }

  playFlash(grade) {
    if (grade === 'PERFECT') {
      this._tone({ freq: 980, endFreq: 260, duration: 0.34, type: 'sine', gain: 0.28 });
      this._tone({ freq: 523.25, duration: 0.4, type: 'triangle', gain: 0.22, delay: 0.03 });
      this._tone({ freq: 783.99, duration: 0.45, type: 'sine', gain: 0.2, delay: 0.08 });
      this._tone({ freq: 1046.5, duration: 0.52, type: 'sine', gain: 0.18, delay: 0.14 });
    } else if (grade === 'GOOD') {
      this._tone({ freq: 760, endFreq: 310, duration: 0.26, type: 'sine', gain: 0.22 });
      this._tone({ freq: 587.33, duration: 0.32, type: 'triangle', gain: 0.18, delay: 0.05 });
    } else {
      this._tone({ freq: 240, endFreq: 95, duration: 0.28, type: 'sawtooth', gain: 0.2 });
      this._tone({ freq: 175, endFreq: 75, duration: 0.25, type: 'square', gain: 0.14, delay: 0.05 });
    }
  }

  playBridgeLock() {
    this._tone({ freq: 196, endFreq: 392, duration: 0.28, type: 'triangle', gain: 0.22 });
    this._tone({ freq: 587.33, duration: 0.36, type: 'sine', gain: 0.16, delay: 0.09 });
  }

  playIceCrack() {
    this._tone({ freq: 940, endFreq: 220, duration: 0.16, type: 'sawtooth', gain: 0.16 });
    this._tone({ freq: 620, endFreq: 140, duration: 0.18, type: 'square', gain: 0.1, delay: 0.06 });
  }

  playCorniceCollapse() {
    this._tone({ freq: 120, endFreq: 38, duration: 0.55, type: 'sawtooth', gain: 0.28 });
  }

  playHurt() {
    this._tone({ freq: 260, endFreq: 80, duration: 0.26, type: 'sawtooth', gain: 0.25 });
  }

  playCheckpoint() {
    this._tone({ freq: 523.25, duration: 0.2, type: 'sine', gain: 0.16 });
    this._tone({ freq: 659.25, duration: 0.28, type: 'sine', gain: 0.16, delay: 0.08 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, duration: 0.45, type: 'triangle', gain: 0.18, delay: idx * 0.09 });
    });
  }
}
