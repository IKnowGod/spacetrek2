import { AlertTriangle, Cpu, Shield, ShieldAlert, Skull, Zap } from 'lucide-react'
import { SUBSYSTEM_META } from '../data/formations'
import { UPGRADE_CATALOG } from '../data/roguelite'
import type { ShipBattleState, SubsystemId, TargetSubsystem, UpgradeId } from '../types/game'

interface ShipHudProps {
  ship: ShipBattleState
  align: 'left' | 'right'
  isActiveTurn?: boolean
  upgrades?: UpgradeId[]
  selectedTargetSubsystem?: TargetSubsystem
  onClickSubsystem?: (sub: SubsystemId) => void
}

const SUB_KEYS: SubsystemId[] = ['weapons', 'shields', 'engines', 'reactor']

export function ShipHud({
  ship,
  align,
  isActiveTurn = false,
  upgrades = [],
  selectedTargetSubsystem,
  onClickSubsystem,
}: ShipHudProps) {
  const shieldPct =
    ship.maxShields > 0 ? Math.max(0, Math.min(100, (ship.shields / ship.maxShields) * 100)) : 0
  const armorPct =
    ship.maxArmor > 0 ? Math.max(0, Math.min(100, (ship.armor / ship.maxArmor) * 100)) : 0
  const hullPct =
    ship.maxHull > 0 ? Math.max(0, Math.min(100, (ship.hull / ship.maxHull) * 100)) : 0
  const reactorPct =
    ship.maxReactor > 0 ? Math.max(0, Math.min(100, (ship.reactor / ship.maxReactor) * 100)) : 0

  const isLowHull = hullPct > 0 && hullPct <= 25
  const hullColorClass =
    hullPct > 55
      ? 'from-emerald-500 to-emerald-400'
      : hullPct > 25
        ? 'from-amber-500 to-yellow-400'
        : 'from-red-600 to-rose-400'

  const isRight = align === 'right'

  return (
    <div
      className={`glass-panel relative min-w-0 w-full sm:max-w-[345px] rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 transition-all duration-300 ${
        isLowHull
          ? 'ring-1 ring-red-500/60'
          : ship.isBoss
            ? 'ring-1 ring-emerald-400/55'
            : isActiveTurn
              ? 'ring-1 ring-cyan-400/45'
              : ''
      }`}
    >
      {/* Header row */}
      <div className={`flex items-baseline justify-between gap-1 ${isRight ? 'flex-row-reverse text-right' : ''}`}>
        <div className="min-w-0 flex-1">
          <div className={`flex items-center gap-1 ${isRight ? 'flex-row-reverse' : ''}`}>
            {ship.isBoss ? (
              <Skull className="h-3 w-3 shrink-0 text-emerald-400" />
            ) : (
              <span
                className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                  ship.side === 'player' ? 'bg-cyan-400' : 'bg-rose-400'
                }`}
              />
            )}
            <h2 className="font-display truncate text-[11px] sm:text-sm font-bold tracking-wide sm:tracking-wider text-slate-100 uppercase">
              {ship.name}
            </h2>
            {isLowHull && (
              <AlertTriangle className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 animate-pulse text-red-400" />
            )}
          </div>
          <p className="truncate text-[9px] sm:text-[10px] font-semibold tracking-wide text-slate-400">
            {ship.className}
            <span className="hidden sm:inline text-slate-500"> • {ship.registry}</span>
          </p>
        </div>

        <div
          className="font-mono-tech flex shrink-0 items-center gap-0.5 rounded-md bg-slate-900/90 px-1 py-0.5 sm:px-1.5 text-[9px] sm:text-[11px] font-bold text-amber-300 border border-amber-400/20"
          title={`Reactor Power: ${ship.reactor}/${ship.maxReactor} (+${ship.reactorRegen}/turn)`}
        >
          <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400 fill-amber-400/40" />
          <span>{ship.reactor}</span>
        </div>
      </div>

      {/* Stat Bars */}
      <div className="mt-1 space-y-1">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <span className="font-mono-tech w-6 sm:w-8 shrink-0 text-[8px] sm:text-[9px] font-semibold tracking-wider text-cyan-300 uppercase">
            SHD
          </span>
          <div className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-900/95 ring-1 ring-white/5">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                ship.faction === 'borg' || ship.faction === 'romulan'
                  ? 'bg-gradient-to-r from-emerald-600 via-emerald-400 to-green-200'
                  : 'bg-gradient-to-r from-sky-500 via-cyan-400 to-cyan-200'
              }`}
              style={{ width: `${shieldPct}%` }}
            />
          </div>
          <span className="font-mono-tech w-11 sm:w-14 shrink-0 text-right text-[8px] sm:text-[9px] font-semibold text-cyan-200">
            {Math.ceil(ship.shields)}/{ship.maxShields}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <span className="font-mono-tech w-6 sm:w-8 shrink-0 text-[8px] sm:text-[9px] font-semibold tracking-wider text-amber-300 uppercase">
            ARM
          </span>
          <div className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-900/95 ring-1 ring-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 transition-all duration-500 ease-out"
              style={{ width: `${armorPct}%` }}
            />
          </div>
          <span className="font-mono-tech w-11 sm:w-14 shrink-0 text-right text-[8px] sm:text-[9px] font-semibold text-amber-200">
            {Math.ceil(ship.armor)}/{ship.maxArmor}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <span className="font-mono-tech w-6 sm:w-8 shrink-0 text-[8px] sm:text-[9px] font-semibold tracking-wider text-emerald-300 uppercase">
            HUL
          </span>
          <div className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-900/95 ring-1 ring-white/5">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${hullColorClass} transition-all duration-500 ease-out ${
                isLowHull ? 'animate-pulse' : ''
              }`}
              style={{ width: `${hullPct}%` }}
            />
          </div>
          <span
            className={`font-mono-tech w-11 sm:w-14 shrink-0 text-right text-[8px] sm:text-[9px] font-bold ${
              isLowHull ? 'text-red-400' : 'text-slate-200'
            }`}
          >
            {Math.ceil(ship.hull)}/{ship.maxHull}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <span className="font-mono-tech w-6 sm:w-8 shrink-0 text-[8px] sm:text-[9px] font-semibold tracking-wider text-slate-400 uppercase">
            PWR
          </span>
          <div className="relative h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-900/95">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-200 transition-all duration-400"
              style={{ width: `${reactorPct}%` }}
            />
          </div>
          <span
            className="font-mono-tech shrink-0 text-right text-[8px] sm:text-[9px] text-slate-300"
            title="Live Evasion Chance (ships with high EVA dodge attacks; Destroyed Engines = 0% EVA)"
          >
            <span className="text-sky-300 font-bold">
              EVA {ship.subsystems.engines < 50 ? 0 : ship.baseEvasion}%
            </span>
            <span className="hidden sm:inline text-slate-500"> • +{ship.reactorRegen}/t</span>
          </span>
        </div>
      </div>

      {/* Live 4-Subsystem Integrity Telemetry Strip (clickable on Enemy HUD to target!) */}
      <div className="mt-1.5 grid grid-cols-4 gap-1">
        {SUB_KEYS.map((key) => {
          const val = Math.round(ship.subsystems[key])
          const meta = SUBSYSTEM_META[key]
          const isOffline = val <= 0
          const isDamaged = val > 0 && val < 50
          const isTargeted = Boolean(onClickSubsystem && selectedTargetSubsystem === key)

          const statusClass = isOffline
            ? 'border-red-500/80 bg-red-950/90 text-red-200 animate-pulse'
            : isDamaged
              ? 'border-amber-400/70 bg-amber-950/80 text-amber-200'
              : 'border-slate-700/75 bg-slate-900/80 text-slate-300'

          const content = (
            <>
              <span className="font-mono-tech text-[7px] sm:text-[8px] font-extrabold tracking-wider">
                {meta.short}
              </span>
              <span className="font-mono-tech text-[7px] sm:text-[8px] font-bold">
                {isOffline ? 'OFF' : `${val}%`}
              </span>
            </>
          )

          return onClickSubsystem ? (
            <button
              key={key}
              type="button"
              onClick={() => onClickSubsystem(key)}
              title={`Click to target ${ship.name}'s ${meta.name} (${val}%). <50%: ${meta.damagedEffect} | 0%: ${meta.offlineEffect}`}
              className={`flex cursor-pointer items-center justify-between rounded border px-1 py-0.5 transition ${statusClass} ${
                isTargeted ? 'ring-1 ring-amber-300 border-amber-300 bg-amber-950/90 text-amber-100' : 'hover:border-rose-400/70'
              }`}
            >
              {content}
            </button>
          ) : (
            <div
              key={key}
              title={`${meta.name}: ${val}%. <50%: ${meta.damagedEffect} | 0%: ${meta.offlineEffect}`}
              className={`flex items-center justify-between rounded border px-1 py-0.5 ${statusClass}`}
            >
              {content}
            </div>
          )
        })}
      </div>

      {/* Status Effect Badges + Installed Tech Upgrades */}
      {(ship.statuses.length > 0 || upgrades.length > 0) && (
        <div
          className={`mt-1 flex flex-wrap gap-1 ${isRight ? 'justify-end' : 'justify-start'}`}
        >
          {ship.statuses.map((st) => (
            <span
              key={st.id}
              title={`${st.name}: ${st.description} (${st.turnsRemaining}t)`}
              className={`font-mono-tech inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[8px] sm:text-[9px] font-semibold tracking-tight ${
                st.isBuff
                  ? 'bg-cyan-950/85 text-cyan-200 border border-cyan-400/30'
                  : 'bg-red-950/85 text-rose-200 border border-rose-500/35'
              }`}
            >
              {st.isBuff ? (
                <Shield className="h-2.5 w-2.5 text-cyan-400" />
              ) : (
                <ShieldAlert className="h-2.5 w-2.5 text-rose-400" />
              )}
              <span>{st.shortLabel}</span>
              <span className="opacity-70">{st.turnsRemaining}t</span>
            </span>
          ))}
          {upgrades.map((uid) => {
            const u = UPGRADE_CATALOG[uid]
            return (
              <span
                key={uid}
                title={`${u.name}: ${u.description}`}
                className="font-mono-tech inline-flex items-center gap-0.5 rounded bg-amber-950/75 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-semibold text-amber-200 border border-amber-400/30"
              >
                <Cpu className="h-2.5 w-2.5 text-amber-400" />
                <span className="hidden sm:inline">{u.name}</span>
                <span className="sm:hidden">{u.shortTag.split(' ')[0]}</span>
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
