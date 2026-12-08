import { useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  Crosshair,
  Flame,
  Gauge,
  Rocket,
  Shield,
  ShieldPlus,
  SkipForward,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react'
import { POWER_STANCE_INFO } from '../data/roguelite'
import { canUseMove, getDeployBlockReason, getEffectiveMoveCost } from '../engine/combatEngine'
import type {
  BattleLogEntry,
  MoveDefinition,
  PowerStance,
  ShipBattleState,
  UpgradeId,
} from '../types/game'

interface CommandDeckProps {
  activeShip: ShipBattleState
  playerFleet: ShipBattleState[]
  playerReserves: ShipBattleState[]
  moves: [MoveDefinition, MoveDefinition, MoveDefinition, MoveDefinition]
  ultimate?: MoveDefinition
  upgrades: UpgradeId[]
  disabled: boolean
  logs: BattleLogEntry[]
  onSelectShip: (uid: string) => void
  onSelectMove: (move: MoveDefinition) => void
  onChangeStance: (stance: PowerStance) => void
  onWarpInReserve: (reserveUid: string) => void
  onEndTurn: () => void
  onEmergencyRecharge: () => void
}

const STANCES: PowerStance[] = ['weapons', 'shields', 'impulse']

export function CommandDeck({
  activeShip,
  playerFleet,
  playerReserves,
  moves,
  ultimate,
  upgrades,
  disabled,
  logs,
  onSelectShip,
  onSelectMove,
  onChangeStance,
  onWarpInReserve,
  onEndTurn,
  onEmergencyRecharge,
}: CommandDeckProps) {
  const tickerRef = useRef<HTMLDivElement | null>(null)
  const [showReserveMenu, setShowReserveMenu] = useState(false)

  useEffect(() => {
    if (tickerRef.current) {
      tickerRef.current.scrollTop = tickerRef.current.scrollHeight
    }
  }, [logs])

  const liveCapitalShips = playerFleet.filter((s) => s.hull > 0 && !s.parentUid)
  const canWarpInMore = !disabled && playerReserves.length > 0 && liveCapitalShips.length < 4

  const anyMoveUsable =
    !activeShip.hasActed &&
    (moves.some((m) => canUseMove(activeShip, m, upgrades, playerFleet)) ||
      Boolean(ultimate && canUseMove(activeShip, ultimate, upgrades, playerFleet)))

  const ultReady = Boolean(ultimate && activeShip.isFlagship && activeShip.overdrive >= 100 && !activeShip.hasActed)

  const getTypeBadge = (move: MoveDefinition) => {
    if (move.deployCraft) {
      return {
        label: move.deployCraft.isCorvetteSplit ? 'CORVETTE' : 'LAUNCH',
        icon: <Rocket className="h-3.5 w-3.5 text-sky-300" />,
        borderClass: 'hover:border-sky-400/70 focus-visible:border-sky-400',
        badgeClass: 'bg-sky-950/90 text-sky-300 border-sky-400/35',
        barClass: 'bg-sky-400',
      }
    }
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
        label: 'MISSILE',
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
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-1.5">
        {/* ROW 1: DIRECT PER-SHIP FLEET HELM SELECTOR + WARP-IN RESERVES + END TURN */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {/* Clickable Active Fleet Ships (Control EVERY ship!) */}
          <div className="flex flex-wrap items-center gap-1">
            {playerFleet
              .filter((s) => s.hull > 0)
              .map((ship) => {
                const isSelected = ship.uid === activeShip.uid
                return (
                  <button
                    key={ship.uid}
                    id={`helm-ship-${ship.slotIndex}`}
                    type="button"
                    onClick={() => onSelectShip(ship.uid)}
                    className={`font-mono-tech flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-950/85 text-white shadow-[0_0_12px_rgba(34,211,238,0.35)]'
                        : ship.hasActed
                          ? 'border-slate-800 bg-slate-950/75 text-slate-500 hover:text-slate-300'
                          : 'border-cyan-500/40 bg-slate-900/85 text-cyan-200 hover:border-cyan-300'
                    }`}
                  >
                    {ship.hasActed ? (
                      <CheckCircle2 className="h-3 w-3 text-slate-500" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                    )}
                    <span className="max-w-[100px] truncate">{ship.name}</span>
                    <span className="text-[9px] text-amber-300">⚡{ship.reactor}</span>
                  </button>
                )
              })}
          </div>

          {/* Right: WARP-IN RESERVE FLEET BUTTON + END FLEET TURN */}
          <div className="relative flex items-center gap-1.5">
            {playerReserves.length > 0 && (
              <div className="relative">
                <button
                  id="btn-warp-reserves"
                  type="button"
                  disabled={!canWarpInMore}
                  onClick={() => setShowReserveMenu((v) => !v)}
                  title={
                    canWarpInMore
                      ? 'Warp in a Reserve ship from your Task Force directly onto the battlefield!'
                      : 'Maximum 4 active capital ships on screen — warp in a reserve ship when a slot opens!'
                  }
                  className={`font-display flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-extrabold tracking-wider uppercase transition ${
                    canWarpInMore
                      ? 'cursor-pointer border-sky-400 bg-sky-500/25 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.4)] hover:bg-sky-500/35'
                      : 'cursor-not-allowed border-slate-700 bg-slate-900/70 text-slate-500'
                  }`}
                >
                  <Rocket className="h-3.5 w-3.5 text-sky-300" />
                  <span>Warp In ({playerReserves.length})</span>
                </button>

                {showReserveMenu && canWarpInMore && (
                  <div className="glass-panel absolute bottom-full right-0 z-50 mb-1.5 w-60 rounded-xl p-2 shadow-2xl">
                    <div className="font-mono-tech mb-1 text-[9px] font-bold tracking-widest text-sky-300 uppercase">
                      Warp Reserve Reinforcements
                    </div>
                    <div className="space-y-1">
                      {playerReserves.map((res) => (
                        <button
                          key={res.uid}
                          type="button"
                          onClick={() => {
                            setShowReserveMenu(false)
                            onWarpInReserve(res.uid)
                          }}
                          className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-sky-500/35 bg-slate-900/90 px-2.5 py-1.5 text-left hover:border-sky-300 hover:bg-sky-950/60 transition"
                        >
                          <div>
                            <div className="font-display text-[11px] font-bold text-white">
                              {res.name}
                            </div>
                            <div className="font-mono-tech text-[9px] text-slate-400">
                              {res.className} • HULL {Math.ceil(res.hull)}/{res.maxHull}
                            </div>
                          </div>
                          <span className="font-mono-tech text-[10px] font-bold text-sky-300">
                            WARP →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!disabled && (
              <button
                id="btn-end-turn"
                type="button"
                onClick={onEndTurn}
                title="End Fleet Turn early and let Enemy Armada act"
                className="font-mono-tech flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/85 px-2 py-1 text-[10px] font-bold text-slate-300 hover:border-amber-400/50 hover:text-amber-200 transition"
              >
                <SkipForward className="h-3 w-3" />
                <span className="hidden sm:inline">END TURN</span>
              </button>
            )}
          </div>
        </div>

        {/* ROW 2: POWER ALLOCATION + OVERDRIVE ULTIMATE + BATTLE LOG */}
        <div className="flex flex-wrap items-stretch gap-1.5 sm:flex-nowrap">
          <div
            className="glass-panel-subtle flex shrink-0 items-center gap-1 rounded-lg p-1"
            role="group"
            aria-label="Bridge Power Allocation"
          >
            {STANCES.map((stance, idx) => {
              const info = POWER_STANCE_INFO[stance]
              const active = activeShip.stance === stance
              const keyHint = idx === 0 ? 'Q' : idx === 1 ? 'W' : 'E'
              const Icon = stance === 'weapons' ? Swords : stance === 'shields' ? Shield : Gauge
              return (
                <button
                  key={stance}
                  id={`stance-${stance}`}
                  type="button"
                  aria-pressed={active}
                  disabled={disabled}
                  title={`Route ${activeShip.name} Power to ${info.label} (${keyHint}): ${info.effect}`}
                  onClick={() => onChangeStance(stance)}
                  className={`font-mono-tech flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold tracking-wider transition ${
                    active
                      ? info.colorClass
                      : 'border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{info.short}</span>
                  <kbd className="hidden lg:inline text-[8px] opacity-65">{keyHint}</kbd>
                </button>
              )
            })}
          </div>

          {ultimate && activeShip.isFlagship && (
            <button
              id="btn-ultimate"
              type="button"
              disabled={disabled || !ultReady}
              title={
                ultReady
                  ? `${ultimate.name} (Key 5 / Space): ${ultimate.tooltip}`
                  : `Overdrive ${Math.round(activeShip.overdrive)}% — Deal damage or Shield Break to reach 100%!`
              }
              onClick={() => ultReady && onSelectMove(ultimate)}
              className={`relative flex shrink-0 items-center gap-2 overflow-hidden rounded-lg border px-2.5 py-1 transition-all ${
                ultReady && !disabled
                  ? 'cursor-pointer border-amber-300 bg-gradient-to-r from-amber-500/30 via-yellow-400/25 to-cyan-500/30 text-yellow-100 shadow-[0_0_20px_rgba(250,204,21,0.45)] hover:scale-[1.02]'
                  : 'glass-panel-subtle cursor-not-allowed border-slate-700/70 text-slate-400'
              }`}
            >
              {!ultReady && (
                <span
                  className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500/25 to-cyan-400/25 transition-all duration-500"
                  style={{ width: `${Math.min(100, activeShip.overdrive)}%` }}
                />
              )}
              <Sparkles className={`relative h-3.5 w-3.5 shrink-0 ${ultReady ? 'animate-pulse text-yellow-300' : 'text-amber-400/70'}`} />
              <div className="relative text-left">
                <div className="font-display text-[10px] font-extrabold tracking-wider uppercase leading-none">
                  {ultReady ? ultimate.name : 'OVERDRIVE'}
                </div>
                <div className="font-mono-tech text-[9px] leading-tight opacity-85">
                  {ultReady ? 'READY • FREE [5]' : `${Math.round(activeShip.overdrive)}% CHARGED`}
                </div>
              </div>
            </button>
          )}

          {/* Scrolling Battle Log */}
          <div
            ref={tickerRef}
            aria-live="polite"
            className="glass-panel-subtle thin-scroll h-[42px] min-w-[180px] flex-1 overflow-y-auto rounded-lg px-2.5 py-1"
          >
            {logs.length === 0 ? (
              <p className="font-mono-tech text-[10px] leading-[16px] text-slate-400">
                Select any active Federation ship above or click it on screen to issue orders.
              </p>
            ) : (
              <div className="space-y-0.5">
                {logs.slice(-18).map((entry) => {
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
                      className={`font-mono-tech flex items-baseline gap-1.5 text-[10px] leading-[15px] ${toneColor}`}
                    >
                      <span className="shrink-0 text-[9px] text-slate-500">T{String(entry.turn).padStart(2, '0')}</span>
                      <span className="min-w-0 break-words">{entry.text}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Emergency Reactor Fallback */}
        {!disabled && !activeShip.hasActed && !anyMoveUsable && (
          <button
            id="btn-emergency-recharge"
            type="button"
            onClick={onEmergencyRecharge}
            className="glass-panel flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/50 py-1.5 text-xs font-bold tracking-wider text-amber-200 hover:bg-amber-950/50 transition"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            DIVERT {activeShip.name.toUpperCase()} AUXILIARY POWER (+30⚡)
          </button>
        )}

        {/* ROW 3: ACTIVE SHIP'S 4 TACTICAL COMMAND BUTTONS */}
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2 md:grid-cols-4">
          {moves.map((move, index) => {
            const cost = getEffectiveMoveCost(activeShip, move, upgrades)
            const discounted = cost < move.powerCost
            const deployBlock = getDeployBlockReason(activeShip, move, playerFleet)
            const usable = !activeShip.hasActed && canUseMove(activeShip, move, upgrades, playerFleet)
            const alreadyUsed = Boolean(move.oneTimeUse && activeShip.usedOneTimeMoves.includes(move.id))
            const insufficientPower = activeShip.reactor < cost && !alreadyUsed && !deployBlock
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
                    : `cursor-pointer ${badge.borderClass} hover:-translate-y-0.5 hover:bg-slate-900/90 active:scale-[0.98]`
                }`}
              >
                <span className={`absolute inset-x-0 top-0 h-[2px] opacity-70 group-hover:opacity-100 ${badge.barClass}`} />

                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <span className={`font-mono-tech inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${badge.badgeClass}`}>
                      {badge.icon}
                      <span className="hidden xs:inline">{badge.label}</span>
                    </span>
                    <kbd className="font-mono-tech hidden md:inline-flex h-4 w-4 items-center justify-center rounded bg-slate-800/90 text-[10px] font-bold text-slate-400 border border-slate-700/80">
                      {index + 1}
                    </kbd>
                  </div>

                  <span
                    className={`font-mono-tech inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold ${
                      deployBlock
                        ? 'bg-sky-950/90 text-sky-300'
                        : alreadyUsed || activeShip.hasActed
                          ? 'bg-slate-800 text-slate-400'
                          : insufficientPower
                            ? 'bg-red-950/90 text-red-400'
                            : discounted
                              ? 'bg-emerald-950/90 text-emerald-300'
                              : 'bg-slate-900/90 text-amber-300'
                    }`}
                  >
                    {deployBlock ? (
                      deployBlock
                    ) : activeShip.hasActed ? (
                      'ACTED'
                    ) : alreadyUsed ? (
                      'USED'
                    ) : (
                      <>
                        <Zap className="h-3 w-3 text-amber-400" />
                        {cost}
                      </>
                    )}
                  </span>
                </div>

                <div className="mt-1">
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
