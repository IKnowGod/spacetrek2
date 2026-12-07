import { useEffect, useRef } from 'react'
import { Crosshair, Flame, ShieldPlus, Sparkles, Zap } from 'lucide-react'
import type { BattleLogEntry, MoveDefinition, ShipBattleState } from '../types/game'
import { canUseMove } from '../engine/combatEngine'

interface CommandDeckProps {
  player: ShipBattleState
  moves: [MoveDefinition, MoveDefinition, MoveDefinition, MoveDefinition]
  disabled: boolean
  logs: BattleLogEntry[]
  onSelectMove: (move: MoveDefinition) => void
  onEmergencyRecharge: () => void
}

export function CommandDeck({
  player,
  moves,
  disabled,
  logs,
  onSelectMove,
  onEmergencyRecharge,
}: CommandDeckProps) {
  const tickerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (tickerRef.current) {
      tickerRef.current.scrollTop = tickerRef.current.scrollHeight
    }
  }, [logs])

  const anyMoveUsable = moves.some((m) => canUseMove(player, m))

  const getTypeBadge = (move: MoveDefinition) => {
    if (move.damageType === 'energy') {
      return {
        label: 'PHASER',
        icon: <Zap className="h-3.5 w-3.5 text-cyan-300" />,
        borderClass: 'hover:border-cyan-400/60 focus-visible:border-cyan-400',
        badgeClass: 'bg-cyan-950/90 text-cyan-300 border-cyan-400/30',
        barClass: 'bg-cyan-400',
      }
    }
    if (move.damageType === 'kinetic') {
      return {
        label: 'TORPEDO',
        icon: <Flame className="h-3.5 w-3.5 text-amber-400" />,
        borderClass: 'hover:border-amber-400/60 focus-visible:border-amber-400',
        badgeClass: 'bg-amber-950/90 text-amber-300 border-amber-400/30',
        barClass: 'bg-amber-400',
      }
    }
    return {
      label: 'TACTICAL',
      icon:
        move.vfx === 'sensor_lock' ? (
          <Crosshair className="h-3.5 w-3.5 text-rose-300" />
        ) : (
          <ShieldPlus className="h-3.5 w-3.5 text-emerald-300" />
        ),
      borderClass: 'hover:border-emerald-400/60 focus-visible:border-emerald-400',
      badgeClass: 'bg-emerald-950/90 text-emerald-300 border-emerald-400/30',
      barClass: 'bg-emerald-400',
    }
  }

  return (
    <footer className="relative z-30 shrink-0 px-2 pb-2 sm:px-4 sm:pb-3">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-1.5 sm:gap-2">
        {/* Compact Scrolling Battle Log Ticker */}
        <div
          ref={tickerRef}
          aria-live="polite"
          className="glass-panel-subtle thin-scroll h-12 sm:h-12 overflow-y-auto rounded-lg px-2.5 py-1.5 sm:px-3.5"
        >
          {logs.length === 0 ? (
            <p className="font-mono-tech text-[11px] text-slate-400">
              Tactical bridge online. Select an action to engage hostile vessel.
            </p>
          ) : (
            <div className="space-y-1">
              {logs.slice(-16).map((entry) => {
                const toneColor =
                  entry.tone === 'crit'
                    ? 'text-yellow-300 font-semibold'
                    : entry.tone === 'alert'
                      ? 'text-rose-400 font-semibold'
                      : entry.tone === 'player'
                        ? 'text-cyan-200'
                        : entry.tone === 'enemy'
                          ? 'text-amber-200'
                          : 'text-slate-400'
                return (
                  <div
                    key={entry.id}
                    className={`font-mono-tech flex items-baseline gap-1.5 text-[10px] sm:text-[11px] leading-tight ${toneColor}`}
                  >
                    <span className="shrink-0 text-[9px] text-slate-500">
                      T{String(entry.turn).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 break-words">{entry.text}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Emergency Reactor Fallback if all 4 abilities are unaffordable */}
        {!disabled && !anyMoveUsable && (
          <button
            id="btn-emergency-recharge"
            type="button"
            onClick={onEmergencyRecharge}
            className="glass-panel flex items-center justify-center gap-2 rounded-xl border border-amber-400/50 py-2 text-xs sm:text-sm font-bold tracking-wider text-amber-200 hover:bg-amber-950/50 active:scale-[0.99] transition"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            DIVERT AUXILIARY POWER (+30 REACTOR ENERGY)
          </button>
        )}

        {/* 4-Button Tactical Grid */}
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5 md:grid-cols-4">
          {moves.map((move, index) => {
            const usable = canUseMove(player, move)
            const alreadyUsed = Boolean(move.oneTimeUse && player.usedOneTimeMoves.includes(move.id))
            const insufficientPower = player.reactor < move.powerCost && !alreadyUsed
            const isDisabled = disabled || !usable
            const badge = getTypeBadge(move)

            return (
              <button
                key={move.id}
                id={`move-btn-${index + 1}`}
                type="button"
                disabled={isDisabled}
                title={move.tooltip}
                onClick={() => onSelectMove(move)}
                className={`group glass-panel relative flex flex-col justify-between overflow-hidden rounded-xl p-2 sm:p-2.5 text-left transition-all duration-150 ${
                  isDisabled
                    ? 'cursor-not-allowed opacity-45'
                    : `cursor-pointer ${badge.borderClass} hover:-translate-y-0.5 hover:bg-slate-900/90 active:translate-y-0 active:scale-[0.98]`
                }`}
              >
                {/* Top tactical accent hairline */}
                <span
                  className={`absolute inset-x-0 top-0 h-[2px] opacity-70 transition-opacity group-hover:opacity-100 ${badge.barClass}`}
                />

                {/* Top Row: Type badge + Power cost + Keyboard key */}
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <span
                      className={`font-mono-tech inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${badge.badgeClass}`}
                    >
                      {badge.icon}
                      <span className="hidden xs:inline">{badge.label}</span>
                    </span>
                    <kbd className="font-mono-tech hidden md:inline-flex h-4 w-4 items-center justify-center rounded bg-slate-800/90 text-[10px] font-bold text-slate-400 border border-slate-700/80">
                      {index + 1}
                    </kbd>
                  </div>

                  <span
                    className={`font-mono-tech inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold ${
                      alreadyUsed
                        ? 'bg-slate-800 text-slate-400'
                        : insufficientPower
                          ? 'bg-red-950/90 text-red-400'
                          : 'bg-slate-900/90 text-amber-300'
                    }`}
                  >
                    {alreadyUsed ? (
                      'USED'
                    ) : (
                      <>
                        <Zap className="h-3 w-3 text-amber-400" />
                        {move.powerCost}
                      </>
                    )}
                  </span>
                </div>

                {/* Move Name */}
                <div className="mt-1.5">
                  <div className="font-display text-[11px] sm:text-xs font-bold leading-tight tracking-wide text-slate-100 group-hover:text-white line-clamp-1">
                    {move.name}
                  </div>
                  <div className="mt-0.5 text-[10px] sm:text-[11px] font-medium leading-tight text-slate-400 line-clamp-1">
                    {move.subtitle}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </footer>
  )
}
