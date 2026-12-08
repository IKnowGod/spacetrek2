import { useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  Crosshair,
  Flame,
  Gauge,
  Rocket,
  Shield,
  SkipForward,
  Sparkles,
  Swords,
  Wrench,
  Zap,
} from 'lucide-react'
import { FLEET_FORMATIONS, FORMATION_LIST, SUBSYSTEM_META } from '../data/formations'
import { POWER_STANCE_INFO } from '../data/roguelite'
import {
  canUseMove,
  getDeployBlockReason,
  getEffectiveMoveCost,
  hasAnyDamagedSubsystem,
  isLockedByWeaponsOffline,
} from '../engine/combatEngine'
import type {
  BattleLogEntry,
  FleetFormationId,
  MoveDefinition,
  PowerStance,
  ShipBattleState,
  SubsystemId,
  TargetSubsystem,
  UpgradeId,
} from '../types/game'

interface CommandDeckProps {
  activeShip: ShipBattleState
  lockedEnemy: ShipBattleState
  playerFleet: ShipBattleState[]
  playerReserves: ShipBattleState[]
  moves: MoveDefinition[]
  ultimate?: MoveDefinition
  upgrades: UpgradeId[]
  formation: FleetFormationId
  targetSubsystem: TargetSubsystem
  disabled: boolean
  canWarpInMore: boolean
  canRetreat?: boolean
  logs: BattleLogEntry[]
  onSelectShip: (uid: string) => void
  onSelectMove: (move: MoveDefinition) => void
  onChangeStance: (stance: PowerStance) => void
  onChangeFormation: (formation: FleetFormationId) => void
  onSelectTargetSubsystem: (sub: TargetSubsystem) => void
  onDamageControl: () => void
  onWarpInReserve: (reserveUid: string) => void
  onRetreat?: () => void
  onEndTurn: () => void
  onEmergencyRecharge: () => void
}

const STANCES: PowerStance[] = ['weapons', 'shields', 'impulse']
const TARGET_SUBS: Array<{ id: TargetSubsystem; label: string }> = [
  { id: 'hull', label: 'HULL' },
  { id: 'weapons', label: 'WEP' },
  { id: 'shields', label: 'SHD' },
  { id: 'engines', label: 'ENG' },
  { id: 'reactor', label: 'CORE' },
]

export function CommandDeck({
  activeShip,
  lockedEnemy,
  playerFleet,
  playerReserves,
  moves,
  ultimate,
  upgrades,
  formation,
  targetSubsystem,
  disabled,
  canWarpInMore,
  canRetreat = false,
  logs,
  onSelectShip,
  onSelectMove,
  onChangeStance,
  onChangeFormation,
  onSelectTargetSubsystem,
  onDamageControl,
  onWarpInReserve,
  onRetreat,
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

  const liveFleet = playerFleet.filter((s) => s.hull > 0)
  const ultReady = Boolean(
    ultimate && activeShip.isFlagship && !activeShip.hasActed && canUseMove(activeShip, ultimate, upgrades, playerFleet)
  )
  const anyUsable =
    !activeShip.hasActed &&
    (moves.some((m) => canUseMove(activeShip, m, upgrades, playerFleet)) || ultReady)

  const needsDamageControl =
    hasAnyDamagedSubsystem(activeShip) || activeShip.hull < activeShip.maxHull * 0.85

  const getTypeVisuals = (move: MoveDefinition) => {
    if (move.deployCraft) {
      return {
        icon: Rocket,
        badge: 'border-sky-400/50 bg-sky-950/75 text-sky-200',
        border: 'hover:border-sky-400/75',
        accent: 'text-sky-300',
      }
    }
    if (move.damageType === 'energy') {
      return {
        icon: Zap,
        badge: 'border-cyan-400/45 bg-cyan-950/75 text-cyan-300',
        border: 'hover:border-cyan-400/70',
        accent: 'text-cyan-300',
      }
    }
    if (move.damageType === 'kinetic') {
      return {
        icon: Flame,
        badge: 'border-amber-400/45 bg-amber-950/75 text-amber-300',
        border: 'hover:border-amber-400/70',
        accent: 'text-amber-300',
      }
    }
    return {
      icon: Shield,
      badge: 'border-emerald-400/45 bg-emerald-950/75 text-emerald-300',
      border: 'hover:border-emerald-400/70',
      accent: 'text-emerald-300',
    }
  }

  const activeFormDef = FLEET_FORMATIONS[formation]

  return (
    <footer className="relative z-30 w-full shrink-0 px-2 pb-2 sm:px-4 sm:pb-2.5">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-1">
        {/* ROW 1: FLEET HELM SELECTOR + TACTICAL FORMATION SELECTOR + WARP RESERVES + END TURN */}
        <div className="flex flex-wrap items-center justify-between gap-1">
          {/* Active Fleet Ship Chips */}
          <div className="flex flex-wrap items-center gap-1">
            {liveFleet.map((ship) => {
              const selected = ship.uid === activeShip.uid
              const anyOffline = Object.values(ship.subsystems).some((v) => v <= 0)
              const anyDmg = Object.values(ship.subsystems).some((v) => v < 50)
              return (
                <button
                  key={ship.uid}
                  id={`fleet-chip-${ship.uid}`}
                  type="button"
                  onClick={() => onSelectShip(ship.uid)}
                  title={`${ship.name} (${ship.className}) — Click to take helm`}
                  className={`font-mono-tech flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[9px] sm:text-[10px] font-bold transition ${
                    selected
                      ? 'border-cyan-300 bg-cyan-950/90 text-white shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                      : ship.hasActed
                        ? 'border-slate-800 bg-slate-950/75 text-slate-500 hover:border-slate-600 hover:text-slate-300'
                        : 'border-cyan-500/40 bg-slate-900/90 text-cyan-200 hover:border-cyan-300'
                  }`}
                >
                  {ship.hasActed ? (
                    <CheckCircle2 className="h-3 w-3 text-slate-500" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  )}
                  <span className="max-w-[92px] sm:max-w-[115px] truncate">{ship.name}</span>
                  {anyOffline ? (
                    <span className="rounded bg-red-500/30 px-1 text-[8px] text-red-300">!</span>
                  ) : anyDmg ? (
                    <span className="rounded bg-amber-500/25 px-1 text-[8px] text-amber-300">!</span>
                  ) : null}
                  <span className="text-[9px] text-amber-300">⚡{ship.reactor}</span>
                </button>
              )
            })}
          </div>

          {/* Right: 4 Fleet Formations + Warp Reserve Reinforcements + End Turn */}
          <div className="flex flex-wrap items-center gap-1">
            {/* Real Tactical Fleet Formations */}
            <div
              className="glass-panel-subtle flex items-center gap-0.5 rounded-lg p-0.5"
              role="group"
              aria-label="Fleet Tactical Formation"
              title={`Active Formation — ${activeFormDef.name}: ${activeFormDef.bonuses} (${activeFormDef.tradeoff})`}
            >
              {FORMATION_LIST.map((f) => {
                const isCur = f.id === formation
                return (
                  <button
                    key={f.id}
                    id={`formation-${f.id}`}
                    type="button"
                    disabled={disabled}
                    onClick={() => onChangeFormation(f.id)}
                    title={`${f.name}: ${f.tagline} | ${f.bonuses} | ${f.tradeoff}`}
                    className={`font-mono-tech cursor-pointer rounded px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider transition ${
                      isCur
                        ? 'bg-slate-800 text-white ring-1 ring-white/40 shadow'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                    style={isCur ? { borderBottom: `2px solid ${f.accentColor}`, color: f.accentColor } : undefined}
                  >
                    {f.shortLabel}
                  </button>
                )
              })}
            </div>

            {playerReserves.length > 0 && (
              <div className="relative">
                <button
                  id="btn-warp-reserves"
                  type="button"
                  disabled={disabled || !canWarpInMore}
                  onClick={() => setShowReserveMenu((v) => !v)}
                  title={
                    canWarpInMore
                      ? 'Warp In an extra capital ship from your Fleet Reserves mid-battle!'
                      : 'Reserve warp-in already used this turn or fleet full!'
                  }
                  className={`font-display flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase transition ${
                    canWarpInMore && !disabled
                      ? 'cursor-pointer border-sky-400 bg-sky-500/25 text-sky-100 shadow-[0_0_14px_rgba(56,189,248,0.4)] hover:bg-sky-500/35'
                      : 'cursor-not-allowed border-slate-700 bg-slate-900/70 text-slate-500'
                  }`}
                >
                  <Rocket className="h-3 w-3 text-sky-300" />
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

            {!disabled && canRetreat && onRetreat && (
              <button
                id="btn-retreat"
                type="button"
                onClick={onRetreat}
                title="Emergency Warp Retreat: Escape back to the Sector Star Chart with surviving ships (+10 Threat, -8 Morale) so you can repair or re-route!"
                className="font-mono-tech flex cursor-pointer items-center gap-1 rounded-lg border border-amber-500/45 bg-amber-950/55 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-amber-200 hover:border-amber-300 hover:bg-amber-900/60 transition"
              >
                <span>↩</span>
                <span className="hidden sm:inline">RETREAT</span>
              </button>
            )}

            {!disabled && (
              <button
                id="btn-end-turn"
                type="button"
                onClick={onEndTurn}
                title="End Fleet Turn early and let Enemy Armada act"
                className="font-mono-tech flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/85 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-slate-300 hover:border-amber-400/50 hover:text-amber-200 transition"
              >
                <SkipForward className="h-3 w-3" />
                <span className="hidden sm:inline">END TURN</span>
              </button>
            )}
          </div>
        </div>

        {/* ROW 2: SUBSYSTEM TARGETING + POWER ALLOCATION + DAMAGE CONTROL + OVERDRIVE + LOG */}
        <div className="flex flex-wrap items-stretch gap-1 sm:flex-nowrap">
          {/* Precision Subsystem Targeting Selector */}
          <div
            className="glass-panel-subtle flex shrink-0 items-center gap-0.5 rounded-lg p-0.5"
            role="group"
            aria-label="Target Enemy Subsystem"
          >
            <span className="font-mono-tech hidden md:flex items-center gap-0.5 px-1 text-[8px] font-bold text-rose-300 uppercase">
              <Crosshair className="h-2.5 w-2.5" />
              AIM
            </span>
            {TARGET_SUBS.map((item) => {
              const active = targetSubsystem === item.id
              const enemyVal =
                item.id === 'hull' ? null : Math.round(lockedEnemy.subsystems[item.id as SubsystemId])
              const meta = item.id === 'hull' ? null : SUBSYSTEM_META[item.id as SubsystemId]
              return (
                <button
                  key={item.id}
                  id={`aim-${item.id}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectTargetSubsystem(item.id)}
                  title={
                    meta
                      ? `Target ${lockedEnemy.name}'s ${meta.name} (${enemyVal}%): <50% ${meta.damagedEffect} | 0% ${meta.offlineEffect}`
                      : 'Target Main Hull & Armor (100% standard accuracy & full hull damage)'
                  }
                  className={`font-mono-tech flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-1 text-[9px] font-extrabold transition ${
                    active
                      ? item.id === 'hull'
                        ? 'bg-slate-700 text-white ring-1 ring-white/40'
                        : 'bg-rose-500/30 text-rose-100 ring-1 ring-rose-400'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                >
                  <span>{item.label}</span>
                  {enemyVal !== null && enemyVal <= 0 && (
                    <span className="text-[7px] text-red-400">✕</span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Bridge Power Stance (Q/W/E) */}
          <div
            className="glass-panel-subtle flex shrink-0 items-center gap-0.5 rounded-lg p-0.5"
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
                  className={`font-mono-tech flex cursor-pointer items-center gap-0.5 rounded border px-1.5 py-1 text-[9px] font-bold tracking-wider transition ${
                    active
                      ? info.colorClass
                      : 'border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  <Icon className="h-2.5 w-2.5" />
                  <span>{info.short}</span>
                </button>
              )
            })}
          </div>

          {/* Engineering Damage Control Button (repairs offline subsystems & seals hull fires!) */}
          <button
            id="btn-damage-control"
            type="button"
            disabled={disabled || activeShip.hasActed || !needsDamageControl}
            onClick={onDamageControl}
            title="Engineering Damage Control (22⚡): Restores +60% to ALL damaged/offline subsystems, extinguishes Plasma Burn, and patches +12% Hull."
            className={`font-mono-tech flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[9px] font-extrabold tracking-wider uppercase transition ${
              !disabled && !activeShip.hasActed && needsDamageControl
                ? 'cursor-pointer border-emerald-400/70 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/35'
                : 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
            }`}
          >
            <Wrench className="h-3 w-3" />
            <span>REPAIR</span>
          </button>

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
              className={`relative flex shrink-0 items-center gap-1.5 overflow-hidden rounded-lg border px-2 py-1 transition-all ${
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
              <Sparkles className={`relative h-3 w-3 shrink-0 ${ultReady ? 'animate-pulse text-yellow-300' : 'text-amber-400/70'}`} />
              <div className="relative text-left">
                <div className="font-display text-[9px] font-extrabold tracking-wider uppercase leading-none">
                  {ultReady ? 'ULT READY' : 'OVERDRIVE'}
                </div>
                <div className="font-mono-tech text-[8px] leading-tight opacity-85">
                  {ultReady ? 'FREE [5]' : `${Math.round(activeShip.overdrive)}%`}
                </div>
              </div>
            </button>
          )}

          {/* Scrolling Battle Log */}
          <div
            ref={tickerRef}
            aria-live="polite"
            className="glass-panel-subtle thin-scroll h-[38px] min-w-[160px] flex-1 overflow-y-auto rounded-lg px-2 py-0.5"
          >
            {logs.length === 0 ? (
              <p className="font-mono-tech text-[9px] sm:text-[10px] leading-[15px] text-slate-400">
                Set Formation, pick an enemy Subsystem to cripple, and command each ship!
              </p>
            ) : (
              logs.slice(-6).map((entry) => (
                <p
                  key={entry.id}
                  className={`font-mono-tech text-[9px] sm:text-[10px] leading-[15px] ${
                    entry.tone === 'crit'
                      ? 'text-yellow-300 font-semibold'
                      : entry.tone === 'player'
                        ? 'text-cyan-200'
                        : entry.tone === 'enemy'
                          ? 'text-rose-300'
                          : entry.tone === 'alert'
                            ? 'text-amber-300 font-semibold'
                            : 'text-slate-300'
                  }`}
                >
                  <span className="mr-1 text-slate-500">T{String(entry.turn).padStart(2, '0')}</span>
                  {entry.text}
                </p>
              ))
            )}
          </div>
        </div>

        {/* ROW 3: 4 TACTICAL MOVES FOR CURRENTLY SELECTED SHIP */}
        {!anyUsable && !disabled && !activeShip.hasActed ? (
          <div className="grid grid-cols-1">
            <button
              type="button"
              onClick={onEmergencyRecharge}
              className="glass-panel flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/50 py-2.5 text-amber-200 hover:bg-amber-950/40"
            >
              <Zap className="h-4 w-4 text-amber-400" />
              <span className="font-display text-xs font-bold tracking-wider uppercase">
                {activeShip.name}: Divert Auxiliary Power (+30 Reactor)
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {moves.map((move, idx) => {
              const effectiveCost = getEffectiveMoveCost(activeShip, move, upgrades)
              const deployBlock = getDeployBlockReason(activeShip, move, playerFleet)
              const weaponsLocked = isLockedByWeaponsOffline(activeShip, move)
              const usable =
                !activeShip.hasActed && canUseMove(activeShip, move, upgrades, playerFleet)
              const usedOneTime = Boolean(move.oneTimeUse && activeShip.usedOneTimeMoves.includes(move.id))
              const notEnoughPower = !weaponsLocked && !deployBlock && !usedOneTime && activeShip.reactor < effectiveCost
              const visuals = getTypeVisuals(move)
              const Icon = visuals.icon
              const isDisabled = disabled || !usable

              return (
                <button
                  key={move.id}
                  id={`move-btn-${idx + 1}`}
                  type="button"
                  disabled={isDisabled}
                  title={
                    weaponsLocked
                      ? 'WEAPONS OFFLINE! Run Engineering REPAIR to re-enable Heavy Torpedoes!'
                      : move.tooltip
                  }
                  onClick={() => onSelectMove(move)}
                  className={`glass-panel group relative flex min-h-[58px] sm:min-h-[66px] flex-col justify-between rounded-xl px-2.5 py-1.5 text-left transition-all duration-150 ${
                    isDisabled
                      ? 'cursor-not-allowed opacity-45'
                      : `cursor-pointer ${visuals.border} hover:-translate-y-0.5 hover:bg-slate-900/95 active:translate-y-0`
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`inline-flex h-5 w-5 items-center justify-center rounded-md border ${visuals.badge}`}>
                        <Icon className="h-3 w-3" />
                      </span>
                      <kbd className="font-mono-tech hidden sm:inline-block rounded bg-slate-800/90 px-1.5 py-0.5 text-[9px] font-bold text-slate-400">
                        {idx + 1}
                      </kbd>
                    </div>

                    {activeShip.hasActed ? (
                      <span className="font-mono-tech rounded bg-slate-800 px-1.5 py-0.5 text-[8px] font-bold text-slate-400">
                        ACTED
                      </span>
                    ) : weaponsLocked ? (
                      <span className="font-mono-tech rounded bg-red-950/90 px-1.5 py-0.5 text-[8px] font-bold text-red-300 border border-red-500/40">
                        WEP OFF
                      </span>
                    ) : deployBlock ? (
                      <span className="font-mono-tech rounded bg-sky-950/90 px-1.5 py-0.5 text-[8px] font-bold text-sky-300 border border-sky-400/35">
                        {deployBlock}
                      </span>
                    ) : usedOneTime ? (
                      <span className="font-mono-tech rounded bg-slate-800 px-1.5 py-0.5 text-[8px] font-bold text-slate-400">
                        DETACHED
                      </span>
                    ) : (
                      <span
                        className={`font-mono-tech flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          notEnoughPower ? 'bg-red-950/80 text-red-300' : 'bg-slate-900/90 text-amber-300'
                        }`}
                      >
                        <Zap className="h-2.5 w-2.5 fill-current" />
                        {effectiveCost}
                      </span>
                    )}
                  </div>

                  <div className="mt-1">
                    <div className="font-display truncate text-[11px] sm:text-xs font-bold tracking-wide text-slate-100">
                      {move.name}
                    </div>
                    <div className={`font-mono-tech truncate text-[9px] ${visuals.accent} opacity-90`}>
                      {move.baseDamage > 0 && targetSubsystem !== 'hull'
                        ? `Aiming ${SUBSYSTEM_META[targetSubsystem].short} • ${move.subtitle}`
                        : move.subtitle}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </footer>
  )
}
