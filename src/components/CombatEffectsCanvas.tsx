import { useEffect, useRef } from 'react'
import type { ActiveVfxEvent } from '../types/game'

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
}

interface CombatEffectsCanvasProps {
  activeVfx: ActiveVfxEvent | null
  destroyTarget: 'player' | 'enemy' | null
  getShipCenter: (side: 'player' | 'enemy') => { x: number; y: number }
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
  destroyTarget,
  getShipCenter,
}: CombatEffectsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const vfxRef = useRef<ActiveVfxEvent | null>(activeVfx)
  const getCenterRef = useRef(getShipCenter)
  const particlesRef = useRef<Particle[]>([])
  const shockwavesRef = useRef<Shockwave[]>([])
  const triggeredImpactsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    vfxRef.current = activeVfx
    if (activeVfx) {
      triggeredImpactsRef.current.clear()
    }
  }, [activeVfx])

  useEffect(() => {
    getCenterRef.current = getShipCenter
  }, [getShipCenter])

  useEffect(() => {
    if (!destroyTarget) return
    const pos = getCenterRef.current(destroyTarget)
    const particles = particlesRef.current
    const shockwaves = shockwavesRef.current

    shockwaves.push(
      {
        x: pos.x,
        y: pos.y,
        radius: 10,
        maxRadius: 185,
        life: 0,
        maxLife: 880,
        color: '#38bdf8',
        lineWidth: 5,
      },
      {
        x: pos.x,
        y: pos.y,
        radius: 6,
        maxRadius: 145,
        life: 0,
        maxLife: 680,
        color: '#f97316',
        lineWidth: 6,
      }
    )

    const colors = ['#ffffff', '#fef08a', '#fb923c', '#ef4444', '#38bdf8', '#4ade80']
    for (let i = 0; i < 90; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 1.4 + Math.random() * 7.2
      particles.push({
        x: pos.x + (Math.random() - 0.5) * 26,
        y: pos.y + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 500 + Math.random() * 680,
        size: 1.8 + Math.random() * 4.4,
        color: colors[i % colors.length],
        glow: true,
      })
    }
  }, [destroyTarget])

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

    const spawnSparks = (
      x: number,
      y: number,
      count: number,
      colors: string[],
      speedScale = 1
    ) => {
      const arr = particlesRef.current
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = (1.1 + Math.random() * 3.9) * speedScale
        arr.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 240 + Math.random() * 360,
          size: 1.4 + Math.random() * 2.8,
          color: colors[i % colors.length],
          glow: true,
        })
      }
    }

    const spawnShockwave = (
      x: number,
      y: number,
      maxRadius: number,
      color: string,
      maxLife = 420,
      lineWidth = 3
    ) => {
      shockwavesRef.current.push({
        x,
        y,
        radius: 6,
        maxRadius,
        life: 0,
        maxLife,
        color,
        lineWidth,
      })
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

    const drawTorpedoOrb = (
      x: number,
      y: number,
      radius: number,
      coreColor: string,
      haloColor: string
    ) => {
      ctx.save()
      const grad = ctx.createRadialGradient(x, y, 0.5, x, y, radius * 2.6)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.28, coreColor)
      grad.addColorStop(0.65, haloColor)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(x, y, radius * 2.6, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = '#ffffff'
      ctx.globalAlpha = 0.85
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x - radius * 2.1, y)
      ctx.lineTo(x + radius * 2.1, y)
      ctx.moveTo(x, y - radius * 2.1)
      ctx.lineTo(x, y + radius * 2.1)
      ctx.stroke()
      ctx.restore()
    }

    const renderVfx = (vfx: ActiveVfxEvent, now: number) => {
      const elapsed = now - vfx.startedAt
      const progress = Math.max(0, Math.min(1, elapsed / vfx.durationMs))
      if (progress >= 1) return

      const originRaw = getCenterRef.current(vfx.attacker)
      const targetRaw = getCenterRef.current(vfx.target)

      const dirX = vfx.attacker === 'player' ? 1 : -1
      const dirY = vfx.attacker === 'player' ? -1 : 1
      const origin = { x: originRaw.x + dirX * 26, y: originRaw.y + dirY * 14 }
      const missOffset = vfx.hit ? { x: 0, y: 0 } : { x: dirX * 72, y: dirY * -68 }
      const target = {
        x: targetRaw.x + missOffset.x,
        y: targetRaw.y + missOffset.y,
      }

      const impactColors = vfx.shieldHit
        ? ['#e0f2fe', '#38bdf8', '#22d3ee', '#ffffff']
        : ['#ffffff', '#fef08a', '#fb923c', '#ef4444']

      // --- CONTINUOUS PHASERS, POLARON, SPIRAL DISRUPTOR, BORG CUTTING BEAM ---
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
        const sweepX = target.x + (sweepT - 0.5) * 48
        const sweepY = target.y + (sweepT - 0.5) * -24
        const tipX = origin.x + (sweepX - origin.x) * beamIn
        const tipY = origin.y + (sweepY - origin.y) * beamIn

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
        const innerColor =
          vfx.vfx === 'borg_cutting_beam'
            ? '#dcfce7'
            : vfx.vfx === 'polaron_beam'
              ? '#eef2ff'
              : vfx.vfx === 'precision_lance' || vfx.vfx === 'regen_phaser' || vfx.vfx === 'ult_picard_maneuver'
                ? '#f0fdfa'
                : '#fef3c7'
        const thickness =
          vfx.vfx === 'ult_omega_barrage'
            ? 14
            : vfx.vfx === 'borg_cutting_beam' || vfx.vfx === 'wide_phaser'
              ? 10.5
              : vfx.vfx === 'precision_lance'
                ? 5.5
                : 7.5

        // Picard Maneuver: warp-flash ghost vector firing dual converging beams!
        if (vfx.vfx === 'ult_picard_maneuver') {
          const ghostX = origin.x + dirX * 92
          const ghostY = origin.y + dirY * 46 - 48
          drawGlowBeam(origin.x, origin.y, ghostX, ghostY, '#38bdf8', '#ffffff', 3, beamAlpha * 0.65)
          drawTorpedoOrb(ghostX, ghostY, 8, '#a5f3fc', 'rgba(34, 211, 238, 0.7)')
          drawGlowBeam(ghostX, ghostY, tipX, tipY, '#38bdf8', '#ffffff', 10, beamAlpha)
          drawGlowBeam(origin.x, origin.y, tipX, tipY, '#f59e0b', '#fef3c7', 9, beamAlpha)
        } else if (vfx.vfx === 'dual_phaser' || vfx.vfx === 'wide_phaser' || vfx.vfx === 'ult_omega_barrage') {
          drawGlowBeam(origin.x - 14, origin.y - 10, tipX, tipY - 5, outerColor, innerColor, thickness * 0.78, beamAlpha)
          drawGlowBeam(origin.x + 14, origin.y + 10, tipX, tipY + 5, outerColor, innerColor, thickness * 0.78, beamAlpha)
          if (vfx.vfx === 'ult_omega_barrage' && progress > 0.22 && progress < 0.76) {
            const tp = (progress - 0.22) / 0.54
            drawTorpedoOrb(
              origin.x + (target.x - origin.x) * tp,
              origin.y + (target.y - origin.y) * tp,
              13,
              '#ccfbf1',
              'rgba(20, 184, 166, 0.95)'
            )
          }
        } else {
          drawGlowBeam(origin.x, origin.y, tipX, tipY, outerColor, innerColor, thickness, beamAlpha)
        }

        if (vfx.hit && beamIn >= 0.98 && progress < 0.84) {
          if (Math.random() < 0.8) {
            const sparkSet =
              vfx.vfx === 'borg_cutting_beam'
                ? ['#ffffff', '#4ade80', '#22c55e']
                : vfx.vfx === 'polaron_beam'
                  ? ['#ffffff', '#a5b4fc', '#818cf8']
                  : impactColors
            spawnSparks(tipX, tipY, 3, sparkSet, 0.9)
          }
          if (!triggeredImpactsRef.current.has('phaser-hit')) {
            triggeredImpactsRef.current.add('phaser-hit')
            spawnShockwave(
              tipX,
              tipY,
              vfx.vfx.startsWith('ult_') ? 115 : vfx.isCrit ? 82 : 56,
              vfx.vfx === 'borg_cutting_beam' ? '#4ade80' : vfx.shieldHit ? '#38bdf8' : '#fb923c',
              460,
              vfx.isCrit || vfx.vfx.startsWith('ult_') ? 4.5 : 2.8
            )
          }
          if (vfx.vfx === 'regen_phaser' && Math.random() < 0.45) {
            const leechT = Math.random()
            particlesRef.current.push({
              x: tipX + (origin.x - tipX) * leechT,
              y: tipY + (origin.y - tipY) * leechT,
              vx: (origin.x - tipX) * 0.025,
              vy: (origin.y - tipY) * 0.025,
              life: 0,
              maxLife: 320,
              size: 2.6,
              color: '#5eead4',
              glow: true,
            })
          }
        }
        return
      }

      // --- PULSE PHASER / KLINGON DISRUPTOR BOLTS / ALPHA OVERLOAD ULTIMATE ---
      if (
        vfx.vfx === 'pulse_phaser' ||
        vfx.vfx === 'disruptor_bolts' ||
        vfx.vfx === 'ult_alpha_overload'
      ) {
        const boltCount = vfx.vfx === 'ult_alpha_overload' ? 9 : 5
        const isGreen = vfx.vfx === 'disruptor_bolts'
        const boltOuter = isGreen ? '#22c55e' : '#fb923c'
        const boltInner = isGreen ? '#dcfce7' : '#fef9c3'

        for (let i = 0; i < boltCount; i++) {
          const startP = i * (vfx.vfx === 'ult_alpha_overload' ? 0.065 : 0.13)
          const localP = (progress - startP) / 0.34
          if (localP < 0 || localP > 1) continue

          const laneOffset = (i % 2 === 0 ? -1 : 1) * 12
          const sx = origin.x + laneOffset
          const sy = origin.y + laneOffset * 0.5
          const ex = target.x + Math.sin(i * 2.1) * 18
          const ey = target.y + Math.cos(i * 1.7) * 12

          const headX = sx + (ex - sx) * localP
          const headY = sy + (ey - sy) * localP
          const tailP = Math.max(0, localP - 0.24)
          const tailX = sx + (ex - sx) * tailP
          const tailY = sy + (ey - sy) * tailP

          drawGlowBeam(tailX, tailY, headX, headY, boltOuter, boltInner, 6.8, 0.98)

          const key = `pulse-${i}`
          if (vfx.hit && localP > 0.88 && !triggeredImpactsRef.current.has(key)) {
            triggeredImpactsRef.current.add(key)
            spawnSparks(ex, ey, 11, isGreen ? ['#ffffff', '#4ade80', '#22c55e'] : impactColors, 1.15)
            spawnShockwave(ex, ey, 40, isGreen ? '#4ade80' : vfx.shieldHit ? '#38bdf8' : '#fb923c', 280, 2.4)
          }
        }

        // Alpha Overload fires 3 simultaneous Quantum Torpedoes on top of the pulse bolts!
        if (vfx.vfx === 'ult_alpha_overload') {
          for (let q = 0; q < 3; q++) {
            const lp = (progress - 0.18 - q * 0.09) / 0.52
            if (lp < 0 || lp > 1) continue
            const mid = {
              x: (origin.x + target.x) * 0.5 + (q - 1) * 44,
              y: (origin.y + target.y) * 0.5 - 38,
            }
            const pt = quadBezier(lp, origin, mid, target)
            drawTorpedoOrb(pt.x, pt.y, 9.5, '#67e8f9', 'rgba(14, 165, 233, 0.95)')
            if (lp > 0.9 && !triggeredImpactsRef.current.has(`ult-q-${q}`)) {
              triggeredImpactsRef.current.add(`ult-q-${q}`)
              spawnShockwave(target.x, target.y, 98, '#38bdf8', 520, 4.5)
              spawnSparks(target.x, target.y, 26, ['#ffffff', '#67e8f9', '#fb923c'], 1.4)
            }
          }
        }
        return
      }

      // --- TACHYON DRAIN / BORG ASSIMILATION / TEMPORAL RIFT ULTIMATE ---
      if (
        vfx.vfx === 'tachyon_drain' ||
        vfx.vfx === 'borg_assimilation' ||
        vfx.vfx === 'ult_temporal_rift'
      ) {
        const isBorg = vfx.vfx === 'borg_assimilation'
        const isUlt = vfx.vfx === 'ult_temporal_rift'
        const alpha = progress > 0.82 ? (1 - progress) / 0.18 : 1
        const reach = Math.min(1, progress / 0.2)
        const dx = target.x - origin.x
        const dy = target.y - origin.y
        const len = Math.hypot(dx, dy) || 1
        const nx = -dy / len
        const ny = dx / len

        ctx.save()
        ctx.globalAlpha = alpha
        for (let strand = 0; strand < (isUlt ? 3 : 2); strand++) {
          ctx.beginPath()
          const steps = 42
          for (let s = 0; s <= steps; s++) {
            const frac = (s / steps) * reach
            const wave =
              Math.sin(frac * 22 - progress * 26 + strand * ((Math.PI * 2) / (isUlt ? 3 : 2))) *
              ((isUlt ? 16 : 10) * Math.sin(frac * Math.PI))
            const px = origin.x + dx * frac + nx * wave
            const py = origin.y + dy * frac + ny * wave
            if (s === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.strokeStyle = isBorg
            ? strand === 0
              ? '#22c55e'
              : '#86efac'
            : strand === 0
              ? '#22d3ee'
              : '#a5f3fc'
          ctx.shadowColor = isBorg ? '#16a34a' : '#06b6d4'
          ctx.shadowBlur = 16
          ctx.lineWidth = strand === 0 ? (isUlt ? 5.5 : 4) : 2.4
          ctx.stroke()
        }
        ctx.restore()

        if (vfx.hit && reach >= 0.98 && progress < 0.85) {
          if (Math.random() < 0.75) {
            particlesRef.current.push({
              x: target.x + (Math.random() - 0.5) * 20,
              y: target.y + (Math.random() - 0.5) * 20,
              vx: (origin.x - target.x) * 0.048 + (Math.random() - 0.5),
              vy: (origin.y - target.y) * 0.048 + (Math.random() - 0.5),
              life: 0,
              maxLife: 380,
              size: 2.8,
              color: isBorg ? '#4ade80' : '#67e8f9',
              glow: true,
            })
          }
          if (!triggeredImpactsRef.current.has('tachyon')) {
            triggeredImpactsRef.current.add('tachyon')
            spawnShockwave(target.x, target.y, isUlt ? 124 : 68, isBorg ? '#4ade80' : '#22d3ee', 520, isUlt ? 5 : 3)
          }
        }
        return
      }

      // --- TORPEDO SALVOS ---
      if (
        vfx.vfx === 'photon_torpedo' ||
        vfx.vfx === 'quantum_torpedo' ||
        vfx.vfx === 'tricobalt_torpedo' ||
        vfx.vfx === 'transphasic_torpedo' ||
        vfx.vfx === 'plasma_torpedo' ||
        vfx.vfx === 'micro_torpedo_swarm'
      ) {
        const count =
          vfx.vfx === 'micro_torpedo_swarm'
            ? 6
            : vfx.vfx === 'quantum_torpedo'
              ? 3
              : vfx.vfx === 'photon_torpedo'
                ? 2
                : 1

        const palette =
          vfx.vfx === 'quantum_torpedo'
            ? { core: '#67e8f9', halo: 'rgba(14, 165, 233, 0.85)', radius: 7.5 }
            : vfx.vfx === 'tricobalt_torpedo'
              ? { core: '#ccfbf1', halo: 'rgba(20, 184, 166, 0.92)', radius: 12.5 }
              : vfx.vfx === 'transphasic_torpedo'
                ? { core: '#e0f2fe', halo: 'rgba(56, 189, 248, 0.88)', radius: 9.5 }
                : vfx.vfx === 'plasma_torpedo'
                  ? { core: '#fda4af', halo: 'rgba(244, 63, 94, 0.9)', radius: 9.5 }
                  : {
                      core: '#fde047',
                      halo: 'rgba(249, 115, 22, 0.92)',
                      radius: vfx.vfx === 'micro_torpedo_swarm' ? 5.5 : 8.5,
                    }

        for (let i = 0; i < count; i++) {
          const stagger = count === 1 ? 0 : i * (vfx.vfx === 'micro_torpedo_swarm' ? 0.065 : 0.12)
          const travelWindow = count === 1 ? 0.72 : 0.56
          const localP = (progress - stagger) / travelWindow
          if (localP < 0 || localP > 1) continue

          const arcSide = (i % 2 === 0 ? 1 : -1) * (24 + i * 11)
          const mid = {
            x: (origin.x + target.x) * 0.5 + arcSide * 0.6,
            y: (origin.y + target.y) * 0.5 - Math.abs(arcSide) * 0.7 - 16,
          }
          const endPt = {
            x: target.x + (count > 1 ? Math.cos(i * 1.9) * 18 : 0),
            y: target.y + (count > 1 ? Math.sin(i * 1.9) * 12 : 0),
          }

          const pt = quadBezier(localP, origin, mid, endPt)

          if (vfx.vfx === 'transphasic_torpedo') {
            ctx.save()
            ctx.globalAlpha = 0.55 + 0.45 * Math.sin(localP * 32)
            drawTorpedoOrb(pt.x, pt.y, palette.radius, palette.core, palette.halo)
            ctx.restore()
          } else {
            drawTorpedoOrb(pt.x, pt.y, palette.radius, palette.core, palette.halo)
          }

          if (Math.random() < 0.85) {
            particlesRef.current.push({
              x: pt.x + (Math.random() - 0.5) * 4,
              y: pt.y + (Math.random() - 0.5) * 4,
              vx: (Math.random() - 0.5) * 0.8,
              vy: (Math.random() - 0.5) * 0.8,
              life: 0,
              maxLife: 240 + Math.random() * 140,
              size: 1.6 + Math.random() * 2.2,
              color: palette.core,
              glow: true,
            })
          }

          const key = `torp-${i}`
          if (vfx.hit && localP >= 0.92 && !triggeredImpactsRef.current.has(key)) {
            triggeredImpactsRef.current.add(key)
            const blastRadius =
              vfx.vfx === 'tricobalt_torpedo'
                ? 118
                : vfx.isCrit
                  ? 82
                  : vfx.vfx === 'micro_torpedo_swarm'
                    ? 42
                    : 64
            spawnShockwave(
              endPt.x,
              endPt.y,
              blastRadius,
              vfx.vfx === 'tricobalt_torpedo'
                ? '#5eead4'
                : vfx.shieldHit
                  ? '#38bdf8'
                  : palette.core,
              vfx.vfx === 'tricobalt_torpedo' ? 620 : 420,
              vfx.vfx === 'tricobalt_torpedo' ? 5 : 3.2
            )
            spawnSparks(
              endPt.x,
              endPt.y,
              vfx.vfx === 'tricobalt_torpedo' ? 38 : vfx.isCrit ? 26 : 16,
              vfx.shieldHit ? impactColors : ['#ffffff', palette.core, '#fb923c', '#ef4444'],
              vfx.vfx === 'tricobalt_torpedo' ? 1.55 : 1.15
            )
          }
        }
        return
      }

      // --- PEREGRINE FIGHTER WING & FULL WING SCRAMBLE ULTIMATE ---
      if (vfx.vfx === 'fighter_strike' || vfx.vfx === 'ult_wing_scramble') {
        const offsets = vfx.vfx === 'ult_wing_scramble' ? [-66, -40, -14, 14, 40, 66] : [-34, 0, 34]
        offsets.forEach((off, idx) => {
          const localP = Math.max(0, Math.min(1, (progress - idx * 0.04) / 0.85))
          if (localP <= 0 || localP >= 1) return

          const ctrl = {
            x: (origin.x + target.x) * 0.5 + off * 1.3,
            y: (origin.y + target.y) * 0.5 - 58 + off * 0.35,
          }
          const exitPt = {
            x: target.x + dirX * 95 + off,
            y: target.y + dirY * 65 - 35,
          }
          const pos = quadBezier(localP, origin, ctrl, exitPt)
          const nextPos = quadBezier(Math.min(1, localP + 0.02), origin, ctrl, exitPt)
          const angle = Math.atan2(nextPos.y - pos.y, nextPos.x - pos.x)

          particlesRef.current.push({
            x: pos.x,
            y: pos.y,
            vx: (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.4,
            life: 0,
            maxLife: 240,
            size: 1.8,
            color: '#38bdf8',
            glow: true,
          })

          ctx.save()
          ctx.translate(pos.x, pos.y)
          ctx.rotate(angle)
          ctx.fillStyle = '#e2e8f0'
          ctx.strokeStyle = '#38bdf8'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(10, 0)
          ctx.lineTo(-7, -6)
          ctx.lineTo(-4, 0)
          ctx.lineTo(-7, 6)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          ctx.restore()

          if (localP > 0.34 && localP < 0.7) {
            drawGlowBeam(pos.x, pos.y, target.x + off * 0.3, target.y, '#fb923c', '#fef9c3', 3.6, 0.9)
            const key = `fighter-${idx}`
            if (vfx.hit && !triggeredImpactsRef.current.has(key)) {
              triggeredImpactsRef.current.add(key)
              spawnSparks(target.x + off * 0.25, target.y, 12, impactColors, 1.1)
              spawnShockwave(target.x, target.y, 58, vfx.shieldHit ? '#38bdf8' : '#fb923c', 340, 2.6)
            }
          }
        })
        return
      }

      // --- MULTI-VECTOR ASSAULT & TRI-VECTOR WARP STRIKE ULTIMATE ---
      if (vfx.vfx === 'multi_vector_assault' || vfx.vfx === 'ult_trivector_warp') {
        const isUlt = vfx.vfx === 'ult_trivector_warp'
        const vectors = [
          { x: origin.x, y: origin.y },
          { x: (origin.x + target.x) * 0.5 - 92, y: (origin.y + target.y) * 0.5 - 68 },
          { x: (origin.x + target.x) * 0.5 + 92, y: (origin.y + target.y) * 0.5 + 56 },
        ]
        const alpha = progress > 0.82 ? (1 - progress) / 0.18 : 1
        vectors.forEach((vec, idx) => {
          if (idx > 0) {
            drawTorpedoOrb(vec.x, vec.y, isUlt ? 7 : 5, '#fda4af', 'rgba(244, 63, 94, 0.75)')
          }
          if (progress > 0.14 && progress < 0.88) {
            drawGlowBeam(
              vec.x,
              vec.y,
              target.x + (idx - 1) * 10,
              target.y + (idx - 1) * 6,
              idx === 0 ? '#f43f5e' : '#38bdf8',
              '#ffffff',
              isUlt ? 10 : idx === 0 ? 7.5 : 5.5,
              alpha
            )
          }
        })

        if (progress > 0.18 && progress < 0.72) {
          const tp = (progress - 0.18) / 0.54
          const tx = origin.x + (target.x - origin.x) * tp
          const ty = origin.y + (target.y - origin.y) * tp
          drawTorpedoOrb(tx, ty, isUlt ? 11 : 8.5, '#67e8f9', 'rgba(244, 63, 94, 0.9)')
        }

        if (vfx.hit && progress > 0.65 && !triggeredImpactsRef.current.has('mva')) {
          triggeredImpactsRef.current.add('mva')
          spawnShockwave(target.x, target.y, isUlt ? 140 : 112, '#f43f5e', 580, 5)
          spawnShockwave(target.x, target.y, isUlt ? 98 : 76, '#38bdf8', 440, 3.4)
          spawnSparks(target.x, target.y, isUlt ? 48 : 34, ['#ffffff', '#fda4af', '#38bdf8', '#fbbf24'], 1.55)
        }
        return
      }

      // --- SENSOR LOCK ---
      if (vfx.vfx === 'sensor_lock') {
        const alpha = progress > 0.8 ? (1 - progress) / 0.2 : 1
        drawGlowBeam(origin.x, origin.y, target.x, target.y, '#06b6d4', '#cffafe', 3, alpha * 0.7)
        ctx.save()
        ctx.globalAlpha = alpha
        const r = 68 - progress * 24
        ctx.strokeStyle = '#ef4444'
        ctx.lineWidth = 2
        ctx.setLineDash([10, 6])
        ctx.beginPath()
        ctx.arc(target.x, target.y, Math.max(26, r), progress * 4, progress * 4 + Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.restore()
        return
      }

      // --- SELF BUFFS ---
      const selfPos = originRaw
      const buffKey = `buff-${vfx.id}`
      if (!triggeredImpactsRef.current.has(buffKey)) {
        triggeredImpactsRef.current.add(buffKey)
        if (vfx.vfx === 'shield_boost') {
          spawnShockwave(selfPos.x, selfPos.y, 95, '#22d3ee', 560, 4)
          spawnSparks(selfPos.x, selfPos.y, 20, ['#e0f2fe', '#22d3ee', '#38bdf8'], 0.9)
        } else if (vfx.vfx === 'armor_boost') {
          spawnShockwave(selfPos.x, selfPos.y, 92, '#f59e0b', 560, 4.5)
          spawnSparks(selfPos.x, selfPos.y, 20, ['#fef3c7', '#fbbf24', '#f59e0b'], 0.9)
        } else if (vfx.vfx === 'overcharge') {
          spawnShockwave(selfPos.x, selfPos.y, 88, '#f97316', 500, 4)
          spawnSparks(selfPos.x, selfPos.y, 24, ['#ffffff', '#fde047', '#f97316', '#ef4444'], 1.1)
        } else if (vfx.vfx === 'saucer_separation') {
          spawnShockwave(selfPos.x, selfPos.y, 130, '#22d3ee', 680, 5)
          spawnShockwave(selfPos.x, selfPos.y, 96, '#fbbf24', 520, 3.8)
          spawnSparks(selfPos.x, selfPos.y, 34, ['#ffffff', '#22d3ee', '#fbbf24'], 1.25)
        } else {
          spawnShockwave(selfPos.x, selfPos.y, 84, '#67e8f9', 500, 3)
          spawnSparks(selfPos.x, selfPos.y, 18, ['#ffffff', '#a5f3fc', '#38bdf8'], 0.95)
        }
      }
    }

    const frame = (now: number) => {
      const dt = Math.min(40, now - lastTime)
      lastTime = now

      ctx.clearRect(0, 0, width, height)

      if (vfxRef.current) {
        renderVfx(vfxRef.current, now)
      }

      const waves = shockwavesRef.current
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i]
        w.life += dt
        if (w.life >= w.maxLife) {
          waves.splice(i, 1)
          continue
        }
        const t = w.life / w.maxLife
        const eased = 1 - (1 - t) * (1 - t)
        w.radius = 6 + (w.maxRadius - 6) * eased

        ctx.save()
        ctx.globalAlpha = Math.max(0, 1 - t)
        ctx.strokeStyle = w.color
        ctx.shadowColor = w.color
        ctx.shadowBlur = 12
        ctx.lineWidth = Math.max(1, w.lineWidth * (1 - t * 0.7))
        ctx.beginPath()
        ctx.ellipse(w.x, w.y, w.radius, w.radius * 0.62, -0.22, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      const pts = particlesRef.current
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i]
        p.life += dt
        if (p.life >= p.maxLife) {
          pts.splice(i, 1)
          continue
        }
        const step = dt / 16.67
        p.x += p.vx * step
        p.y += p.vy * step
        p.vx *= 0.97
        p.vy *= 0.97

        const alpha = 1 - p.life / p.maxLife
        ctx.save()
        ctx.globalAlpha = Math.max(0, alpha)
        ctx.fillStyle = p.color
        if (p.glow) {
          ctx.shadowColor = p.color
          ctx.shadowBlur = 8
        }
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2)
        ctx.fill()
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
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      aria-hidden="true"
    />
  )
}
