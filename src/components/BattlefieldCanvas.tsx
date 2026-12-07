import { useEffect, useRef } from 'react'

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

interface BattlefieldCanvasProps {
  /** Subtle parallax offset in px from mouse movement or ship motion */
  parallaxX?: number
  parallaxY?: number
}

export function BattlefieldCanvas({ parallaxX = 0, parallaxY = 0 }: BattlefieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const parallaxRef = useRef({ x: parallaxX, y: parallaxY })

  useEffect(() => {
    parallaxRef.current = { x: parallaxX, y: parallaxY }
  }, [parallaxX, parallaxY])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let stars: Star[] = []
    let animId = 0

    const initStars = (w: number, h: number) => {
      const count = Math.min(260, Math.max(120, Math.floor((w * h) / 5200)))
      const hues = ['#e0f2fe', '#ffffff', '#bae6fd', '#fef3c7', '#cbd5e1']
      stars = Array.from({ length: count }, (_, idx) => {
        const layer = idx % 3 // 0 = far, 1 = mid, 2 = near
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
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      initStars(width, height)
    }

    resize()
    window.addEventListener('resize', resize)

    const drawIsometricGrid = (t: number, px: number, py: number) => {
      const cx = width * 0.5 + px * 0.25
      const cy = height * 0.52 + py * 0.25

      // 2.5D Isometric grid plane (2:1 diamond ratio)
      const spacing = Math.max(42, Math.min(72, Math.min(width, height) * 0.085))
      const gridHalfCount = 12

      ctx.save()
      // Subtle radial mask falloff via globalAlpha per line
      for (let i = -gridHalfCount; i <= gridHalfCount; i++) {
        const distRatio = Math.abs(i) / gridHalfCount
        const alpha = (1 - distRatio * 0.82) * (i % 3 === 0 ? 0.14 : 0.065)
        ctx.strokeStyle = i === 0 ? 'rgba(56, 189, 248, 0.22)' : `rgba(56, 189, 248, ${alpha.toFixed(3)})`
        ctx.lineWidth = i === 0 ? 1.15 : 0.75

        // Axis 1: down-right / up-left
        const x1a = cx + (i - gridHalfCount) * spacing
        const y1a = cy + (i + gridHalfCount) * spacing * 0.5
        const x1b = cx + (i + gridHalfCount) * spacing
        const y1b = cy + (i - gridHalfCount) * spacing * 0.5
        ctx.beginPath()
        ctx.moveTo(x1a, y1a)
        ctx.lineTo(x1b, y1b)
        ctx.stroke()

        // Axis 2: up-right / down-left
        const x2a = cx + (-gridHalfCount - i) * spacing
        const y2a = cy + (-gridHalfCount + i) * spacing * 0.5
        const x2b = cx + (gridHalfCount - i) * spacing
        const y2b = cy + (gridHalfCount + i) * spacing * 0.5
        ctx.beginPath()
        ctx.moveTo(x2a, y2a)
        ctx.lineTo(x2b, y2b)
        ctx.stroke()
      }

      // Faint isometric tactical range ellipses centered on the combat engagement zone
      const rings = [spacing * 2.4, spacing * 4.6, spacing * 7.0]
      rings.forEach((rx, idx) => {
        const ry = rx * 0.5
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
        ctx.strokeStyle =
          idx === 1 ? 'rgba(34, 211, 238, 0.13)' : 'rgba(56, 189, 248, 0.08)'
        ctx.setLineDash(idx === 1 ? [6, 8] : [2, 10])
        ctx.lineWidth = 1
        ctx.stroke()
      })
      ctx.setLineDash([])

      // Subtle animated scanner pulse ring expanding from arena center
      const pulsePhase = (t * 0.00018) % 1
      const pulseRx = pulsePhase * spacing * 7.5
      const pulseAlpha = (1 - pulsePhase) * 0.12
      ctx.beginPath()
      ctx.ellipse(cx, cy, pulseRx, pulseRx * 0.5, 0, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(34, 211, 238, ${pulseAlpha.toFixed(3)})`
      ctx.lineWidth = 1.4
      ctx.stroke()

      // Faint tactical engagement line connecting player quadrant (bottom-left) to enemy quadrant (top-right)
      ctx.beginPath()
      ctx.moveTo(width * 0.24, height * 0.67)
      ctx.lineTo(width * 0.76, height * 0.33)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.075)'
      ctx.setLineDash([4, 12])
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])

      ctx.restore()
    }

    const render = (time: number) => {
      const px = parallaxRef.current.x
      const py = parallaxRef.current.y

      // Deep space base gradient
      const bg = ctx.createLinearGradient(0, 0, width, height)
      bg.addColorStop(0, '#020611')
      bg.addColorStop(0.45, '#050c1d')
      bg.addColorStop(1, '#020713')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)

      // Subtle nebula clouds (cyan-teal ionization + deep maritime slate + faint warm amber dust)
      const neb1 = ctx.createRadialGradient(
        width * 0.78 + px * 0.15,
        height * 0.24 + py * 0.15,
        10,
        width * 0.78 + px * 0.15,
        height * 0.24 + py * 0.15,
        Math.max(width, height) * 0.48
      )
      neb1.addColorStop(0, 'rgba(14, 116, 144, 0.22)')
      neb1.addColorStop(0.45, 'rgba(12, 74, 110, 0.10)')
      neb1.addColorStop(1, 'rgba(2, 6, 17, 0)')
      ctx.fillStyle = neb1
      ctx.fillRect(0, 0, width, height)

      const neb2 = ctx.createRadialGradient(
        width * 0.2 + px * 0.12,
        height * 0.76 + py * 0.12,
        10,
        width * 0.2 + px * 0.12,
        height * 0.76 + py * 0.12,
        Math.max(width, height) * 0.45
      )
      neb2.addColorStop(0, 'rgba(217, 119, 6, 0.12)')
      neb2.addColorStop(0.4, 'rgba(153, 27, 27, 0.06)')
      neb2.addColorStop(1, 'rgba(2, 6, 17, 0)')
      ctx.fillStyle = neb2
      ctx.fillRect(0, 0, width, height)

      const neb3 = ctx.createRadialGradient(
        width * 0.52,
        height * 0.48,
        20,
        width * 0.52,
        height * 0.48,
        Math.max(width, height) * 0.4
      )
      neb3.addColorStop(0, 'rgba(30, 58, 138, 0.12)')
      neb3.addColorStop(1, 'rgba(2, 6, 17, 0)')
      ctx.fillStyle = neb3
      ctx.fillRect(0, 0, width, height)

      // Parallax drifting stars
      for (const s of stars) {
        s.x -= s.speed * 0.65
        s.y += s.speed * 0.32
        if (s.x < -4) s.x = width + 4
        if (s.y > height + 4) s.y = -4

        const twinkle = 0.72 + 0.28 * Math.sin(time * s.twinkleSpeed * 0.08 + s.twinklePhase)
        const sx = s.x + px * s.speed * 0.6
        const sy = s.y + py * s.speed * 0.6

        ctx.globalAlpha = s.alpha * twinkle
        ctx.fillStyle = s.hue
        ctx.beginPath()
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2)
        ctx.fill()

        if (s.size >= 1.9) {
          // Subtle 4-point star glint
          ctx.globalAlpha = s.alpha * twinkle * 0.35
          ctx.fillRect(sx - s.size * 2.4, sy - 0.4, s.size * 4.8, 0.8)
          ctx.fillRect(sx - 0.4, sy - s.size * 2.4, 0.8, s.size * 4.8)
        }
      }
      ctx.globalAlpha = 1

      // 2.5D Isometric tactical grid
      drawIsometricGrid(time, px, py)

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
