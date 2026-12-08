import { useEffect, useRef } from 'react'
import type { SpaceBiomeId } from '../types/game'

interface Star {
  x: number
  y: number
  size: number
  alpha: number
  speed: number
  twinklePhase: number
  twinkleSpeed: number
  hue: string
}

interface AsteroidRock {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  angle: number
  spin: number
  verts: number[]
  depth: number
}

interface BattlefieldCanvasProps {
  biome?: SpaceBiomeId
  warpActive?: boolean
  parallaxX?: number
  parallaxY?: number
}

export function BattlefieldCanvas({
  biome = 'frontier',
  warpActive = false,
  parallaxX = 0,
  parallaxY = 0,
}: BattlefieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const parallaxRef = useRef({ x: parallaxX, y: parallaxY })
  const biomeRef = useRef<SpaceBiomeId>(biome)
  const warpRef = useRef(warpActive)

  useEffect(() => {
    parallaxRef.current = { x: parallaxX, y: parallaxY }
  }, [parallaxX, parallaxY])

  useEffect(() => {
    biomeRef.current = biome
  }, [biome])

  useEffect(() => {
    warpRef.current = warpActive
  }, [warpActive])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let stars: Star[] = []
    let asteroids: AsteroidRock[] = []
    let animId = 0

    const initEntities = (w: number, h: number) => {
      const count = Math.min(260, Math.max(120, Math.floor((w * h) / 5000)))
      const hues = ['#e0f2fe', '#ffffff', '#bae6fd', '#fef3c7', '#cbd5e1']
      stars = Array.from({ length: count }, (_, idx) => {
        const layer = idx % 3
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          size: layer === 0 ? 0.8 : layer === 1 ? 1.35 : 2.0,
          alpha: layer === 0 ? 0.35 : layer === 1 ? 0.62 : 0.9,
          speed: layer === 0 ? 0.08 : layer === 1 ? 0.2 : 0.42,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.008 + Math.random() * 0.025,
          hue: hues[idx % hues.length],
        }
      })

      asteroids = Array.from({ length: 18 }, (_, idx) => {
        const depth = 0.4 + (idx % 3) * 0.35
        const sides = 7 + (idx % 4)
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: -(0.18 + Math.random() * 0.35) * depth,
          vy: (0.06 + Math.random() * 0.16) * depth,
          radius: (10 + Math.random() * 22) * depth,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.008,
          verts: Array.from({ length: sides }, () => 0.72 + Math.random() * 0.34),
          depth,
        }
      })
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      initEntities(width, height)
    }

    resize()
    window.addEventListener('resize', resize)

    const drawIsometricGrid = (t: number, px: number, py: number, activeBiome: SpaceBiomeId) => {
      const cx = width * 0.5 + px * 0.25
      const cy = height * 0.52 + py * 0.25
      const spacing = Math.max(44, Math.min(74, Math.min(width, height) * 0.085))
      const gridHalfCount = 11

      const gridRgb =
        activeBiome === 'borg_conduit'
          ? '74, 222, 128'
          : activeBiome === 'nebula'
            ? '251, 113, 133'
            : activeBiome === 'binary_star'
              ? '251, 191, 36'
              : '56, 189, 248'

      ctx.save()
      for (let i = -gridHalfCount; i <= gridHalfCount; i++) {
        const distRatio = Math.abs(i) / gridHalfCount
        const alpha = (1 - distRatio * 0.82) * (i % 3 === 0 ? 0.11 : 0.05)
        ctx.strokeStyle =
          i === 0 ? `rgba(${gridRgb}, 0.18)` : `rgba(${gridRgb}, ${alpha.toFixed(3)})`
        ctx.lineWidth = i === 0 ? 1.1 : 0.7

        ctx.beginPath()
        ctx.moveTo(cx + (i - gridHalfCount) * spacing, cy + (i + gridHalfCount) * spacing * 0.5)
        ctx.lineTo(cx + (i + gridHalfCount) * spacing, cy + (i - gridHalfCount) * spacing * 0.5)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(cx + (-gridHalfCount - i) * spacing, cy + (-gridHalfCount + i) * spacing * 0.5)
        ctx.lineTo(cx + (gridHalfCount - i) * spacing, cy + (gridHalfCount + i) * spacing * 0.5)
        ctx.stroke()
      }

      const pulsePhase = (t * 0.00018) % 1
      const pulseRx = pulsePhase * spacing * 7.5
      const pulseAlpha = (1 - pulsePhase) * 0.11
      ctx.beginPath()
      ctx.ellipse(cx, cy, pulseRx, pulseRx * 0.5, 0, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(${gridRgb}, ${pulseAlpha.toFixed(3)})`
      ctx.lineWidth = 1.4
      ctx.stroke()
      ctx.restore()
    }

    const render = (time: number) => {
      const px = parallaxRef.current.x
      const py = parallaxRef.current.y
      const activeBiome = biomeRef.current

      // 1. Biome-Specific Base Sky Gradient
      const bg = ctx.createLinearGradient(0, 0, width, height)
      if (activeBiome === 'nebula') {
        bg.addColorStop(0, '#12030b')
        bg.addColorStop(0.5, '#1e0814')
        bg.addColorStop(1, '#09040f')
      } else if (activeBiome === 'binary_star') {
        bg.addColorStop(0, '#140c03')
        bg.addColorStop(0.5, '#19120b')
        bg.addColorStop(1, '#050814')
      } else if (activeBiome === 'borg_conduit') {
        bg.addColorStop(0, '#011108')
        bg.addColorStop(0.5, '#031a0f')
        bg.addColorStop(1, '#010a06')
      } else if (activeBiome === 'asteroid_belt') {
        bg.addColorStop(0, '#0a090c')
        bg.addColorStop(0.5, '#141112')
        bg.addColorStop(1, '#06070d')
      } else {
        bg.addColorStop(0, '#020611')
        bg.addColorStop(0.45, '#050e24')
        bg.addColorStop(1, '#020713')
      }
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)

      // 2. Biome-Specific Celestial Landmarks!
      if (activeBiome === 'nebula') {
        // Swirling Mutara Crimson & Amber Ionized Nebula Clouds
        const clouds = [
          { x: 0.25, y: 0.3, r: 0.5, c: 'rgba(225, 29, 72, 0.26)' },
          { x: 0.72, y: 0.65, r: 0.55, c: 'rgba(245, 158, 11, 0.22)' },
          { x: 0.55, y: 0.28, r: 0.42, c: 'rgba(190, 24, 93, 0.22)' },
        ]
        clouds.forEach((cl, idx) => {
          const ox = Math.sin(time * 0.00025 + idx) * 28
          const g = ctx.createRadialGradient(
            width * cl.x + ox + px * 0.2,
            height * cl.y + py * 0.2,
            10,
            width * cl.x + ox + px * 0.2,
            height * cl.y + py * 0.2,
            Math.max(width, height) * cl.r
          )
          g.addColorStop(0, cl.c)
          g.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, width, height)
        })
      } else if (activeBiome === 'planet') {
        // Huge Sunlit Ringed Class-M Planet looming in lower-right horizon!
        const cx = width * 0.8 + px * 0.14
        const cy = height * 0.76 + py * 0.14
        const pr = Math.min(width, height) * 0.34

        // Back half of planetary rings
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(-0.34)
        ctx.beginPath()
        ctx.ellipse(0, 0, pr * 1.95, pr * 0.42, 0, Math.PI, Math.PI * 2)
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)'
        ctx.lineWidth = pr * 0.16
        ctx.stroke()
        ctx.restore()

        // Planet sphere with sunlit atmospheric limb
        const pGrad = ctx.createRadialGradient(
          cx - pr * 0.35,
          cy - pr * 0.35,
          pr * 0.1,
          cx,
          cy,
          pr
        )
        pGrad.addColorStop(0, '#38bdf8')
        pGrad.addColorStop(0.42, '#0369a1')
        pGrad.addColorStop(0.8, '#0c2340')
        pGrad.addColorStop(1, '#020617')
        ctx.beginPath()
        ctx.arc(cx, cy, pr, 0, Math.PI * 2)
        ctx.fillStyle = pGrad
        ctx.fill()

        // Atmospheric glow rim
        ctx.beginPath()
        ctx.arc(cx, cy, pr * 1.03, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)'
        ctx.lineWidth = 4
        ctx.stroke()

        // Front half of planetary rings
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(-0.34)
        ctx.beginPath()
        ctx.ellipse(0, 0, pr * 1.95, pr * 0.42, 0, 0, Math.PI)
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.38)'
        ctx.lineWidth = pr * 0.15
        ctx.stroke()
        ctx.beginPath()
        ctx.ellipse(0, 0, pr * 1.65, pr * 0.35, 0, 0, Math.PI)
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)'
        ctx.lineWidth = pr * 0.05
        ctx.stroke()
        ctx.restore()
      } else if (activeBiome === 'binary_star') {
        // Blazing Twin Suns (Gold Giant + Hot Blue Companion)
        const s1x = width * 0.22 + px * 0.12
        const s1y = height * 0.26 + py * 0.12
        const s2x = width * 0.33 + px * 0.16
        const s2y = height * 0.33 + py * 0.16

        const sun1 = ctx.createRadialGradient(s1x, s1y, 8, s1x, s1y, Math.min(width, height) * 0.38)
        sun1.addColorStop(0, '#ffffff')
        sun1.addColorStop(0.14, '#fef08a')
        sun1.addColorStop(0.32, 'rgba(245, 158, 11, 0.55)')
        sun1.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = sun1
        ctx.fillRect(0, 0, width, height)

        const sun2 = ctx.createRadialGradient(s2x, s2y, 4, s2x, s2y, Math.min(width, height) * 0.22)
        sun2.addColorStop(0, '#ffffff')
        sun2.addColorStop(0.18, '#bae6fd')
        sun2.addColorStop(0.45, 'rgba(56, 189, 248, 0.42)')
        sun2.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = sun2
        ctx.fillRect(0, 0, width, height)
      } else if (activeBiome === 'borg_conduit') {
        // Pulsing Emerald Borg Transwarp Conduit Vortex!
        const vx = width * 0.68 + px * 0.2
        const vy = height * 0.34 + py * 0.2
        const maxR = Math.max(width, height) * 0.75

        const vGrad = ctx.createRadialGradient(vx, vy, 12, vx, vy, maxR * 0.72)
        vGrad.addColorStop(0, 'rgba(74, 222, 128, 0.34)')
        vGrad.addColorStop(0.4, 'rgba(22, 163, 74, 0.16)')
        vGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = vGrad
        ctx.fillRect(0, 0, width, height)

        ctx.save()
        for (let ring = 0; ring < 7; ring++) {
          const p = ((time * 0.0003 + ring / 7) % 1)
          const r = p * maxR * 0.7
          ctx.beginPath()
          ctx.ellipse(vx, vy, r, r * 0.62, -0.2, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(74, 222, 128, ${(Math.sin(p * Math.PI) * 0.26).toFixed(3)})`
          ctx.lineWidth = 2.2
          ctx.stroke()
        }
        ctx.restore()
      } else {
        // Deep Space Frontier subtle cosmic clouds
        const neb1 = ctx.createRadialGradient(
          width * 0.78 + px * 0.15,
          height * 0.24 + py * 0.15,
          10,
          width * 0.78 + px * 0.15,
          height * 0.24 + py * 0.15,
          Math.max(width, height) * 0.48
        )
        neb1.addColorStop(0, 'rgba(14, 116, 144, 0.24)')
        neb1.addColorStop(1, 'rgba(2, 6, 17, 0)')
        ctx.fillStyle = neb1
        ctx.fillRect(0, 0, width, height)
      }

      // 3. Multi-Layer Parallax Stars (stretches into Star Trek Warp Streaks when warpActive!)
      const warping = warpRef.current
      for (const s of stars) {
        const speedMult = warping ? 38 : 1
        s.x -= s.speed * 0.65 * speedMult
        s.y += s.speed * 0.32 * speedMult
        if (s.x < -80) s.x = width + 40
        if (s.y > height + 80) s.y = -40

        const twinkle = 0.72 + 0.28 * Math.sin(time * s.twinkleSpeed * 0.08 + s.twinklePhase)
        const sx = s.x + px * s.speed * 0.6
        const sy = s.y + py * s.speed * 0.6

        if (warping) {
          const streakLen = (26 + s.speed * 130)
          const grad = ctx.createLinearGradient(sx, sy, sx + streakLen * 0.88, sy - streakLen * 0.44)
          grad.addColorStop(0, '#ffffff')
          grad.addColorStop(0.45, '#38bdf8')
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)')
          ctx.globalAlpha = Math.min(1, s.alpha + 0.25)
          ctx.strokeStyle = grad
          ctx.lineWidth = Math.max(1.2, s.size * 1.15)
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(sx + streakLen * 0.88, sy - streakLen * 0.44)
          ctx.stroke()
        } else {
          ctx.globalAlpha = s.alpha * twinkle
          ctx.fillStyle = s.hue
          ctx.beginPath()
          ctx.arc(sx, sy, s.size, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1

      // 4. Drifting Tumbling Asteroids for Asteroid Belt Biome
      if (activeBiome === 'asteroid_belt') {
        for (const rock of asteroids) {
          rock.x += rock.vx
          rock.y += rock.vy
          rock.angle += rock.spin
          if (rock.x < -40) rock.x = width + 40
          if (rock.y > height + 40) rock.y = -40

          ctx.save()
          ctx.translate(rock.x + px * rock.depth * 0.4, rock.y + py * rock.depth * 0.4)
          ctx.rotate(rock.angle)
          ctx.beginPath()
          rock.verts.forEach((v, i) => {
            const a = (i / rock.verts.length) * Math.PI * 2
            const rx = Math.cos(a) * rock.radius * v
            const ry = Math.sin(a) * rock.radius * v
            if (i === 0) ctx.moveTo(rx, ry)
            else ctx.lineTo(rx, ry)
          })
          ctx.closePath()
          const rGrad = ctx.createLinearGradient(-rock.radius, -rock.radius, rock.radius, rock.radius)
          rGrad.addColorStop(0, '#78716c')
          rGrad.addColorStop(0.55, '#44403c')
          rGrad.addColorStop(1, '#1c1917')
          ctx.fillStyle = rGrad
          ctx.fill()
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.28)'
          ctx.lineWidth = 1.2
          ctx.stroke()
          ctx.restore()
        }
      }

      // 5. Isometric Tactical Grid
      drawIsometricGrid(time, px, py, activeBiome)

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 h-full w-full"
      aria-hidden="true"
    />
  )
}
