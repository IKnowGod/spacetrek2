import { useEffect, useRef } from 'react'
import type { ActiveVfxEvent, ExplosionEvent2D } from '../types/game'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
  glow?: boolean
  shard?: boolean
  angle?: number
  spin?: number
}

interface Fireball {
  x: number
  y: number
  radius: number
  maxRadius: number
  life: number
  maxLife: number
  coreColor: string
  midColor: string
  outerColor: string
}

interface Shockwave {
  x: number
  y: number
  radius: number
  maxRadius: number
  life: number
  maxLife: number
  color: string
  lineWidth: number
  tilt?: number
}

interface WarpStreak {
  x: number
  y: number
  life: number
  maxLife: number
  color: string
  fromRight: boolean
  style: NonNullable<ExplosionEvent2D['warpStyle']>
}

interface PdcTracer {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
}

interface CombatEffectsCanvasProps {
  activeVfx: ActiveVfxEvent | null
  explosions: ExplosionEvent2D[]
  livePlayerUids?: string[]
  liveEnemyUids?: string[]
  getShipCenter: (uid: string) => { x: number; y: number } | null
}

function quadBezier(
  t: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number }
) {
  const mt = 1 - t
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  }
}

export function CombatEffectsCanvas({
  activeVfx,
  explosions,
  livePlayerUids = [],
  liveEnemyUids = [],
  getShipCenter,
}: CombatEffectsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const vfxRef = useRef<ActiveVfxEvent | null>(activeVfx)
  const getCenterRef = useRef(getShipCenter)
  const livePlayersRef = useRef<string[]>(livePlayerUids)
  const liveEnemiesRef = useRef<string[]>(liveEnemyUids)
  const particlesRef = useRef<Particle[]>([])
  const fireballsRef = useRef<Fireball[]>([])
  const shockwavesRef = useRef<Shockwave[]>([])
  const warpStreaksRef = useRef<WarpStreak[]>([])
  const pdcTracersRef = useRef<PdcTracer[]>([])
  const triggeredImpactsRef = useRef<Set<string>>(new Set())
  const seenExplosionsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    vfxRef.current = activeVfx
    if (activeVfx) triggeredImpactsRef.current.clear()
  }, [activeVfx])

  useEffect(() => {
    getCenterRef.current = getShipCenter
  }, [getShipCenter])

  useEffect(() => {
    livePlayersRef.current = livePlayerUids
  }, [livePlayerUids])

  useEffect(() => {
    liveEnemiesRef.current = liveEnemyUids
  }, [liveEnemyUids])

  // Trigger Cinema-Grade Multi-Stage Volumetric 2D Canvas Explosions & Faction Warp Portals!
  useEffect(() => {
    const triggerBlast = (
      x: number,
      y: number,
      intensity: ExplosionEvent2D['intensity'],
      color: string,
      warpStyle: NonNullable<ExplosionEvent2D['warpStyle']> = 'starfleet_streak'
    ) => {
      if (intensity === 'warp_in' || intensity === 'detach') {
        const portalColor =
          intensity === 'detach'
            ? '#fbbf24'
            : warpStyle === 'homeworld_window'
              ? '#fbbf24'
              : warpStyle === 'borg_conduit'
                ? '#4ade80'
                : warpStyle === 'decloak_ripple'
                  ? '#34d399'
                  : color || '#38bdf8'

        warpStreaksRef.current.push({
          x,
          y,
          life: 0,
          maxLife: warpStyle === 'homeworld_window' ? 920 : warpStyle === 'borg_conduit' ? 880 : 620,
          color: portalColor,
          fromRight: x > (canvasRef.current?.clientWidth ?? 1000) * 0.5,
          style: intensity === 'detach' ? 'starfleet_streak' : warpStyle,
        })

        if (warpStyle !== 'homeworld_window') {
          shockwavesRef.current.push({
            x,
            y,
            radius: 8,
            maxRadius: intensity === 'detach' ? 95 : 135,
            life: 0,
            maxLife: 480,
            color: portalColor,
            lineWidth: 4,
          })
        }
        for (let i = 0; i < 20; i++) {
          const a = Math.random() * Math.PI * 2
          const sp = 1.4 + Math.random() * 3.8
          particlesRef.current.push({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 0,
            maxLife: 360 + Math.random() * 240,
            size: 2.0 + Math.random() * 2,
            color: portalColor,
            glow: true,
          })
        }
        return
      }

      // Layered turbulent volumetric fireballs (white-hot -> gold -> roaring orange -> deep crimson)
      const fbCount = intensity === 'destroy' ? 8 : intensity === 'heavy' ? 3 : 1
      for (let i = 0; i < fbCount; i++) {
        fireballsRef.current.push({
          x: x + (Math.random() - 0.5) * (intensity === 'destroy' ? 68 : 18),
          y: y + (Math.random() - 0.5) * (intensity === 'destroy' ? 42 : 12),
          radius: 6,
          maxRadius: intensity === 'destroy' ? 88 - i * 5 : intensity === 'heavy' ? 48 : 26,
          life: -i * 48,
          maxLife: intensity === 'destroy' ? 880 + i * 95 : intensity === 'heavy' ? 460 : 280,
          coreColor: '#ffffff',
          midColor: i % 2 === 0 ? '#fef08a' : '#fb923c',
          outerColor: color === '#4ade80' ? '#16a34a' : '#dc2626',
        })
      }

      // Iconic Star Trek Praxis Equatorial Shockwave Rings!
      shockwavesRef.current.push({
        x,
        y,
        radius: 10,
        maxRadius: intensity === 'destroy' ? 235 : intensity === 'heavy' ? 110 : 58,
        life: 0,
        maxLife: intensity === 'destroy' ? 980 : 440,
        color: intensity === 'destroy' ? '#38bdf8' : color,
        lineWidth: intensity === 'destroy' ? 7.5 : 3.5,
      })
      if (intensity === 'destroy') {
        shockwavesRef.current.push({
          x,
          y,
          radius: 8,
          maxRadius: 190,
          life: -60,
          maxLife: 820,
          color: '#f97316',
          lineWidth: 8,
          tilt: 0.25,
        })
      }

      // Blazing tumbling hull debris shards & plasma ember sparks!
      const count = intensity === 'destroy' ? 120 : intensity === 'heavy' ? 36 : 16
      const palette =
        color === '#4ade80'
          ? ['#ffffff', '#bbf7d0', '#4ade80', '#16a34a']
          : ['#ffffff', '#fef08a', '#fb923c', '#ef4444', '#38bdf8']
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = (intensity === 'destroy' ? 2.4 : 1.4) + Math.random() * (intensity === 'destroy' ? 8.8 : 4.2)
        particlesRef.current.push({
          x: x + (Math.random() - 0.5) * 24,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          maxLife: (intensity === 'destroy' ? 760 : 320) + Math.random() * 780,
          size: (i % 3 === 0 ? 4.2 : 2.0) + Math.random() * 3.4,
          color: i % 3 === 0 ? '#cbd5e1' : palette[i % palette.length],
          glow: i % 3 !== 0,
          shard: i % 3 === 0,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.28,
        })
      }
    }

    for (const ex of explosions) {
      if (seenExplosionsRef.current.has(ex.id)) continue
      seenExplosionsRef.current.add(ex.id)
      const livePos = getCenterRef.current(ex.shipUid)
      const pos =
        livePos ?? (typeof ex.x === 'number' && typeof ex.y === 'number' ? { x: ex.x, y: ex.y } : null)
      if (!pos) continue
      triggerBlast(pos.x, pos.y, ex.intensity, ex.color, ex.warpStyle)
      if (ex.intensity === 'destroy') {
        // Staggered internal deck explosions leading into a blinding final Warp Core Breach!
        setTimeout(() => triggerBlast(pos.x + 28, pos.y - 14, 'heavy', '#f97316'), 160)
        setTimeout(() => triggerBlast(pos.x - 24, pos.y + 15, 'heavy', '#fbbf24'), 320)
        setTimeout(() => triggerBlast(pos.x, pos.y, 'destroy', '#38bdf8'), 460)
      }
    }
  }, [explosions])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let animId = 0
    let lastTime = performance.now()

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    const spawnSparks = (x: number, y: number, count: number, colors: string[], speedScale = 1) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = (1.2 + Math.random() * 3.8) * speedScale
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          maxLife: 240 + Math.random() * 340,
          size: 1.5 + Math.random() * 2.6,
          color: colors[i % colors.length],
          glow: true,
        })
      }
    }

    const spawnShockwave = (x: number, y: number, maxRadius: number, color: string, maxLife = 420, lineWidth = 3) => {
      shockwavesRef.current.push({ x, y, radius: 6, maxRadius, life: 0, maxLife, color, lineWidth })
    }

    const drawGlowBeam = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      outerColor: string,
      innerColor: string,
      widthOuter: number,
      alpha = 1
    ) => {
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.lineCap = 'round'
      ctx.strokeStyle = outerColor
      ctx.shadowColor = outerColor
      ctx.shadowBlur = 20
      ctx.lineWidth = widthOuter
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()

      ctx.strokeStyle = innerColor
      ctx.shadowBlur = 8
      ctx.lineWidth = Math.max(1.8, widthOuter * 0.34)
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()

      ctx.fillStyle = innerColor
      ctx.beginPath()
      ctx.arc(x1, y1, widthOuter * 0.65, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    const drawStarOrb = (x: number, y: number, radius: number, coreColor: string, haloColor: string, spikes = true) => {
      ctx.save()
      const grad = ctx.createRadialGradient(x, y, 0.5, x, y, radius * 2.8)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.28, coreColor)
      grad.addColorStop(0.65, haloColor)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(x, y, radius * 2.8, 0, Math.PI * 2)
      ctx.fill()

      if (spikes) {
        ctx.strokeStyle = '#ffffff'
        ctx.globalAlpha = 0.88
        ctx.lineWidth = 1.7
        ctx.beginPath()
        ctx.moveTo(x - radius * 2.3, y)
        ctx.lineTo(x + radius * 2.3, y)
        ctx.moveTo(x, y - radius * 2.3)
        ctx.lineTo(x, y + radius * 2.3)
        ctx.stroke()
      }
      ctx.restore()
    }

    const renderVfx = (vfx: ActiveVfxEvent, now: number) => {
      const progress = Math.max(0, Math.min(1, (now - vfx.startedAt) / vfx.durationMs))
      if (progress >= 1) return

      const origin = getCenterRef.current(vfx.attackerUid)
      if (!origin) return
      const targets = vfx.targetUids
        .map((id) => getCenterRef.current(id))
        .filter((p): p is { x: number; y: number } => Boolean(p))
      if (targets.length === 0) return

      const primary = { ...targets[0] }
      if (!vfx.hit) {
        primary.x += 58
        primary.y -= 52
      }

      const impactColors = vfx.shieldHit
        ? ['#e0f2fe', '#38bdf8', '#22d3ee', '#ffffff']
        : ['#ffffff', '#fef08a', '#fb923c', '#ef4444']

      // ==================== 8 DIFFERENTIATED MISSILE & TORPEDO ANIMATIONS ====================

      // 1. PHOTON TORPEDO: Classic Star Trek amber-orange star-flare orbs with warm glowing wake
      if (vfx.vfx === 'photon_torpedo') {
        for (let i = 0; i < 2; i++) {
          const lp = (progress - i * 0.14) / 0.62
          if (lp < 0 || lp > 1) continue
          const dest = targets[i % targets.length]
          const mid = { x: (origin.x + dest.x) * 0.5 + (i === 0 ? -24 : 24), y: (origin.y + dest.y) * 0.5 - 32 }
          const pt = quadBezier(lp, origin, mid, vfx.hit ? dest : primary)
          drawStarOrb(pt.x, pt.y, 9.5, '#fde047', 'rgba(249, 115, 22, 0.94)', true)
          if (Math.random() < 0.85) {
            particlesRef.current.push({
              x: pt.x, y: pt.y, vx: (Math.random() - 0.5), vy: (Math.random() - 0.5),
              life: 0, maxLife: 240, size: 2.8, color: '#fb923c', glow: true,
            })
          }
        }
        return
      }

      // 2. QUANTUM TORPEDO: Razor-sharp electric ice-blue spear-bolts with crackling cyan lightning arcs!
      if (vfx.vfx === 'quantum_torpedo') {
        for (let i = 0; i < 3; i++) {
          const lp = (progress - i * 0.11) / 0.52
          if (lp < 0 || lp > 1) continue
          const dest = vfx.hit ? targets[i % targets.length] : primary
          const mid = { x: (origin.x + dest.x) * 0.5 + (i - 1) * 32, y: (origin.y + dest.y) * 0.5 - 24 }
          const pt = quadBezier(lp, origin, mid, dest)
          const tail = quadBezier(Math.max(0, lp - 0.18), origin, mid, dest)
          // Electric cyan spear core
          drawGlowBeam(tail.x, tail.y, pt.x, pt.y, '#0ea5e9', '#ffffff', 6.5, 0.96)
          // Crackling diamond energy halo
          ctx.save()
          ctx.strokeStyle = '#a5f3fc'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(pt.x, pt.y - 12)
          ctx.lineTo(pt.x + 12, pt.y)
          ctx.lineTo(pt.x, pt.y + 12)
          ctx.lineTo(pt.x - 12, pt.y)
          ctx.closePath()
          ctx.stroke()
          ctx.restore()
        }
        return
      }

      // 3. TRICOBALT DEVASTATOR: Huge heavy teal-white subspace warhead with orbiting rings!
      if (vfx.vfx === 'tricobalt_torpedo') {
        const lp = Math.min(1, progress / 0.76)
        const dest = vfx.hit ? targets[0] : primary
        const mid = { x: (origin.x + dest.x) * 0.5, y: (origin.y + dest.y) * 0.5 - 48 }
        const pt = quadBezier(lp, origin, mid, dest)
        drawStarOrb(pt.x, pt.y, 14, '#ccfbf1', 'rgba(20, 184, 166, 0.96)', true)
        ctx.save()
        ctx.strokeStyle = '#5eead4'
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.ellipse(pt.x, pt.y, 22, 10, progress * 14, 0, Math.PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(pt.x, pt.y, 22, 10, -progress * 14 + 1.2, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
        if (Math.random() < 0.9) {
          particlesRef.current.push({
            x: pt.x + (Math.random() - 0.5) * 14, y: pt.y + (Math.random() - 0.5) * 14,
            vx: 0, vy: 0, life: 0, maxLife: 320, size: 3.4, color: '#2dd4bf', glow: true,
          })
        }
        return
      }

      // 4. TRANSPHASIC TORPEDO: Ghostly phase-blinking silver-violet missile leaving holographic afterimages!
      if (vfx.vfx === 'transphasic_torpedo') {
        const lp = Math.min(1, progress / 0.72)
        const dest = vfx.hit ? targets[0] : primary
        // Draw 4 ghostly phase-shift afterimages trailing behind!
        for (let g = 3; g >= 0; g--) {
          const gp = Math.max(0, lp - g * 0.065)
          const gx = origin.x + (dest.x - origin.x) * gp
          const gy = origin.y + (dest.y - origin.y) * gp
          ctx.save()
          ctx.globalAlpha = g === 0 ? 0.65 + 0.35 * Math.sin(progress * 42) : (4 - g) * 0.16
          drawStarOrb(gx, gy, 10 - g, '#e0f2fe', 'rgba(139, 92, 246, 0.88)', g === 0)
          ctx.restore()
        }
        return
      }

      // 5. MICRO-TORPEDO SWARM: 8 agile corkscrewing S-curve homing mini-missiles with smoky trails!
      if (vfx.vfx === 'micro_torpedo_swarm') {
        for (let i = 0; i < 8; i++) {
          const lp = (progress - i * 0.05) / 0.54
          if (lp < 0 || lp > 1) continue
          const dest = vfx.hit ? targets[i % targets.length] : primary
          const dx = dest.x - origin.x
          const dy = dest.y - origin.y
          const len = Math.hypot(dx, dy) || 1
          const nx = -dy / len
          const ny = dx / len
          // Corkscrew S-wave oscillation!
          const spiral = Math.sin(lp * 10 + i * 1.4) * (28 + (i % 3) * 14) * Math.sin(lp * Math.PI)
          const px = origin.x + dx * lp + nx * spiral
          const py = origin.y + dy * lp + ny * spiral
          const prevLp = Math.max(0, lp - 0.09)
          const prevSp = Math.sin(prevLp * 10 + i * 1.4) * (28 + (i % 3) * 14) * Math.sin(prevLp * Math.PI)
          const tx = origin.x + dx * prevLp + nx * prevSp
          const ty = origin.y + dy * prevLp + ny * prevSp

          drawGlowBeam(tx, ty, px, py, '#f97316', '#fef08a', 4.5, 0.92)
          drawStarOrb(px, py, 4.5, '#fef08a', 'rgba(239, 68, 68, 0.9)', false)
        }
        return
      }

      // 6. HEAVY PLASMA COMET: Roaring emerald-crimson molten fireball comet with huge blazing wake!
      if (vfx.vfx === 'plasma_torpedo') {
        const lp = Math.min(1, progress / 0.74)
        const dest = vfx.hit ? targets[0] : primary
        const mid = { x: (origin.x + dest.x) * 0.5, y: (origin.y + dest.y) * 0.5 - 38 }
        const pt = quadBezier(lp, origin, mid, dest)
        drawStarOrb(pt.x, pt.y, 13.5, '#fda4af', 'rgba(244, 63, 94, 0.96)', false)
        // Roaring outer green/orange plasma flame sheath
        for (let k = 0; k < 3; k++) {
          particlesRef.current.push({
            x: pt.x + (Math.random() - 0.5) * 14,
            y: pt.y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 1.5,
            vy: (Math.random() - 0.5) * 1.5,
            life: 0,
            maxLife: 290,
            size: 3.5 + Math.random() * 3,
            color: k === 0 ? '#fef08a' : k === 1 ? '#f43f5e' : '#34d399',
            glow: true,
          })
        }
        return
      }

      // 7. BOMBER BUNKER-BUSTER PAYLOAD: High-arcing twin golden-red guided heavy missiles with fin trails!
      if (vfx.vfx === 'bomber_payload') {
        for (let i = 0; i < 2; i++) {
          const lp = (progress - i * 0.12) / 0.65
          if (lp < 0 || lp > 1) continue
          const dest = vfx.hit ? targets[0] : primary
          const mid = { x: (origin.x + dest.x) * 0.5 + (i === 0 ? -18 : 18), y: Math.min(origin.y, dest.y) - 95 }
          const pt = quadBezier(lp, origin, mid, dest)
          const nextPt = quadBezier(Math.min(1, lp + 0.03), origin, mid, dest)
          const angle = Math.atan2(nextPt.y - pt.y, nextPt.x - pt.x)

          // Draw sleek physical guided torpedo fuselage!
          ctx.save()
          ctx.translate(pt.x, pt.y)
          ctx.rotate(angle)
          ctx.fillStyle = '#fef08a'
          ctx.strokeStyle = '#ef4444'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(14, 0)
          ctx.lineTo(-8, -5)
          ctx.lineTo(-12, 0)
          ctx.lineTo(-8, 5)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          ctx.restore()

          particlesRef.current.push({
            x: pt.x, y: pt.y, vx: (Math.random() - 0.5), vy: (Math.random() - 0.5),
            life: 0, maxLife: 340, size: 3.6, color: i === 0 ? '#f97316' : '#fbbf24', glow: true,
          })
        }
        return
      }

      // 8. GRAVIMETRIC VORTEX TORPEDO: Swirling toxic emerald-black gravity orb sucking sparks inward!
      if (vfx.vfx === 'gravimetric_torpedo') {
        const lp = Math.min(1, progress / 0.74)
        const dest = vfx.hit ? targets[0] : primary
        const pt = quadBezier(lp, origin, { x: (origin.x + dest.x) * 0.5, y: (origin.y + dest.y) * 0.5 - 30 }, dest)
        ctx.save()
        ctx.fillStyle = '#022c22'
        ctx.strokeStyle = '#4ade80'
        ctx.shadowColor = '#22c55e'
        ctx.shadowBlur = 18
        ctx.lineWidth = 3.2
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        // Swirling vortex arms
        for (let arm = 0; arm < 3; arm++) {
          const a = progress * 16 + (arm * Math.PI * 2) / 3
          ctx.beginPath()
          ctx.arc(pt.x, pt.y, 19, a, a + 1.1)
          ctx.strokeStyle = '#86efac'
          ctx.lineWidth = 2
          ctx.stroke()
        }
        ctx.restore()
        return
      }

      // ==================== CONTINUOUS BEAMS & ULTIMATES ====================
      if (
        vfx.vfx === 'phaser_array' ||
        vfx.vfx === 'wide_phaser' ||
        vfx.vfx === 'precision_lance' ||
        vfx.vfx === 'dual_phaser' ||
        vfx.vfx === 'regen_phaser' ||
        vfx.vfx === 'spiral_disruptor' ||
        vfx.vfx === 'polaron_beam' ||
        vfx.vfx === 'borg_cutting_beam' ||
        vfx.vfx === 'ult_picard_maneuver' ||
        vfx.vfx === 'ult_omega_barrage'
      ) {
        const beamIn = Math.min(1, progress / 0.16)
        const beamAlpha = progress > 0.8 ? Math.max(0, (1 - progress) / 0.2) : 1
        const sweepT = Math.max(0, Math.min(1, (progress - 0.14) / 0.68))

        const outerColor =
          vfx.vfx === 'borg_cutting_beam'
            ? '#22c55e'
            : vfx.vfx === 'polaron_beam'
              ? '#818cf8'
              : vfx.vfx === 'spiral_disruptor'
                ? '#facc15'
                : vfx.vfx === 'precision_lance' || vfx.vfx === 'ult_picard_maneuver'
                  ? '#38bdf8'
                  : vfx.vfx === 'regen_phaser'
                    ? '#2dd4bf'
                    : vfx.vfx === 'wide_phaser' || vfx.vfx === 'ult_omega_barrage'
                      ? '#f97316'
                      : '#f59e0b'
        const innerColor = vfx.vfx === 'borg_cutting_beam' ? '#dcfce7' : '#fef9c3'
        const thickness = vfx.vfx.startsWith('ult_') ? 13 : vfx.vfx === 'wide_phaser' || vfx.vfx === 'borg_cutting_beam' ? 10 : 7.5

        targets.forEach((tPos, idx) => {
          const dest = idx === 0 && !vfx.hit ? primary : tPos
          const sweepX = dest.x + (sweepT - 0.5) * 42
          const sweepY = dest.y + (sweepT - 0.5) * -20
          const tipX = origin.x + (sweepX - origin.x) * beamIn
          const tipY = origin.y + (sweepY - origin.y) * beamIn

          if (vfx.vfx === 'ult_picard_maneuver' && idx === 0) {
            const ghostX = origin.x + 115
            const ghostY = origin.y - 78
            drawGlowBeam(origin.x, origin.y, ghostX, ghostY, '#38bdf8', '#ffffff', 3.5, beamAlpha * 0.7)
            drawStarOrb(ghostX, ghostY, 9, '#a5f3fc', 'rgba(34,211,238,0.8)', true)
            drawGlowBeam(ghostX, ghostY, tipX, tipY, '#38bdf8', '#ffffff', 11, beamAlpha)
          }

          drawGlowBeam(origin.x, origin.y, tipX, tipY, outerColor, innerColor, idx === 0 ? thickness : thickness * 0.65, beamAlpha)

          if (vfx.hit && beamIn >= 0.98 && progress < 0.84 && Math.random() < 0.7) {
            spawnSparks(tipX, tipY, 2, impactColors, 0.9)
          }
        })
        return
      }

      // ==================== PULSE BOLTS / DISRUPTORS / FIGHTER STRAFE / ALPHA OVERLOAD ====================
      if (
        vfx.vfx === 'pulse_phaser' ||
        vfx.vfx === 'disruptor_bolts' ||
        vfx.vfx === 'fighter_strafe' ||
        vfx.vfx === 'ult_alpha_overload' ||
        vfx.vfx === 'ult_wing_scramble'
      ) {
        const bolts = vfx.vfx.startsWith('ult_') ? 10 : 5
        const isGreen = vfx.vfx === 'disruptor_bolts'
        for (let i = 0; i < bolts; i++) {
          const lp = (progress - i * 0.065) / 0.36
          if (lp < 0 || lp > 1) continue
          const dest = vfx.hit ? targets[i % targets.length] : primary
          const lane = (i % 2 === 0 ? -1 : 1) * 14
          const sx = origin.x + lane
          const sy = origin.y + lane * 0.5
          const hx = sx + (dest.x - sx) * lp
          const hy = sy + (dest.y - sy) * lp
          const tp = Math.max(0, lp - 0.25)
          const tx = sx + (dest.x - sx) * tp
          const ty = sy + (dest.y - sy) * tp
          drawGlowBeam(tx, ty, hx, hy, isGreen ? '#22c55e' : '#fb923c', '#ffffff', 6.5, 0.98)
        }
        return
      }

      // ==================== TACHYON / BORG ASSIMILATION / TEMPORAL RIFT ====================
      if (vfx.vfx === 'tachyon_drain' || vfx.vfx === 'borg_assimilation' || vfx.vfx === 'ult_temporal_rift') {
        const isBorg = vfx.vfx === 'borg_assimilation'
        const alpha = progress > 0.82 ? (1 - progress) / 0.18 : 1
        const reach = Math.min(1, progress / 0.2)
        targets.forEach((dest) => {
          const dx = dest.x - origin.x
          const dy = dest.y - origin.y
          const len = Math.hypot(dx, dy) || 1
          const nx = -dy / len
          const ny = dx / len
          ctx.save()
          ctx.globalAlpha = alpha
          for (let strand = 0; strand < 2; strand++) {
            ctx.beginPath()
            for (let s = 0; s <= 36; s++) {
              const f = (s / 36) * reach
              const wave = Math.sin(f * 20 - progress * 24 + strand * Math.PI) * 11 * Math.sin(f * Math.PI)
              const px = origin.x + dx * f + nx * wave
              const py = origin.y + dy * f + ny * wave
              if (s === 0) ctx.moveTo(px, py)
              else ctx.lineTo(px, py)
            }
            ctx.strokeStyle = isBorg ? '#4ade80' : '#22d3ee'
            ctx.shadowColor = isBorg ? '#16a34a' : '#06b6d4'
            ctx.shadowBlur = 14
            ctx.lineWidth = strand === 0 ? 4.2 : 2.2
            ctx.stroke()
          }
          ctx.restore()
        })
        return
      }

      // ==================== MULTI-VECTOR / TRI-VECTOR ====================
      if (vfx.vfx === 'multi_vector_assault' || vfx.vfx === 'ult_trivector_warp') {
        const alpha = progress > 0.82 ? (1 - progress) / 0.18 : 1
        const flanks = [
          origin,
          { x: (origin.x + primary.x) * 0.5 - 88, y: (origin.y + primary.y) * 0.5 - 66 },
          { x: (origin.x + primary.x) * 0.5 + 88, y: (origin.y + primary.y) * 0.5 + 54 },
        ]
        targets.forEach((dest, ti) => {
          flanks.forEach((vec, vi) => {
            if (vi > 0 && ti === 0) drawStarOrb(vec.x, vec.y, 6, '#fda4af', 'rgba(244,63,94,0.8)', false)
            if (progress > 0.14 && progress < 0.88) {
              drawGlowBeam(vec.x, vec.y, dest.x, dest.y, vi === 0 ? '#f43f5e' : '#38bdf8', '#ffffff', ti === 0 ? 8 : 5, alpha)
            }
          })
        })
        return
      }

      // ==================== SENSOR LOCK / SELF BUFFS ====================
      if (vfx.vfx === 'sensor_lock') {
        drawGlowBeam(origin.x, origin.y, primary.x, primary.y, '#06b6d4', '#cffafe', 3, 0.7)
        return
      }

      const key = `buff-${vfx.id}`
      if (!triggeredImpactsRef.current.has(key)) {
        triggeredImpactsRef.current.add(key)
        const c = vfx.vfx === 'armor_boost' ? '#f59e0b' : vfx.vfx === 'overcharge' ? '#f97316' : '#22d3ee'
        spawnShockwave(origin.x, origin.y, 92, c, 520, 4)
        spawnSparks(origin.x, origin.y, 20, ['#ffffff', c], 0.95)
      }
    }

    let pdcCooldownMs = 450

    const spawnPdcBurst = (
      from: { x: number; y: number },
      toward: { x: number; y: number },
      color: string,
      rounds = 4
    ) => {
      const dx = toward.x - from.x
      const dy = toward.y - from.y
      const dist = Math.hypot(dx, dy) || 1
      const ux = dx / dist
      const uy = dy / dist
      for (let i = 0; i < rounds; i++) {
        const spread = (Math.random() - 0.5) * 0.24
        const cos = Math.cos(spread)
        const sin = Math.sin(spread)
        const rx = ux * cos - uy * sin
        const ry = ux * sin + uy * cos
        const speed = 7.5 + Math.random() * 4.5
        pdcTracersRef.current.push({
          x: from.x + (Math.random() - 0.5) * 28 + rx * i * 14,
          y: from.y + (Math.random() - 0.5) * 18 + ry * i * 14,
          vx: rx * speed,
          vy: ry * speed,
          life: -i * 38,
          maxLife: 240 + Math.random() * 190,
          color,
        })
      }
    }

    const frame = (now: number) => {
      const dt = Math.min(40, now - lastTime)
      lastTime = now
      ctx.clearRect(0, 0, width, height)

      // ===== AMBIENT & REACTIVE POINT-DEFENSE CANNON (PDC) FLAK TRACERS =====
      pdcCooldownMs -= dt
      if (pdcCooldownMs <= 0) {
        const pUids = livePlayersRef.current
        const eUids = liveEnemiesRef.current
        if (pUids.length > 0 && eUids.length > 0) {
          const fromPlayer = Math.random() < 0.5
          const shooterUid = fromPlayer
            ? pUids[Math.floor(Math.random() * pUids.length)]
            : eUids[Math.floor(Math.random() * eUids.length)]
          const targetUid = fromPlayer
            ? eUids[Math.floor(Math.random() * eUids.length)]
            : pUids[Math.floor(Math.random() * pUids.length)]
          const from = getCenterRef.current(shooterUid)
          const to = getCenterRef.current(targetUid)
          if (from && to) {
            spawnPdcBurst(from, to, fromPlayer ? '#67e8f9' : '#fbbf24', 4)
          }
        }
        // Faster reactive PDC defense fire whenever a torpedo or fighter attack is in flight!
        pdcCooldownMs = vfxRef.current ? 190 + Math.random() * 160 : 620 + Math.random() * 580
      }

      // Render PDC Flak Tracers + Mid-Space Flak Airbursts
      for (let i = pdcTracersRef.current.length - 1; i >= 0; i--) {
        const tr = pdcTracersRef.current[i]
        tr.life += dt
        if (tr.life < 0) continue
        if (tr.life >= tr.maxLife) {
          // Tiny bright flak airburst puff at end of PDC tracer!
          particlesRef.current.push({
            x: tr.x,
            y: tr.y,
            vx: (Math.random() - 0.5) * 0.8,
            vy: (Math.random() - 0.5) * 0.8,
            life: 0,
            maxLife: 150,
            size: 2.4,
            color: tr.color,
            glow: true,
          })
          pdcTracersRef.current.splice(i, 1)
          continue
        }
        const step = dt / 16.67
        const prevX = tr.x
        const prevY = tr.y
        tr.x += tr.vx * step
        tr.y += tr.vy * step
        const alpha = (1 - tr.life / tr.maxLife) * 0.72
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.strokeStyle = tr.color
        ctx.shadowColor = tr.color
        ctx.shadowBlur = 5
        ctx.lineWidth = 1.6
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(prevX - tr.vx * 1.4, prevY - tr.vy * 1.4)
        ctx.lineTo(tr.x, tr.y)
        ctx.stroke()
        ctx.restore()
      }

      if (vfxRef.current) renderVfx(vfxRef.current, now)

      // ===== 4 FACTION-SPECIFIC WARP ARRIVAL PORTALS =====
      for (let i = warpStreaksRef.current.length - 1; i >= 0; i--) {
        const ws = warpStreaksRef.current[i]
        ws.life += dt
        if (ws.life >= ws.maxLife) {
          warpStreaksRef.current.splice(i, 1)
          continue
        }
        const p = ws.life / ws.maxLife
        const openFactor = p < 0.25 ? p / 0.25 : p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1

        ctx.save()
        if (ws.style === 'homeworld_window') {
          // Iconic Homeworld Vertical Rectangular Hyperspace Window!
          const winW = 24 + openFactor * 16
          const winH = 128 * openFactor
          const wx = ws.x + (ws.fromRight ? 36 : -36)
          const wy = ws.y
          ctx.globalAlpha = openFactor * 0.92
          ctx.shadowColor = ws.color
          ctx.shadowBlur = 24

          // Glowing vertical hyperspace interior gradient
          const grad = ctx.createLinearGradient(wx - winW * 0.5, wy, wx + winW * 0.5, wy)
          grad.addColorStop(0, 'rgba(255,255,255,0.05)')
          grad.addColorStop(0.45, ws.color)
          grad.addColorStop(0.55, '#ffffff')
          grad.addColorStop(1, 'rgba(255,255,255,0.05)')
          ctx.fillStyle = grad
          ctx.fillRect(wx - winW * 0.5, wy - winH * 0.5, winW, winH)

          // Crisp rectangular Homeworld hyperspace portal frame & shimmering energy ribs!
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 2.4
          ctx.strokeRect(wx - winW * 0.5, wy - winH * 0.5, winW, winH)
          ctx.strokeStyle = ws.color
          ctx.lineWidth = 1.4
          for (let r = -3; r <= 3; r++) {
            const ry = wy + r * (winH * 0.13)
            ctx.beginPath()
            ctx.moveTo(wx - winW * 0.72, ry)
            ctx.lineTo(wx + winW * 0.72, ry)
            ctx.stroke()
          }
        } else if (ws.style === 'borg_conduit') {
          // Spinning Emerald Hexagonal Borg Transwarp Conduit Vortex!
          const radius = 74 * openFactor
          ctx.translate(ws.x, ws.y)
          ctx.rotate(p * 4.5)
          ctx.globalAlpha = openFactor * 0.9
          ctx.strokeStyle = '#4ade80'
          ctx.shadowColor = '#22c55e'
          ctx.shadowBlur = 22
          for (let ring = 0; ring < 3; ring++) {
            const rr = radius * (1 - ring * 0.28)
            ctx.lineWidth = 3 - ring * 0.7
            ctx.beginPath()
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2
              const px = Math.cos(a) * rr
              const py = Math.sin(a) * rr * 0.72
              if (k === 0) ctx.moveTo(px, py)
              else ctx.lineTo(px, py)
            }
            ctx.closePath()
            ctx.stroke()
          }
        } else if (ws.style === 'decloak_ripple') {
          // Klingon / Romulan Shimmering Tactical Decloak Refraction Waves!
          const r = 18 + p * 98
          ctx.globalAlpha = (1 - p) * 0.85
          ctx.strokeStyle = ws.color
          ctx.shadowColor = ws.color
          ctx.shadowBlur = 16
          ctx.lineWidth = 2.5
          ctx.setLineDash([8, 6])
          ctx.beginPath()
          ctx.ellipse(ws.x, ws.y, r, r * 0.62, -0.22, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
        } else {
          // Classic Starfleet Blue-White Warp Streak & Flash!
          const len = (1 - p) * 260
          const dir = ws.fromRight ? 1 : -1
          ctx.globalAlpha = 1 - p
          drawGlowBeam(
            ws.x + dir * len * 0.88,
            ws.y - dir * len * 0.44,
            ws.x,
            ws.y,
            ws.color,
            '#ffffff',
            12 * (1 - p * 0.5),
            1 - p
          )
        }
        ctx.restore()
      }

      // Volumetric Multi-Layer Fireballs
      for (let i = fireballsRef.current.length - 1; i >= 0; i--) {
        const fb = fireballsRef.current[i]
        fb.life += dt
        if (fb.life < 0) continue
        if (fb.life >= fb.maxLife) {
          fireballsRef.current.splice(i, 1)
          continue
        }
        const p = fb.life / fb.maxLife
        const eased = 1 - Math.pow(1 - p, 2.8)
        const r = 6 + eased * fb.maxRadius
        const alpha = Math.max(0, 1 - p * p)
        ctx.save()
        ctx.globalAlpha = alpha
        const grad = ctx.createRadialGradient(fb.x, fb.y, r * 0.08, fb.x, fb.y, r)
        grad.addColorStop(0, fb.coreColor)
        grad.addColorStop(0.32, fb.midColor)
        grad.addColorStop(0.7, fb.outerColor)
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(fb.x, fb.y, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Praxis Isometric Shockwave Rings
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const w = shockwavesRef.current[i]
        w.life += dt
        if (w.life < 0) continue
        if (w.life >= w.maxLife) {
          shockwavesRef.current.splice(i, 1)
          continue
        }
        const t = w.life / w.maxLife
        const eased = 1 - (1 - t) * (1 - t)
        w.radius = 6 + (w.maxRadius - 6) * eased
        ctx.save()
        ctx.globalAlpha = Math.max(0, 1 - t)
        ctx.strokeStyle = w.color
        ctx.shadowColor = w.color
        ctx.shadowBlur = 16
        ctx.lineWidth = Math.max(1.2, w.lineWidth * (1 - t * 0.65))
        ctx.beginPath()
        ctx.ellipse(w.x, w.y, w.radius, w.radius * 0.56, w.tilt ?? -0.22, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      // Debris Shards & Glowing Sparks
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i]
        p.life += dt
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1)
          continue
        }
        const step = dt / 16.67
        p.x += p.vx * step
        p.y += p.vy * step
        p.vx *= 0.965
        p.vy *= 0.965
        const alpha = 1 - p.life / p.maxLife
        ctx.save()
        ctx.globalAlpha = Math.max(0, alpha)
        ctx.fillStyle = p.color
        if (p.glow) {
          ctx.shadowColor = p.color
          ctx.shadowBlur = 9
        }
        if (p.shard) {
          p.angle = (p.angle ?? 0) + (p.spin ?? 0.1)
          ctx.translate(p.x, p.y)
          ctx.rotate(p.angle)
          ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size)
        } else {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      animId = requestAnimationFrame(frame)
    }

    animId = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      aria-hidden="true"
    />
  )
}
