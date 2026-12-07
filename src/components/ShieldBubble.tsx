import { useId } from 'react'
import type { FactionId } from '../types/game'

interface ShieldBubbleProps {
  /** Current shield ratio 0..1 */
  shieldRatio: number
  /** Facing direction to position impact flare properly */
  side: 'player' | 'enemy'
  /** Faction tint for the shield grid */
  faction?: FactionId
  /** Incrementing counter to trigger directional impact flare animation */
  hitTrigger: number
  /** Whether shield hardening buff is active */
  hardened?: boolean
}

const FACTION_PALETTE: Record<
  FactionId,
  { stroke: string; strokeHard: string; mid: string; rim: string; flare: string }
> = {
  federation: {
    stroke: '#22d3ee',
    strokeHard: '#a5f3fc',
    mid: '#06b6d4',
    rim: '#67e8f9',
    flare: '#67e8f9',
  },
  klingon: {
    stroke: '#fb923c',
    strokeHard: '#fde047',
    mid: '#ea580c',
    rim: '#fdba74',
    flare: '#fde047',
  },
  romulan: {
    stroke: '#34d399',
    strokeHard: '#a7f3d0',
    mid: '#059669',
    rim: '#6ee7b7',
    flare: '#86efac',
  },
  cardassian: {
    stroke: '#facc15',
    strokeHard: '#fef08a',
    mid: '#ca8a04',
    rim: '#fde047',
    flare: '#fef08a',
  },
  dominion: {
    stroke: '#818cf8',
    strokeHard: '#c7d2fe',
    mid: '#4f46e5',
    rim: '#a5b4fc',
    flare: '#c7d2fe',
  },
  borg: {
    stroke: '#4ade80',
    strokeHard: '#bbf7d0',
    mid: '#16a34a',
    rim: '#86efac',
    flare: '#86efac',
  },
}

export function ShieldBubble({
  shieldRatio,
  side,
  faction = 'federation',
  hitTrigger,
  hardened = false,
}: ShieldBubbleProps) {
  const uid = useId().replace(/:/g, '')
  const clamped = Math.max(0, Math.min(1, shieldRatio))
  const pal = FACTION_PALETTE[faction] ?? FACTION_PALETTE.federation

  if (clamped <= 0 && hitTrigger === 0) return null

  const baseOpacity = clamped > 0 ? 0.15 + clamped * 0.36 : 0
  const lowShield = clamped > 0 && clamped < 0.25

  const flareCx = side === 'player' ? 235 : 105
  const flareCy = side === 'player' ? 78 : 162

  return (
    <svg
      viewBox="0 0 340 240"
      className="pointer-events-none absolute inset-[-14%] h-[128%] w-[128%] overflow-visible"
      aria-hidden="true"
    >
      <defs>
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
            stroke={hardened ? pal.strokeHard : pal.stroke}
            strokeWidth="0.9"
            strokeOpacity={hardened ? '0.8' : '0.6'}
          />
          <polygon
            points="10,0 20,-5.77 20,-17.32"
            fill="none"
            stroke={pal.stroke}
            strokeWidth="0.7"
            strokeOpacity="0.45"
          />
        </pattern>

        <radialGradient id={`shield-fill-${uid}`} cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor={pal.stroke} stopOpacity="0.02" />
          <stop offset="68%" stopColor={pal.mid} stopOpacity="0.14" />
          <stop offset="92%" stopColor={hardened ? pal.strokeHard : pal.stroke} stopOpacity="0.42" />
          <stop offset="100%" stopColor={pal.rim} stopOpacity="0.68" />
        </radialGradient>

        <radialGradient
          id={`impact-flare-${uid}`}
          cx={`${(flareCx / 340) * 100}%`}
          cy={`${(flareCy / 240) * 100}%`}
          r="46%"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="28%" stopColor={pal.flare} stopOpacity="0.92" />
          <stop offset="65%" stopColor={pal.mid} stopOpacity="0.4" />
          <stop offset="100%" stopColor={pal.mid} stopOpacity="0" />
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
            stroke={hardened ? pal.strokeHard : pal.stroke}
            strokeWidth={hardened ? 2.2 : 1.4}
            strokeOpacity={0.5 + clamped * 0.45}
            filter={`url(#shield-glow-${uid})`}
          />
        </g>
      )}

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
          <circle
            cx={flareCx}
            cy={flareCy}
            r="34"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.8"
            filter={`url(#shield-glow-${uid})`}
          />
          <circle
            cx={flareCx}
            cy={flareCy}
            r="60"
            fill="none"
            stroke={pal.stroke}
            strokeWidth="1.6"
            strokeDasharray="8 6"
          />
        </g>
      )}
    </svg>
  )
}
