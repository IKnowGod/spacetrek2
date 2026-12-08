import type { AttackVfxType, FactionWarpStyle } from '../types/game'

/**
 * High-impact, zero-dependency Web Audio SFX synthesizer inspired by 16-bit Final Fantasy
 * arcade-symphonic punch & classic Star Trek bridge/weapon audio.
 * Uses a master DynamicsCompressorNode for rich, loud, distortion-free SFX with zero noisy music.
 */
class SoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private compressor: DynamicsCompressorNode | null = null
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

      this.compressor = this.ctx.createDynamicsCompressor()
      this.compressor.threshold.value = -14
      this.compressor.knee.value = 18
      this.compressor.ratio.value = 6
      this.compressor.attack.value = 0.004
      this.compressor.release.value = 0.14

      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.56

      this.masterGain.connect(this.compressor)
      this.compressor.connect(this.ctx.destination)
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
    const length = ctx.sampleRate * 1.6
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
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.56, this.ctx.currentTime, 0.02)
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted)
    return this.muted
  }

  /** Crisp 16-bit Final Fantasy-style crystal menu chime */
  public playUiClick(pitch = 880): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const gain = ctx.createGain()
    osc1.type = 'triangle'
    osc2.type = 'square'
    osc1.frequency.setValueAtTime(pitch, now)
    osc1.frequency.exponentialRampToValueAtTime(pitch * 1.33, now + 0.045)
    osc2.frequency.setValueAtTime(pitch * 2, now)
    osc2.frequency.exponentialRampToValueAtTime(pitch * 2.5, now + 0.045)

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 3400

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.16, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)

    osc1.connect(lp)
    osc2.connect(lp)
    lp.connect(gain)
    gain.connect(this.masterGain)
    osc1.start(now)
    osc2.start(now)
    osc1.stop(now + 0.08)
    osc2.stop(now + 0.08)
  }

  public playPowerShift(stance: 'weapons' | 'shields' | 'impulse'): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const notes =
      stance === 'weapons'
        ? [440, 554.37, 659.25]
        : stance === 'shields'
          ? [523.25, 659.25, 783.99]
          : [587.33, 783.99, 1046.5]
    notes.forEach((f, i) => {
      const t = now + i * 0.032
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.14, t + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
      osc.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.11)
    })
  }

  /** Rapid-fire Point-Defense Cannon (PDC) staccato flak rattle */
  public playPdcBurst(rounds = 5): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    for (let i = 0; i < rounds; i++) {
      const t = now + i * 0.045
      const noise = ctx.createBufferSource()
      noise.buffer = this.getNoiseBuffer(ctx)
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(2200 + (i % 2) * 350, t)
      bp.Q.value = 3.2

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.11, t + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.034)

      noise.connect(bp)
      bp.connect(gain)
      gain.connect(this.masterGain)
      noise.start(t)
      noise.stop(t + 0.038)
    }
  }

  /** Heavy mechanical docking clamp release + thruster spool-up for Corvette Undocking! */
  public playCorvetteUndock(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    // 1. Metallic magnetic clamp release CLUNK!
    const clunk = ctx.createOscillator()
    const clunkGain = ctx.createGain()
    clunk.type = 'square'
    clunk.frequency.setValueAtTime(190, now)
    clunk.frequency.exponentialRampToValueAtTime(48, now + 0.14)
    clunkGain.gain.setValueAtTime(0.001, now)
    clunkGain.gain.linearRampToValueAtTime(0.32, now + 0.008)
    clunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    clunk.connect(clunkGain)
    clunkGain.connect(this.masterGain)
    clunk.start(now)
    clunk.stop(now + 0.17)

    // 2. Pressurized bay vent hiss + ascending heroic 16-bit launch arpeggio!
    const hiss = ctx.createBufferSource()
    hiss.buffer = this.getNoiseBuffer(ctx)
    const hp = ctx.createBiquadFilter()
    hp.type = 'bandpass'
    hp.frequency.setValueAtTime(1800, now + 0.08)
    hp.frequency.exponentialRampToValueAtTime(620, now + 0.42)
    const hGain = ctx.createGain()
    hGain.gain.setValueAtTime(0.001, now + 0.08)
    hGain.gain.linearRampToValueAtTime(0.18, now + 0.12)
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45)
    hiss.connect(hp)
    hp.connect(hGain)
    hGain.connect(this.masterGain)
    hiss.start(now + 0.08)
    hiss.stop(now + 0.48)

    const launchNotes = [392, 523.25, 659.25, 783.99, 1046.5]
    launchNotes.forEach((f, idx) => {
      const t = now + 0.15 + idx * 0.055
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle'
      osc.frequency.setValueAtTime(f, t)
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 2600
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
      osc.connect(lp)
      lp.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.3)
    })
  }

  /** Faction-distinct Warp SFX: Starfleet Doppler, Homeworld Hyperspace Chime, Decloak Shimmer, Borg Conduit! */
  public playFactionWarp(style: FactionWarpStyle = 'starfleet_streak', entering = true): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    if (style === 'homeworld_window') {
      // Iconic Homeworld resonant vertical hyperspace window brass chord + shimmer!
      const chord = [130.81, 196.0, 293.66, 392.0]
      chord.forEach((f, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = idx < 2 ? 'sawtooth' : 'triangle'
        osc.frequency.setValueAtTime(f * 0.94, now)
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.22)
        const lp = ctx.createBiquadFilter()
        lp.type = 'lowpass'
        lp.frequency.setValueAtTime(600, now)
        lp.frequency.exponentialRampToValueAtTime(2100, now + 0.25)
        lp.frequency.exponentialRampToValueAtTime(420, now + 0.72)

        gain.gain.setValueAtTime(0.001, now)
        gain.gain.linearRampToValueAtTime(0.14, now + 0.1)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75)

        osc.connect(lp)
        lp.connect(gain)
        gain.connect(this.masterGain!)
        osc.start(now)
        osc.stop(now + 0.78)
      })
      return
    }

    if (style === 'decloak_ripple') {
      // Klingon/Romulan eerie FM phase-shimmer decloak!
      const carrier = ctx.createOscillator()
      const mod = ctx.createOscillator()
      const modGain = ctx.createGain()
      const gain = ctx.createGain()
      carrier.type = 'sine'
      carrier.frequency.setValueAtTime(280, now)
      carrier.frequency.exponentialRampToValueAtTime(840, now + 0.52)
      mod.frequency.setValueAtTime(36, now)
      modGain.gain.setValueAtTime(160, now)
      mod.connect(modGain)
      modGain.connect(carrier.frequency)

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.24, now + 0.14)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56)
      carrier.connect(gain)
      gain.connect(this.masterGain)
      carrier.start(now)
      mod.start(now)
      carrier.stop(now + 0.58)
      mod.stop(now + 0.58)
      return
    }

    if (style === 'borg_conduit') {
      // Menacing sub-bass green Borg Transwarp aperture roar
      const sub = ctx.createOscillator()
      const buzz = ctx.createOscillator()
      const gain = ctx.createGain()
      sub.type = 'sine'
      buzz.type = 'sawtooth'
      sub.frequency.setValueAtTime(62, now)
      sub.frequency.linearRampToValueAtTime(42, now + 0.65)
      buzz.frequency.setValueAtTime(124, now)
      buzz.frequency.linearRampToValueAtTime(86, now + 0.65)

      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(380, now)
      bp.Q.value = 3.2

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.28, now + 0.08)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68)

      sub.connect(gain)
      buzz.connect(bp)
      bp.connect(gain)
      gain.connect(this.masterGain)
      sub.start(now)
      buzz.start(now)
      sub.stop(now + 0.7)
      buzz.stop(now + 0.7)
      return
    }

    // Classic Starfleet Doppler Warp Snap + Sub-Bass Boom
    const osc = ctx.createOscillator()
    const sub = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    sub.type = 'sine'
    const lp = ctx.createBiquadFilter()
    lp.type = 'bandpass'
    lp.Q.value = 2.0

    if (entering) {
      osc.frequency.setValueAtTime(1380, now)
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.44)
      sub.frequency.setValueAtTime(160, now)
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.44)
      lp.frequency.setValueAtTime(2400, now)
      lp.frequency.exponentialRampToValueAtTime(180, now + 0.44)
    } else {
      osc.frequency.setValueAtTime(85, now)
      osc.frequency.exponentialRampToValueAtTime(1560, now + 0.48)
      sub.frequency.setValueAtTime(55, now)
      sub.frequency.exponentialRampToValueAtTime(140, now + 0.48)
      lp.frequency.setValueAtTime(220, now)
      lp.frequency.exponentialRampToValueAtTime(2800, now + 0.48)
    }

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.32, now + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52)

    osc.connect(lp)
    lp.connect(gain)
    sub.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    sub.start(now)
    osc.stop(now + 0.54)
    sub.stop(now + 0.54)
  }

  public playWarpJump(entering = true): void {
    this.playFactionWarp('starfleet_streak', entering)
  }

  /** Heroic 16-bit Final Fantasy Limit Break / Overdrive Ultimate Fanfare! */
  public playUltimate(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
    chord.forEach((f, idx) => {
      const t = now + idx * 0.048
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'square'
      osc.frequency.setValueAtTime(f * 0.9, t)
      osc.frequency.exponentialRampToValueAtTime(f, t + 0.09)

      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(2800, t)

      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.18, t + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52)

      osc.connect(lp)
      lp.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.55)
    })
  }

  /** Dramatic resonant glass-shatter collapse on SHIELD BREAK */
  public playShieldBreak(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const sub = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    sub.type = 'sine'
    osc.frequency.setValueAtTime(1320, now)
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.48)
    sub.frequency.setValueAtTime(140, now)
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.45)

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1600, now)
    bp.frequency.exponentialRampToValueAtTime(200, now + 0.48)
    bp.Q.value = 2.4

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.38, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5)

    osc.connect(bp)
    bp.connect(gain)
    sub.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    sub.start(now)
    osc.stop(now + 0.52)
    sub.stop(now + 0.52)
  }

  /** Final Fantasy-style crystal level-up / repair chime */
  public playUpgradeInstall(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]
    notes.forEach((f, i) => {
      const t = now + i * 0.055
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = i % 2 === 0 ? 'triangle' : 'square'
      osc.frequency.setValueAtTime(f, t)
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 3200
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.18, t + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
      osc.connect(lp)
      lp.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.3)
    })
  }

  public playPhaser(vfx: AttackVfxType): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    if (vfx === 'pulse_phaser' || vfx === 'disruptor_bolts') {
      const baseFreq = vfx === 'disruptor_bolts' ? 960 : 1480
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.088
        this.triggerPulseBolt(ctx, t, baseFreq - i * 45, 0.095)
      }
      return
    }

    if (vfx === 'borg_cutting_beam' || vfx === 'borg_assimilation') {
      this.triggerContinuousPhaser(ctx, now, 0.72, 420, 290, 0.32)
      this.triggerContinuousPhaser(ctx, now + 0.04, 0.66, 845, 590, 0.2)
      return
    }

    if (vfx === 'fighter_strafe' || vfx === 'ult_wing_scramble') {
      const swoop = ctx.createOscillator()
      const swoopGain = ctx.createGain()
      swoop.type = 'sawtooth'
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(240, now)
      filter.frequency.exponentialRampToValueAtTime(1120, now + 0.35)
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.75)

      swoop.frequency.setValueAtTime(160, now)
      swoop.frequency.exponentialRampToValueAtTime(460, now + 0.35)
      swoop.frequency.exponentialRampToValueAtTime(120, now + 0.75)

      swoopGain.gain.setValueAtTime(0.001, now)
      swoopGain.gain.linearRampToValueAtTime(0.22, now + 0.22)
      swoopGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78)

      swoop.connect(filter)
      filter.connect(swoopGain)
      swoopGain.connect(this.masterGain)
      swoop.start(now)
      swoop.stop(now + 0.8)

      for (let i = 0; i < 5; i++) {
        this.triggerPulseBolt(ctx, now + 0.18 + i * 0.072, 1720 + (i % 2) * 190, 0.065)
      }
      return
    }

    if (vfx === 'multi_vector_assault' || vfx === 'ult_trivector_warp') {
      this.triggerContinuousPhaser(ctx, now, 0.62, 1280, 960, 0.28)
      this.triggerContinuousPhaser(ctx, now + 0.07, 0.56, 1560, 1180, 0.18)
      this.playTorpedoLaunch('quantum_torpedo', 0.2)
      return
    }

    if (vfx === 'tachyon_drain' || vfx === 'ult_temporal_rift') {
      this.triggerContinuousPhaser(ctx, now, 0.76, 680, 1920, 0.28)
      return
    }

    const baseStart =
      vfx === 'wide_phaser' || vfx === 'spiral_disruptor'
        ? 920
        : vfx === 'polaron_beam'
          ? 1140
          : vfx === 'precision_lance' || vfx === 'ult_picard_maneuver'
            ? 1720
            : 1320
    const baseEnd =
      vfx === 'wide_phaser' || vfx === 'spiral_disruptor'
        ? 640
        : vfx === 'precision_lance'
          ? 1240
          : 920
    const dur = vfx === 'wide_phaser' || vfx === 'ult_picard_maneuver' ? 0.72 : 0.6
    this.triggerContinuousPhaser(ctx, now, dur, baseStart, baseEnd, 0.3)
  }

  private triggerPulseBolt(ctx: AudioContext, startTime: number, freq: number, dur: number): void {
    if (!this.masterGain) return
    const osc = ctx.createOscillator()
    const sub = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sawtooth'
    sub.type = 'square'
    osc.frequency.setValueAtTime(freq, startTime)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.4, startTime + dur)
    sub.frequency.setValueAtTime(freq * 0.5, startTime)
    sub.frequency.exponentialRampToValueAtTime(freq * 0.22, startTime + dur)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq * 1.15, startTime)
    filter.Q.value = 2.2

    gain.gain.setValueAtTime(0.001, startTime)
    gain.gain.linearRampToValueAtTime(0.28, startTime + 0.008)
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
    osc2.type = 'square'
    osc1.frequency.setValueAtTime(startFreq, startTime)
    osc1.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration)
    osc2.frequency.setValueAtTime(startFreq * 1.502, startTime)
    osc2.frequency.exponentialRampToValueAtTime(endFreq * 1.498, startTime + duration)

    lfo.frequency.value = 36
    lfoGain.gain.value = 46
    lfo.connect(lfoGain)
    lfoGain.connect(osc1.frequency)

    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(startFreq * 1.25, startTime)
    filter.frequency.linearRampToValueAtTime(endFreq * 1.35, startTime + duration)
    filter.Q.value = 2.8

    gain.gain.setValueAtTime(0.001, startTime)
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.04)
    gain.gain.setValueAtTime(peakGain * 0.9, startTime + duration - 0.1)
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

  /** Heavy punchy 16-bit SNES bass thump + retro crunch for all 8 torpedo classes */
  public playTorpedoLaunch(vfx: AttackVfxType, delaySec = 0): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime + delaySec

    const count =
      vfx === 'micro_torpedo_swarm' || vfx === 'ult_wing_scramble'
        ? 6
        : vfx === 'quantum_torpedo' || vfx === 'ult_alpha_overload'
          ? 3
          : vfx === 'photon_torpedo' || vfx === 'bomber_payload' || vfx === 'ult_omega_barrage'
            ? 2
            : 1

    const spacing =
      vfx === 'micro_torpedo_swarm' || vfx === 'ult_wing_scramble'
        ? 0.058
        : vfx === 'bomber_payload'
          ? 0.13
          : 0.105

    for (let i = 0; i < count; i++) {
      const t = now + i * spacing

      const bass = ctx.createOscillator()
      const crunch = ctx.createOscillator()
      const bassGain = ctx.createGain()
      bass.type = vfx === 'gravimetric_torpedo' ? 'sawtooth' : 'sine'
      crunch.type = 'square'

      const startPitch =
        vfx === 'tricobalt_torpedo' || vfx === 'gravimetric_torpedo' || vfx === 'ult_omega_barrage'
          ? 145
          : vfx === 'quantum_torpedo' || vfx === 'transphasic_torpedo' || vfx === 'ult_alpha_overload'
            ? 260
            : vfx === 'bomber_payload'
              ? 180
              : 210
      const dur =
        vfx === 'tricobalt_torpedo' || vfx === 'gravimetric_torpedo' ? 0.46 : 0.28

      bass.frequency.setValueAtTime(startPitch, t)
      bass.frequency.exponentialRampToValueAtTime(32, t + dur)
      crunch.frequency.setValueAtTime(startPitch * 1.5, t)
      crunch.frequency.exponentialRampToValueAtTime(52, t + dur * 0.7)

      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(1400, t)
      lp.frequency.exponentialRampToValueAtTime(240, t + dur)

      bassGain.gain.setValueAtTime(0.001, t)
      bassGain.gain.linearRampToValueAtTime(count > 2 ? 0.26 : 0.42, t + 0.012)
      bassGain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02)

      bass.connect(bassGain)
      crunch.connect(lp)
      lp.connect(bassGain)
      bassGain.connect(this.masterGain)
      bass.start(t)
      crunch.start(t)
      bass.stop(t + dur + 0.04)
      crunch.stop(t + dur + 0.04)

      const noise = ctx.createBufferSource()
      noise.buffer = this.getNoiseBuffer(ctx)
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(
        vfx === 'quantum_torpedo' || vfx === 'transphasic_torpedo' ? 1600 : 880,
        t
      )
      filter.frequency.exponentialRampToValueAtTime(220, t + 0.24)
      filter.Q.value = 1.4

      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.001, t)
      nGain.gain.linearRampToValueAtTime(count > 2 ? 0.18 : 0.28, t + 0.01)
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26)

      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(this.masterGain)
      noise.start(t)
      noise.stop(t + 0.28)
    }
  }

  public playShieldImpact(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const carrier = ctx.createOscillator()
    const mod = ctx.createOscillator()
    const modGain = ctx.createGain()
    const gain = ctx.createGain()

    carrier.type = 'triangle'
    carrier.frequency.setValueAtTime(560, now)
    carrier.frequency.exponentialRampToValueAtTime(190, now + 0.34)

    mod.type = 'sawtooth'
    mod.frequency.setValueAtTime(98, now)
    modGain.gain.setValueAtTime(260, now)
    mod.connect(modGain)
    modGain.connect(carrier.frequency)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.28, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36)

    carrier.connect(gain)
    gain.connect(this.masterGain)
    carrier.start(now)
    mod.start(now)
    carrier.stop(now + 0.38)
    mod.stop(now + 0.38)

    const noise = ctx.createBufferSource()
    noise.buffer = this.getNoiseBuffer(ctx)
    const hp = ctx.createBiquadFilter()
    hp.type = 'bandpass'
    hp.frequency.setValueAtTime(2800, now)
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

  public playHullImpact(isCrit = false, isHeavy = false): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const dur = isCrit || isHeavy ? 0.62 : 0.38

    const sub = ctx.createOscillator()
    const crunch = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = 'sine'
    crunch.type = 'sawtooth'
    sub.frequency.setValueAtTime(isCrit ? 145 : 105, now)
    sub.frequency.exponentialRampToValueAtTime(26, now + dur)
    crunch.frequency.setValueAtTime(isCrit ? 220 : 150, now)
    crunch.frequency.exponentialRampToValueAtTime(36, now + dur * 0.8)

    const lpC = ctx.createBiquadFilter()
    lpC.type = 'lowpass'
    lpC.frequency.setValueAtTime(900, now)
    lpC.frequency.exponentialRampToValueAtTime(140, now + dur)

    subGain.gain.setValueAtTime(0.001, now)
    subGain.gain.linearRampToValueAtTime(isCrit ? 0.54 : 0.36, now + 0.01)
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur)

    sub.connect(subGain)
    crunch.connect(lpC)
    lpC.connect(subGain)
    subGain.connect(this.masterGain)
    sub.start(now)
    crunch.start(now)
    sub.stop(now + dur + 0.02)
    crunch.stop(now + dur + 0.02)

    const noise = ctx.createBufferSource()
    noise.buffer = this.getNoiseBuffer(ctx)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(isCrit ? 2200 : 1250, now)
    lp.frequency.exponentialRampToValueAtTime(140, now + dur)

    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.001, now)
    nGain.gain.linearRampToValueAtTime(isCrit ? 0.42 : 0.28, now + 0.012)
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur)

    noise.connect(lp)
    lp.connect(nGain)
    nGain.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + dur + 0.02)
  }

  public playBuff(vfx: AttackVfxType): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    if (vfx === 'corvette_detach') {
      this.playCorvetteUndock()
      return
    }

    if (vfx === 'cloak_roll') {
      this.playFactionWarp('decloak_ripple', false)
      return
    }

    const notes =
      vfx === 'launch_craft'
        ? [440, 587.33, 880, 1174.66]
        : vfx === 'overcharge'
          ? [330, 440, 659.25, 880]
          : [440, 554.37, 659.25, 880]

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.06
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = idx % 2 === 0 ? 'triangle' : 'square'
      osc.frequency.setValueAtTime(freq, t)
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 3000
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.2, t + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26)
      osc.connect(lp)
      lp.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.28)
    })
  }

  public playMiss(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(560, now)
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.22)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.16, now + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.25)
  }

  public playLowHullAlert(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const tones = [
      { f1: 620, f2: 760, start: 0, dur: 0.22 },
      { f1: 620, f2: 760, start: 0.28, dur: 0.26 },
    ]

    for (const tone of tones) {
      const t = now + tone.start
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(tone.f1, t)
      osc.frequency.linearRampToValueAtTime(tone.f2, t + tone.dur * 0.6)

      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.18, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, t + tone.dur)

      osc.connect(gain)
      gain.connect(this.masterGain)
      osc.start(t)
      osc.stop(t + tone.dur + 0.02)
    }
  }

  /** Massive multi-stage Warp Core Breach detonation SFX! */
  public playShipDestroyed(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.14
      const sub = ctx.createOscillator()
      const crunch = ctx.createOscillator()
      const gain = ctx.createGain()
      sub.type = 'sawtooth'
      crunch.type = 'square'
      sub.frequency.setValueAtTime(125 - i * 16, t)
      sub.frequency.exponentialRampToValueAtTime(22, t + 0.72)
      crunch.frequency.setValueAtTime(240 - i * 28, t)
      crunch.frequency.exponentialRampToValueAtTime(34, t + 0.55)

      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(580, t)

      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.38, t + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.74)

      sub.connect(lp)
      crunch.connect(lp)
      lp.connect(gain)
      gain.connect(this.masterGain)
      sub.start(t)
      crunch.start(t)
      sub.stop(t + 0.76)
      crunch.stop(t + 0.76)
    }

    const noise = ctx.createBufferSource()
    noise.buffer = this.getNoiseBuffer(ctx)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(1600, now)
    lp.frequency.exponentialRampToValueAtTime(85, now + 1.25)

    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.001, now)
    nGain.gain.linearRampToValueAtTime(0.5, now + 0.03)
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.28)

    noise.connect(lp)
    lp.connect(nGain)
    nGain.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + 1.32)
  }

  /** Iconic 16-bit Final Fantasy-inspired Victory Fanfare! */
  public playVictory(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    // Classic triumphant JRPG cadence: C-C-C-C — Ab — Bb — C — Bb — C!
    const fanfare = [
      { f: 523.25, t: 0.0, d: 0.1 },
      { f: 523.25, t: 0.11, d: 0.1 },
      { f: 523.25, t: 0.22, d: 0.1 },
      { f: 523.25, t: 0.33, d: 0.24 },
      { f: 415.3, t: 0.58, d: 0.24 },
      { f: 466.16, t: 0.83, d: 0.24 },
      { f: 523.25, t: 1.08, d: 0.15 },
      { f: 466.16, t: 1.24, d: 0.12 },
      { f: 523.25, t: 1.38, d: 0.55 },
    ]
    for (const n of fanfare) {
      const start = now + n.t
      const lead = ctx.createOscillator()
      const harm = ctx.createOscillator()
      const gain = ctx.createGain()
      lead.type = 'square'
      harm.type = 'triangle'
      lead.frequency.setValueAtTime(n.f, start)
      harm.frequency.setValueAtTime(n.f * 0.5, start)

      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 2600

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.18, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, start + n.d)

      lead.connect(lp)
      harm.connect(lp)
      lp.connect(gain)
      gain.connect(this.masterGain!)
      lead.start(start)
      harm.start(start)
      lead.stop(start + n.d + 0.02)
      harm.stop(start + n.d + 0.02)
    }
  }

  public playDefeat(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const notes = [392, 349.23, 311.13, 261.63, 196.0]
    notes.forEach((f, idx) => {
      const t = now + idx * 0.18
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.18, t + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5)
      osc.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(t)
      osc.stop(t + 0.52)
    })
  }
}

export const soundEngine = new SoundEngine()
