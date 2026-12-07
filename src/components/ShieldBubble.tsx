import { useId } from 'react'

interface ShieldBubbleProps {
  /** Current shield ratio 0..1 */
  shieldRatio: number
  /** Facing direction to position impact flare properly */
  side: 'player' | 'enemy'
  /** Incrementing counter to trigger directional impact flare animation */
  hitTrigger: number
  /** Whether shield hardening buff is active */
  hardened?: boolean
}

export function ShieldBubble({
  shieldRatio,
  side,
  hitTrigger,
  hardened = false,
}: ShieldBubbleProps) {
  const uid = useId().replace(/:/g, '')
  const clamped = Math.max(0, Math.min(1, shieldRatio))

  if (clamped <= 0 && hitTrigger === 0) return null

  const baseOpacity = clamped > 0 ? 0.14 + clamped * 0.36 : 0
  const lowShield = clamped > 0 && clamped < 0.25

  // Impact point faces the opposing ship across the isometric diagonal
  const flareCx = side === 'player' ? 235 : 105
  const flareCy = side === 'player' ? 78 : 162

  return (
    <svg
      viewBox="0 0 340 240"
      className="pointer-events-none absolute inset-[-14%] h-[128%] w-[128%] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        {/* Hexagonal energy grid pattern */}
        <pattern
          id={`hex-${uid}`}
          width="20"
          height="17.32"
          patternUnits="userSpaceOnUse"
          patternTransform="scale(0.95) rotate(12)"
        >
          <polygon
            points="10,0 20,5.77 20,17.32 10,23.09 0,17.32 0,5.77"
            fill="none"
            stroke={hardened ? '#67e8f9' : '#22d3ee'}
            strokeWidth="0.9"
            strokeOpacity={hardened ? '0.78' : '0.58'}
          />
          <polygon
            points="10,0 20,-5.77 20,-17.32"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="0.7"
            strokeOpacity="0.45"
          />
        </pattern>

        {/* Translucent shield bubble radial falloff */}
        <radialGradient id={`shield-fill-${uid}`} cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.02" />
          <stop offset="68%" stopColor="#06b6d4" stopOpacity="0.14" />
          <stop offset="92%" stopColor={hardened ? '#a5f3fc' : '#38bdf8'} stopOpacity="0.42" />
          <stop offset="100%" stopColor="#67e8f9" stopOpacity="0.68" />
        </radialGradient>

        {/* Bright directional impact flare gradient */}
        <radialGradient
          id={`impact-flare-${uid}`}
          cx={`${(flareCx / 340) * 100}%`}
          cy={`${(flareCy / 240) * 100}%`}
          r="46%"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="28%" stopColor="#67e8f9" stopOpacity="0.92" />
          <stop offset="65%" stopColor="#0284c7" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
        </radialGradient>

        <clipPath id={`bubble-clip-${uid}`}>
          <ellipse cx="170" cy="120" rx="152" ry="96" transform="rotate(-14 170 120)" />
        </clipPath>

        <filter id={`shield-glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient shield envelope (fades cleanly as shield strength drops) */}
      {clamped > 0 && (
        <g
          style={{
            opacity: baseOpacity,
            transition: 'opacity 380ms ease-out',
          }}
          className={lowShield ? 'animate-pulse' : ''}
        >
          <ellipse
            cx="170"
            cy="120"
            rx="152"
            ry="96"
            transform="rotate(-14 170 120)"
            fill={`url(#shield-fill-${uid})`}
          />
          <ellipse
            cx="170"
            cy="120"
            rx="152"
            ry="96"
            transform="rotate(-14 170 120)"
            fill={`url(#hex-${uid})`}
            opacity={hardened ? 0.95 : 0.72}
          />
          <ellipse
            cx="170"
            cy="120"
            rx="152"
            ry="96"
            transform="rotate(-14 170 120)"
            fill="none"
            stroke={hardened ? '#a5f3fc' : '#38bdf8'}
            strokeWidth={hardened ? 2.2 : 1.4}
            strokeOpacity={0.5 + clamped * 0.45}
            filter={`url(#shield-glow-${uid})`}
          />
        </g>
      )}

      {/* Bright directional impact flare when struck */}
      {hitTrigger > 0 && (
        <g key={hitTrigger} clipPath={`url(#bubble-clip-${uid})`} className="animate-shield-flare">
          <ellipse
            cx="170"
            cy="120"
            rx="152"
            ry="96"
            transform="rotate(-14 170 120)"
            fill={`url(#impact-flare-${uid})`}
          />
          <ellipse
            cx="170"
            cy="120"
            rx="152"
            ry="96"
            transform="rotate(-14 170 120)"
            fill={`url(#hex-${uid})`}
            opacity="1"
          />
          {/* Expanding concentric hexagonal shock rings at impact coordinate */}
          <circle
            cx={flareCx}
            cy={flareCy}
            r="34"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="2.8"
            filter={`url(#shield-glow-${uid})`}
          />
          <circle
            cx={flareCx}
            cy={flareCy}
            r="60"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.6"
            strokeDasharray="8 6"
          />
        </g>
      )}
    </svg>
  )
}
