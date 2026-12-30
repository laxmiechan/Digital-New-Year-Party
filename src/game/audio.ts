// Realistic procedural Web Audio API sound engine for fireworks & BBQ

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;

  // Continuous loops
  private sparklerGain: GainNode | null = null;
  private sparklerSource: AudioBufferSourceNode | null = null;
  private sizzleGain: GainNode | null = null;
  private sizzleFilter: BiquadFilterNode | null = null;
  private sizzleSource: AudioBufferSourceNode | null = null;
  private lastCrackle = 0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(2.5);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public silenceLoops(): void {
    this.setSparklerLevel(0);
    this.setSizzleLevel(0, 40);
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Slightly warm pink-ish blend for natural fire/explosion body
      last = (last + 0.08 * white) / 1.08;
      data[i] = white * 0.78 + last * 1.1;
    }
    return buffer;
  }

  private ensureSparklerLoop(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.sparklerSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 5400;
    hp.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.sparklerSource = src;
    this.sparklerGain = gain;
  }

  private ensureSizzleLoop(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.sizzleSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 0.75;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.sizzleSource = src;
    this.sizzleFilter = bp;
    this.sizzleGain = gain;
  }

  public setSparklerLevel(level: number): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (level > 0.02) this.ensureSparklerLoop();
    if (!this.sparklerGain) return;
    const target = Math.max(0, Math.min(1, level)) * 0.22;
    this.sparklerGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);

    if (level > 0.2 && this.ctx.currentTime - this.lastCrackle > 0.045) {
      if (Math.random() < level * 0.75) {
        this.playCracklePop(0.08 + level * 0.08, 3200 + Math.random() * 4800);
        this.lastCrackle = this.ctx.currentTime;
      }
    }
  }

  public setSizzleLevel(level: number, heat: number): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (level > 0.01) this.ensureSizzleLoop();
    if (!this.sizzleGain || !this.sizzleFilter) return;
    const heatFactor = Math.max(0.2, Math.min(1.4, heat / 75));
    const target = Math.max(0, Math.min(1, level)) * 0.16 * heatFactor;
    this.sizzleGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    this.sizzleFilter.frequency.setTargetAtTime(
      1700 + heatFactor * 1900,
      this.ctx.currentTime,
      0.1,
    );
  }

  private playCracklePop(volume: number, freq: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = freq;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025 + Math.random() * 0.03);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.5, 0.06);
  }

  public playFuseHiss(duration = 0.65): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(4200, now);
    filter.frequency.linearRampToValueAtTime(6200, now + duration);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), duration + 0.05);
  }

  public playPetasanBang(intensity = 1): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pitchVar = 0.92 + Math.random() * 0.16;

    // 1. Supersonic sharp paper crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.value = 1600 * pitchVar;
    crackFilter.Q.value = 0.5;
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.82 * intensity, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);
    crack.start(now, Math.random(), 0.14);

    // 2. Low punch body
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165 * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.75 * intensity, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);

    // 3. Courtyard echo tail
    const tail = this.ctx.createBufferSource();
    tail.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.65);
    const tailGain = this.ctx.createGain();
    tailGain.gain.setValueAtTime(0.28 * intensity, now + 0.03);
    tailGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    tail.connect(lp);
    lp.connect(tailGain);
    tailGain.connect(this.masterGain);
    tail.start(now + 0.02, Math.random(), 0.72);
  }

  public playRocketLaunch(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pitchVar = 0.9 + Math.random() * 0.2;

    // 1. Deep mortar tube "THOOMP"
    const thoomp = this.ctx.createOscillator();
    thoomp.type = 'sine';
    thoomp.frequency.setValueAtTime(135 * pitchVar, now);
    thoomp.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    const tGain = this.ctx.createGain();
    tGain.gain.setValueAtTime(0.68, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thoomp.connect(tGain);
    tGain.connect(this.masterGain);
    thoomp.start(now);
    thoomp.stop(now + 0.2);

    // 2. Ascending whistle + propellant whoosh
    const whistle = this.ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(520 * pitchVar, now + 0.03);
    whistle.frequency.exponentialRampToValueAtTime(1950 * pitchVar, now + 0.9);
    const wGain = this.ctx.createGain();
    wGain.gain.setValueAtTime(0.001, now);
    wGain.gain.linearRampToValueAtTime(0.085, now + 0.18);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    whistle.connect(wGain);
    wGain.connect(this.masterGain);
    whistle.start(now);
    whistle.stop(now + 0.98);

    const whoosh = this.ctx.createBufferSource();
    whoosh.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + 0.85);
    bp.Q.value = 1.2;
    const whGain = this.ctx.createGain();
    whGain.gain.setValueAtTime(0.24, now);
    whGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    whoosh.connect(bp);
    bp.connect(whGain);
    whGain.connect(this.masterGain);
    whoosh.start(now, Math.random(), 0.92);
  }

  public playSkyExplosion(scale = 1, hasCrackle = true): void {
    if (!this.ctx || this.ctx.state !== 'running' || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const pitchVar = 0.88 + Math.random() * 0.24;

    // 1. Massive sky sub-bass boom
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110 * pitchVar, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.55);
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.85 * scale, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.66);

    // 2. Rolling thunderous burst roar
    const boom = this.ctx.createBufferSource();
    boom.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 1.55 * scale);
    const boomGain = this.ctx.createGain();
    boomGain.gain.setValueAtTime(0.75 * scale, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 1.65 * scale);
    boom.connect(lp);
    lp.connect(boomGain);
    boomGain.connect(this.masterGain);
    boom.start(now, Math.random() * 0.4, 1.75 * scale);

    // 3. Secondary glitter crackle field
    if (hasCrackle) {
      const snaps = Math.floor(7 + Math.random() * 8);
      for (let i = 0; i < snaps; i++) {
        const delay = 0.24 + Math.random() * 0.82;
        window.setTimeout(() => {
          this.playCracklePop(0.07 + Math.random() * 0.08, 2200 + Math.random() * 4400);
        }, delay * 1000);
      }
    }
  }

  public playFanWhoosh(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.24);
    bp.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.45, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), 0.28);
  }

  public playBrushSweep(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.linearRampToValueAtTime(2900, now + 0.14);
    bp.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), 0.22);
  }

  public playFlipSizzle(grade: 'sempurna' | 'mantap' | 'kurang' | 'gosong'): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Hot grill sizzle burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.38, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(hp);
    hp.connect(sGain);
    sGain.connect(this.masterGain);
    src.start(now, Math.random(), 0.38);

    // Musical feedback chime
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = grade === 'gosong' ? 'sawtooth' : 'triangle';

    if (grade === 'sempurna') {
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.07);
      oGain.gain.setValueAtTime(0.26, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    } else if (grade === 'mantap') {
      osc.frequency.setValueAtTime(493.88, now);
      osc.frequency.setValueAtTime(659.25, now + 0.06);
      oGain.gain.setValueAtTime(0.2, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    } else if (grade === 'kurang') {
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(240, now + 0.16);
      oGain.gain.setValueAtTime(0.16, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    } else {
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(98, now + 0.26);
      oGain.gain.setValueAtTime(0.22, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    }

    osc.connect(oGain);
    oGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playVictoryFanfare(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.095);
      gain.gain.setValueAtTime(0.001, now + i * 0.095);
      gain.gain.linearRampToValueAtTime(0.22, now + i * 0.095 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.095 + 0.48);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.095);
      osc.stop(now + i * 0.095 + 0.52);
    });
  }

  public playUiTap(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public dispose(): void {
    try {
      this.sparklerSource?.stop();
      this.sizzleSource?.stop();
      this.ctx?.close();
    } catch {
      // Ignore already-closed contexts
    }
    this.ctx = null;
  }
}
