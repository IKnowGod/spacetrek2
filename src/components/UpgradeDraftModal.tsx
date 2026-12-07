import { Cpu, Shield, Sparkles, Swords, Wrench } from 'lucide-react'
import { SHIP_CLASSES } from '../data/ships'
import type { SectorEncounter } from '../data/roguelite'
import type { ShipBattleState, UpgradeDefinition, UpgradeId } from '../types/game'
import { StarshipSvg } from './StarshipSvg'

interface UpgradeDraftModalProps {
  clearedSector: number
  player: ShipBattleState
  choices: UpgradeDefinition[]
  nextEncounter: SectorEncounter
  onPickUpgrade: (id: UpgradeId) => void
}

export function UpgradeDraftModal({
  clearedSector,
  player,
  choices,
  nextEncounter,
  onPickUpgrade,
}: UpgradeDraftModalProps) {
  const nextEnemyDef = SHIP_CLASSES[nextEncounter.enemyClassId]
  const hullAfterRepair = Math.min(player.maxHull, Math.round(player.hull + player.maxHull * 0.4))

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-3 py-3 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-draft-title"
    >
      <div className="glass-panel flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="font-mono-tech flex items-center gap-1.5 text-[10px] sm:text-xs font-bold tracking-widest text-emerald-400 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Sector {clearedSector} Cleared • Spacedock Refit Online
            </div>
            <h2
              id="upgrade-draft-title"
              className="font-display mt-0.5 text-lg sm:text-2xl font-extrabold tracking-wider text-white uppercase"
            >
              Select Starship Tech Upgrade
            </h2>
          </div>

          <div className="font-mono-tech flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/50 px-2.5 py-1.5 text-[10px] sm:text-xs text-emerald-200">
            <Wrench className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              Field Repair: Full Shields • Hull → <strong>{hullAfterRepair}/{player.maxHull}</strong>
            </span>
          </div>
        </div>

        {/* 3 Upgrade Cards */}
        <div className="thin-scroll mt-3.5 grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-3 sm:gap-3">
          {choices.map((upg, idx) => {
            const rarityStyles =
              upg.rarity === 'prototype'
                ? 'border-amber-400/50 hover:border-amber-300 bg-amber-950/20'
                : upg.rarity === 'rare'
                  ? 'border-cyan-400/45 hover:border-cyan-300 bg-cyan-950/20'
                  : 'border-slate-700/80 hover:border-cyan-400/60 bg-slate-900/70'

            const rarityBadge =
              upg.rarity === 'prototype'
                ? 'bg-amber-950 text-amber-300 border-amber-400/40'
                : upg.rarity === 'rare'
                  ? 'bg-cyan-950 text-cyan-300 border-cyan-400/40'
                  : 'bg-slate-800 text-slate-300 border-slate-600'

            const CategoryIcon =
              upg.category === 'offense' ? Swords : upg.category === 'defense' ? Shield : Cpu

            return (
              <button
                key={upg.id}
                id={`upgrade-card-${idx + 1}`}
                type="button"
                onClick={() => onPickUpgrade(upg.id)}
                className={`group flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_0_24px_rgba(34,211,238,0.18)] active:scale-[0.98] ${rarityStyles}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono-tech inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase ${rarityBadge}`}
                    >
                      <CategoryIcon className="h-3 w-3" />
                      {upg.rarity}
                    </span>
                    <span className="font-mono-tech text-[10px] font-bold text-cyan-300">
                      {upg.shortTag}
                    </span>
                  </div>

                  <h3 className="font-display mt-2.5 text-sm sm:text-base font-bold tracking-wide text-white group-hover:text-cyan-200">
                    {upg.name}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-300">
                    {upg.description}
                  </p>
                </div>

                <div className="mt-3 border-t border-white/10 pt-2">
                  <div className="font-mono-tech text-[10px] text-slate-400">{upg.synergyHint}</div>
                  <div className="font-display mt-2 text-center text-[11px] font-bold tracking-widest text-cyan-300 group-hover:text-cyan-200 uppercase">
                    Install System →
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Upcoming Sector Intel Strip */}
        <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-16 shrink-0">
              <StarshipSvg classId={nextEncounter.enemyClassId} facing="down-left" />
            </div>
            <div className="min-w-0">
              <div className="font-mono-tech flex items-center gap-2 text-[10px] font-bold tracking-wider uppercase">
                <span className={nextEnemyDef.isBoss ? 'text-emerald-400' : 'text-rose-400'}>
                  {nextEnemyDef.isBoss ? '⚠ SECTOR BOSS INCOMING' : `NEXT: SECTOR ${nextEncounter.sector}`}
                </span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-300 truncate">{nextEncounter.sectorName}</span>
              </div>
              <div className="font-display text-xs sm:text-sm font-bold text-slate-100 truncate">
                {nextEnemyDef.name}{' '}
                <span className="font-normal text-slate-400">({nextEnemyDef.className})</span>
              </div>
            </div>
          </div>

          <div
            className={`font-mono-tech rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${nextEncounter.anomaly.accentClass}`}
          >
            Anomaly: <strong>{nextEncounter.anomaly.name}</strong> ({nextEncounter.anomaly.shortRule})
          </div>
        </div>
      </div>
    </div>
  )
}
