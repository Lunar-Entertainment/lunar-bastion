// Procedural Web Audio Synthesizer for Lunar Bastion
class SoundSystem {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastPlayed = new Map();
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
      }
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.init();
      this.playUiClick();
    }
    return this.enabled;
  }

  canPlay(key, cooldownMs = 45) {
    if (!this.enabled) return false;
    this.init();
    if (!this.ctx) return false;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.1, gain = 0.08, delay = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  playNoise({ duration = 0.12, gain = 0.06, filterFreq = 900 }) {
    if (!this.ctx) return;
    const sampleSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const amp = this.ctx.createGain();
    const t0 = this.ctx.currentTime;
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.ctx.destination);
    src.start(t0);
  }

  playShot(towerType) {
    if (!this.canPlay(`shot_${towerType}`, towerType === 'vulcan' ? 55 : 75)) return;
    switch (towerType) {
      case 'vulcan':
        this.playTone({ freq: 260, endFreq: 95, type: 'triangle', duration: 0.055, gain: 0.055 });
        this.playNoise({ duration: 0.04, gain: 0.03, filterFreq: 1600 });
        break;
      case 'cryo':
        this.playTone({ freq: 920, endFreq: 560, type: 'sine', duration: 0.11, gain: 0.04 });
        break;
      case 'mortar':
        this.playTone({ freq: 150, endFreq: 48, type: 'sine', duration: 0.18, gain: 0.09 });
        this.playNoise({ duration: 0.14, gain: 0.05, filterFreq: 600 });
        break;
      case 'tesla':
        this.playTone({ freq: 1250, endFreq: 340, type: 'sawtooth', duration: 0.08, gain: 0.04 });
        break;
      case 'railgun':
        this.playTone({ freq: 1500, endFreq: 180, type: 'sawtooth', duration: 0.16, gain: 0.07 });
        this.playNoise({ duration: 0.11, gain: 0.055, filterFreq: 2400 });
        break;
      case 'beam':
        this.playTone({ freq: 520, endFreq: 610, type: 'sine', duration: 0.07, gain: 0.025 });
        break;
      default:
        break;
    }
  }

  playExplosion(heavy = false) {
    if (!this.canPlay(heavy ? 'exp_heavy' : 'exp_light', heavy ? 90 : 50)) return;
    this.playNoise({
      duration: heavy ? 0.34 : 0.14,
      gain: heavy ? 0.12 : 0.05,
      filterFreq: heavy ? 480 : 950,
    });
    this.playTone({
      freq: heavy ? 110 : 190,
      endFreq: 32,
      type: 'sine',
      duration: heavy ? 0.3 : 0.12,
      gain: heavy ? 0.11 : 0.055,
    });
  }

  playBuild() {
    if (!this.canPlay('build', 40)) return;
    this.playTone({ freq: 320, endFreq: 480, type: 'triangle', duration: 0.08, gain: 0.07 });
    this.playTone({ freq: 640, endFreq: 760, type: 'sine', duration: 0.09, gain: 0.06, delay: 0.05 });
  }

  playUpgrade() {
    if (!this.canPlay('upgrade', 40)) return;
    this.playTone({ freq: 440, endFreq: 554, type: 'triangle', duration: 0.08, gain: 0.07 });
    this.playTone({ freq: 554, endFreq: 659, type: 'triangle', duration: 0.08, gain: 0.07, delay: 0.06 });
    this.playTone({ freq: 659, endFreq: 880, type: 'sine', duration: 0.13, gain: 0.07, delay: 0.12 });
  }

  playSell() {
    if (!this.canPlay('sell', 40)) return;
    this.playTone({ freq: 520, endFreq: 260, type: 'triangle', duration: 0.12, gain: 0.06 });
  }

  playError() {
    if (!this.canPlay('error', 80)) return;
    this.playTone({ freq: 190, endFreq: 140, type: 'sawtooth', duration: 0.11, gain: 0.055 });
  }

  playUiClick() {
    if (!this.canPlay('ui', 25)) return;
    this.playTone({ freq: 680, endFreq: 520, type: 'sine', duration: 0.04, gain: 0.04 });
  }

  playWaveStart() {
    if (!this.canPlay('wave', 150)) return;
    this.playTone({ freq: 220, endFreq: 330, type: 'triangle', duration: 0.18, gain: 0.08 });
    this.playTone({ freq: 330, endFreq: 440, type: 'triangle', duration: 0.24, gain: 0.08, delay: 0.12 });
  }

  playOrbitalStrike() {
    if (!this.canPlay('orbital', 150)) return;
    this.playTone({ freq: 980, endFreq: 85, type: 'sawtooth', duration: 0.45, gain: 0.11 });
    this.playNoise({ duration: 0.48, gain: 0.14, filterFreq: 650 });
  }

  playEmp() {
    if (!this.canPlay('emp', 150)) return;
    this.playTone({ freq: 1400, endFreq: 120, type: 'sine', duration: 0.38, gain: 0.1 });
    this.playTone({ freq: 720, endFreq: 960, type: 'triangle', duration: 0.22, gain: 0.07, delay: 0.05 });
  }

  playCoreHit() {
    if (!this.canPlay('core_hit', 80)) return;
    this.playTone({ freq: 155, endFreq: 65, type: 'sawtooth', duration: 0.22, gain: 0.09 });
  }
}

export const sound = new SoundSystem();
