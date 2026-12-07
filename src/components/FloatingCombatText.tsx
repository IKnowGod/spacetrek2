import type { ShipScreenCoord } from '../three/Battlefield3D'
import type { FloatingTextItem } from '../types/game'

interface FloatingCombatTextProps {
  items: FloatingTextItem[]
  coords: Record<string, ShipScreenCoord>
}

const TONE_STYLES: Record<FloatingTextItem['tone'], string> = {
  shield: 'text-cyan-300 drop-shadow-[0_2px_10px_rgba(34,211,238,0.8)]',
  armor: 'text-amber-300 drop-shadow-[0_2px_10px_rgba(245,158,11,0.8)]',
  hull: 'text-rose-400 drop-shadow-[0_2px_12px_rgba(239,68,68,0.9)]',
  crit: 'text-yellow-200 drop-shadow-[0_2px_16px_rgba(250,204,21,1)] text-lg sm:text-xl',
  break: 'text-cyan-100 drop-shadow-[0_2px_18px_rgba(34,211,238,1)] text-base sm:text-lg',
  miss: 'text-slate-300 drop-shadow-[0_2px_8px_rgba(15,23,42,0.95)]',
  heal: 'text-emerald-300 drop-shadow-[0_2px_10px_rgba(52,211,153,0.8)]',
  status: 'text-sky-200 drop-shadow-[0_2px_8px_rgba(56,189,248,0.8)]',
  debuff: 'text-red-300 drop-shadow-[0_2px_10px_rgba(248,113,113,0.9)]',
}

export function FloatingCombatText({ items, coords }: FloatingCombatTextProps) {
  if (items.length === 0) return null

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {items.map((item) => {
        const pt = coords[item.shipUid]
        if (!pt) return null
        return (
          <div
            key={item.id}
            className="animate-float-combat absolute whitespace-nowrap text-center"
            style={{
              left: `${pt.x + item.offsetX}px`,
              top: `${pt.y - 36 + item.offsetY}px`,
            }}
          >
            <div
              className={`font-display text-sm sm:text-base font-extrabold tracking-wider ${TONE_STYLES[item.tone]}`}
            >
              {item.text}
            </div>
            {item.subtext && (
              <div className="font-mono-tech text-[10px] font-bold tracking-widest text-slate-200/95 uppercase">
                {item.subtext}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
