import type { AttackVfxType } from '../types/game'

class SoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private muted = false

  private ensureContext(): AudioContext | null {
    if (this.muted) return null
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.34
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer
    }
    const length = ctx.sampleRate * 1.5
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }
    this.noiseBuffer = buffer
    return buffer
  }

  public isMuted(): boolean {
    return this.muted
  }

  public setMuted(muted: boolean): void {
    this.muted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.34, this.ctx.currentTime, 0.02)
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted)
    return this.muted
  }

  public playUiClick(pitch = 880): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(pitch, now)
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, now + 0.045)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.14, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.065)
  }

  /** High frequency harmonic sweep for phaser beams & energy weapons */
  public playPhaser(vfx: AttackVfxType): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    if (vfx === 'pulse_phaser') {
      // Rapid 4-bolt pulse cannon burst
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.095
        this.triggerPulseBolt(ctx, t, 1420 - i * 40, 0.08)
      }
      return
    }

    if (vfx === 'fighter_strike') {
      // Fighter swoop + mini phaser bursts
      const swoop = ctx.createOscillator()
      const swoopGain = ctx.createGain()
      swoop.type = 'sawtooth'
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(240, now)
      filter.frequency.exponentialRampToValueAtTime(980, now + 0.35)
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.72)

      swoop.frequency.setValueAtTime(160, now)
      swoop.frequency.exponentialRampToValueAtTime(420, now + 0.35)
      swoop.frequency.exponentialRampToValueAtTime(120, now + 0.72)

      swoopGain.gain.setValueAtTime(0.001, now)
      swoopGain.gain.linearRampToValueAtTime(0.18, now + 0.25)
      swoopGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75)

      swoop.connect(filter)
      filter.connect(swoopGain)
      swoopGain.connect(this.masterGain)
      swoop.start(now)
      swoop.stop(now + 0.76)

      for (let i = 0; i < 5; i++) {
        this.triggerPulseBolt(ctx, now + 0.22 + i * 0.075, 1680 + (i % 2) * 160, 0.06)
      }
      return
    }

    if (vfx === 'multi_vector_assault') {
      // Tri-vector phaser chord + torpedo punch
      this.triggerContinuousPhaser(ctx, now, 0.58, 1250, 960, 0.24)
      this.triggerContinuousPhaser(ctx, now + 0.07, 0.52, 1520, 1180, 0.16)
      this.playTorpedoLaunch('quantum_torpedo', 0.24)
      return
    }

    if (vfx === 'tachyon_drain') {
      // Spiraling resonant harmonic sweep
      this.triggerContinuousPhaser(ctx, now, 0.72, 680, 1740, 0.24)
      return
    }

    const baseStart = vfx === 'wide_phaser' ? 920 : vfx === 'precision_lance' ? 1680 : 1280
    const baseEnd = vfx === 'wide_phaser' ? 680 : vfx === 'precision_lance' ? 1240 : 940
    const dur = vfx === 'wide_phaser' ? 0.72 : 0.6
    this.triggerContinuousPhaser(ctx, now, dur, baseStart, baseEnd, 0.26)
  }

  private triggerPulseBolt(ctx: AudioContext, startTime: number, freq: number, dur: number): void {
    if (!this.masterGain) return
    const osc = ctx.createOscillator()
    const sub = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    sub.type = 'triangle'
    osc.frequency.setValueAtTime(freq, startTime)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.42, startTime + dur)
    sub.frequency.setValueAtTime(freq * 0.5, startTime)
    sub.frequency.exponentialRampToValueAtTime(freq * 0.22, startTime + dur)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq * 1.1, startTime)
    filter.Q.value = 2.4

    gain.gain.setValueAtTime(0.001, startTime)
    gain.gain.linearRampToValueAtTime(0.24, startTime + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur)

    osc.connect(filter)
    sub.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    osc.start(startTime)
    sub.start(startTime)
    osc.stop(startTime + dur + 0.01)
    sub.stop(startTime + dur + 0.01)
  }

  private triggerContinuousPhaser(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    startFreq: number,
    endFreq: number,
    peakGain: number
  ): void {
    if (!this.masterGain) return
    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    osc1.type = 'sawtooth'
    osc2.type = 'triangle'
    osc1.frequency.setValueAtTime(startFreq, startTime)
    osc1.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration)
    osc2.frequency.setValueAtTime(startFreq * 1.502, startTime)
    osc2.frequency.exponentialRampToValueAtTime(endFreq * 1.498, startTime + duration)

    // Subtle phaser harmonic shimmer via LFO
    lfo.frequency.value = 34
    lfoGain.gain.value = 42
    lfo.connect(lfoGain)
    lfoGain.connect(osc1.frequency)

    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(startFreq * 1.25, startTime)
    filter.frequency.linearRampToValueAtTime(endFreq * 1.35, startTime + duration)
    filter.Q.value = 3.0

    gain.gain.setValueAtTime(0.001, startTime)
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.045)
    gain.gain.setValueAtTime(peakGain * 0.88, startTime + duration - 0.1)
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

    osc1.connect(filter)
    osc2.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    osc1.start(startTime)
    osc2.start(startTime)
    lfo.start(startTime)
    osc1.stop(startTime + duration + 0.02)
    osc2.stop(startTime + duration + 0.02)
    lfo.stop(startTime + duration + 0.02)
  }

  /** Deep punchy bass thump with white noise burst for photon/quantum/tricobalt torpedoes */
  public playTorpedoLaunch(vfx: AttackVfxType, delaySec = 0): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime + delaySec

    const count =
      vfx === 'micro_torpedo_swarm'
        ? 5
        : vfx === 'quantum_torpedo'
          ? 3
          : vfx === 'photon_torpedo'
            ? 2
            : 1

    const spacing = vfx === 'micro_torpedo_swarm' ? 0.065 : 0.11

    for (let i = 0; i < count; i++) {
      const t = now + i * spacing

      // Bass thump oscillator
      const bass = ctx.createOscillator()
      const bassGain = ctx.createGain()
      bass.type = 'sine'
      const startPitch =
        vfx === 'tricobalt_torpedo'
          ? 140
          : vfx === 'quantum_torpedo' || vfx === 'transphasic_torpedo'
            ? 230
            : 185
      bass.frequency.setValueAtTime(startPitch, t)
      bass.frequency.exponentialRampToValueAtTime(36, t + (vfx === 'tricobalt_torpedo' ? 0.42 : 0.24))

      bassGain.gain.setValueAtTime(0.001, t)
      bassGain.gain.linearRampToValueAtTime(count > 2 ? 0.24 : 0.38, t + 0.015)
      bassGain.gain.exponentialRampToValueAtTime(0.001, t + (vfx === 'tricobalt_torpedo' ? 0.44 : 0.26))

      bass.connect(bassGain)
      bassGain.connect(this.masterGain)
      bass.start(t)
      bass.stop(t + 0.46)

      // White noise launch burst
      const noise = ctx.createBufferSource()
      noise.buffer = this.getNoiseBuffer(ctx)
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(
        vfx === 'quantum_torpedo' || vfx === 'transphasic_torpedo' ? 1450 : 760,
        t
      )
      filter.frequency.exponentialRampToValueAtTime(220, t + 0.22)
      filter.Q.value = 1.3

      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.001, t)
      nGain.gain.linearRampToValueAtTime(count > 2 ? 0.16 : 0.26, t + 0.012)
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24)

      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(this.masterGain)
      noise.start(t)
      noise.stop(t + 0.26)
    }
  }

  /** Electric crackle hum for shield impacts */
  public playShieldImpact(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    // Harmonic crackle tone
    const carrier = ctx.createOscillator()
    const mod = ctx.createOscillator()
    const modGain = ctx.createGain()
    const gain = ctx.createGain()

    carrier.type = 'triangle'
    carrier.frequency.setValueAtTime(520, now)
    carrier.frequency.exponentialRampToValueAtTime(190, now + 0.34)

    mod.type = 'sawtooth'
    mod.frequency.setValueAtTime(92, now)
    modGain.gain.setValueAtTime(240, now)
    mod.connect(modGain)
    modGain.connect(carrier.frequency)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.26, now + 0.014)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36)

    carrier.connect(gain)
    gain.connect(this.masterGain)
    carrier.start(now)
    mod.start(now)
    carrier.stop(now + 0.38)
    mod.stop(now + 0.38)

    // High-frequency electric crackle noise
    const noise = ctx.createBufferSource()
    noise.buffer = this.getNoiseBuffer(ctx)
    const hp = ctx.createBiquadFilter()
    hp.type = 'bandpass'
    hp.frequency.setValueAtTime(2600, now)
    hp.Q.value = 3.2

    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.001, now)
    nGain.gain.linearRampToValueAtTime(0.22, now + 0.01)
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)

    noise.connect(hp)
    hp.connect(nGain)
    nGain.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + 0.24)
  }

  /** Hull impact & heavy detonation */
  public playHullImpact(isCrit = false, isHeavy = false): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const dur = isCrit || isHeavy ? 0.55 : 0.34

    const sub = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(isCrit ? 125 : 95, now)
    sub.frequency.exponentialRampToValueAtTime(28, now + dur)

    subGain.gain.setValueAtTime(0.001, now)
    subGain.gain.linearRampToValueAtTime(isCrit ? 0.48 : 0.32, now + 0.012)
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur)

    sub.connect(subGain)
    subGain.connect(this.masterGain)
    sub.start(now)
    sub.stop(now + dur + 0.02)

    const noise = ctx.createBufferSource()
    noise.buffer = this.getNoiseBuffer(ctx)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(isCrit ? 1800 : 1100, now)
    lp.frequency.exponentialRampToValueAtTime(140, now + dur)

    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.001, now)
    nGain.gain.linearRampToValueAtTime(isCrit ? 0.38 : 0.26, now + 0.015)
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur)

    noise.connect(lp)
    lp.connect(nGain)
    nGain.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + dur + 0.02)
  }

  /** Buff / tactical activation chime */
  public playBuff(vfx: AttackVfxType): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    if (vfx === 'cloak_roll') {
      // Star Trek-style phase cloak shimmer
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(980, now)
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.45)

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.22, now + 0.06)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48)

      osc.connect(gain)
      gain.connect(this.masterGain)
      osc.start(now)
      osc.stop(now + 0.5)
      return
    }

    const notes =
      vfx === 'saucer_separation'
        ? [392, 523.25, 659.25, 783.99]
        : vfx === 'overcharge'
          ? [330, 440, 660]
          : [440, 554.37, 659.25]

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.18, t + 0.018)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24)
      osc.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.25)
    })
  }

  public playMiss(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.22)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.12, now + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.25)
  }

  /** Subtle two-tone Starfleet bridge alert chime when either ship drops below 25% Hull */
  public playLowHullAlert(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const tones = [
      { f1: 620, f2: 740, start: 0, dur: 0.22 },
      { f1: 620, f2: 740, start: 0.3, dur: 0.26 },
    ]

    for (const tone of tones) {
      const t = now + tone.start
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(tone.f1, t)
      osc.frequency.linearRampToValueAtTime(tone.f2, t + tone.dur * 0.6)

      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.15, t + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.001, t + tone.dur)

      osc.connect(gain)
      gain.connect(this.masterGain)
      osc.start(t)
      osc.stop(t + tone.dur + 0.02)
    }
  }

  public playShipDestroyed(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.16
      const sub = ctx.createOscillator()
      const gain = ctx.createGain()
      sub.type = 'sawtooth'
      sub.frequency.setValueAtTime(110 - i * 18, t)
      sub.frequency.exponentialRampToValueAtTime(22, t + 0.65)

      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(420, t)

      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.32, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.68)

      sub.connect(lp)
      lp.connect(gain)
      gain.connect(this.masterGain)
      sub.start(t)
      sub.stop(t + 0.7)
    }

    const noise = ctx.createBufferSource()
    noise.buffer = this.getNoiseBuffer(ctx)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(1200, now)
    lp.frequency.exponentialRampToValueAtTime(90, now + 1.1)

    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.001, now)
    nGain.gain.linearRampToValueAtTime(0.42, now + 0.04)
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15)

    noise.connect(lp)
    lp.connect(nGain)
    nGain.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + 1.2)
  }

  public playVictory(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const notes = [392, 523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, idx) => {
      const t = now + idx * 0.11
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.18, t + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42)
      osc.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.44)
    })
  }

  public playDefeat(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const notes = [392, 349.23, 311.13, 261.63]
    notes.forEach((f, idx) => {
      const t = now + idx * 0.16
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.16, t + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48)
      osc.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.5)
    })
  }
}

export const soundEngine = new SoundEngine()
