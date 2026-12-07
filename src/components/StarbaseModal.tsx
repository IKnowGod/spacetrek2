import { useState } from 'react'
import { Check, Cpu, Gem, Rocket, ShieldPlus, Wrench } from 'lucide-react'
import { ESCORT_LIST } from '../data/ships'
import type { EscortRoleId, ShipBattleState, UpgradeDefinition, UpgradeId } from '../types/game'

interface StarbaseModalProps {
  stationName: string
  dilithium: number
  playerFleet: ShipBattleState[]
  ownedUpgrades: UpgradeId[]
  shopUpgrades: UpgradeDefinition[]
  onRepairFleet: (cost: number) => void
  onRecruitEscort: (roleId: EscortRoleId, cost: number) => void
  onBuyUpgrade: (upgradeId: UpgradeId, cost: number) => void
  onDepart: () => void
}

export function StarbaseModal({
  stationName,
  dilithium,
  playerFleet,
  ownedUpgrades,
  shopUpgrades,
  onRepairFleet,
  onRecruitEscort,
  onBuyUpgrade,
  onDepart,
}: StarbaseModalProps) {
  const [tab, setTab] = useState<'fleet' | 'tech'>('fleet')
  const flagship = playerFleet[0]
  const needsRepair = playerFleet.some((s) => s.hull < s.maxHull || s.armor < s.maxArmor)
  const repairCost = 55
  const fleetFull = playerFleet.length >= 3

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-3 py-3 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="starbase-title"
    >
      <div className="glass-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="font-mono-tech flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-emerald-400 uppercase">
              <Wrench className="h-3.5 w-3.5" />
              Federation Spacedock • Fleet Logistics
            </div>
            <h2
              id="starbase-title"
              className="font-display text-lg sm:text-2xl font-extrabold tracking-wider text-white uppercase"
            >
              {stationName}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-950/50 px-3 py-1.5">
              <Gem className="h-4 w-4 text-amber-400" />
              <span className="font-mono-tech text-xs sm:text-sm font-extrabold text-amber-200">
                {dilithium} DILITHIUM
              </span>
            </div>
            <button
              id="btn-depart-starbase"
              type="button"
              onClick={onDepart}
              className="font-display cursor-pointer rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2 text-xs font-extrabold tracking-widest text-slate-950 hover:from-cyan-400 hover:to-sky-400 transition uppercase"
            >
              Depart Spacedock →
            </button>
          </div>
        </div>

        {/* Repair Banner + Sub-Tabs */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('fleet')}
              className={`font-display cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold tracking-wider uppercase transition ${
                tab === 'fleet'
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                  : 'bg-slate-900/70 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Recruit Escort Wingmen ({playerFleet.length}/3)
            </button>
            <button
              type="button"
              onClick={() => setTab('tech')}
              className={`font-display cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold tracking-wider uppercase transition ${
                tab === 'tech'
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                  : 'bg-slate-900/70 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Tech Upgrades ({shopUpgrades.length})
            </button>
          </div>

          <button
            id="btn-repair-fleet"
            type="button"
            disabled={!needsRepair || dilithium < repairCost}
            onClick={() => onRepairFleet(repairCost)}
            className={`font-mono-tech inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              needsRepair && dilithium >= repairCost
                ? 'cursor-pointer border-emerald-400/60 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/70'
                : 'cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-500'
            }`}
          >
            <ShieldPlus className="h-4 w-4 text-emerald-400" />
            <span>
              {needsRepair
                ? `Full Fleet Hull Repair (${flagship ? `${Math.ceil(flagship.hull)}/${flagship.maxHull}` : ''}) • ${repairCost} Dilithium`
                : 'All Fleet Hulls at 100%'}
            </span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="thin-scroll mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
          {tab === 'fleet' ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ESCORT_LIST.map((esc) => {
                const canBuy = !fleetFull && dilithium >= esc.cost
                return (
                  <div
                    key={esc.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-700/70 bg-slate-900/75 p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Rocket className="h-4 w-4 text-cyan-400" />
                          <span className="font-display text-sm font-bold text-white">
                            {esc.name}
                          </span>
                        </div>
                        <span className="font-mono-tech rounded bg-cyan-950 px-2 py-0.5 text-[10px] font-bold text-cyan-300 border border-cyan-400/30">
                          {esc.roleLabel}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {esc.description}
                      </p>
                      <div className="font-mono-tech mt-2 flex gap-3 text-[10px] text-slate-400">
                        <span className="text-cyan-300">SHD {esc.maxShields}</span>
                        <span className="text-amber-300">ARM {esc.maxArmor}</span>
                        <span className="text-emerald-300">HUL {esc.maxHull}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onRecruitEscort(esc.id, esc.cost)}
                      className={`font-display mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold tracking-wider uppercase transition ${
                        canBuy
                          ? 'cursor-pointer bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 hover:bg-cyan-500/35'
                          : 'cursor-not-allowed bg-slate-950/60 text-slate-500 border border-slate-800'
                      }`}
                    >
                      <Gem className="h-3.5 w-3.5 text-amber-400" />
                      {fleetFull ? 'Task Force Full (3/3)' : `Commission Wingman • ${esc.cost}`}
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {shopUpgrades.map((upg) => {
                const owned = ownedUpgrades.includes(upg.id)
                const canBuy = !owned && dilithium >= upg.cost
                return (
                  <div
                    key={upg.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-700/70 bg-slate-900/75 p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-tech text-[9px] font-bold uppercase text-amber-300">
                          {upg.rarity}
                        </span>
                        <span className="font-mono-tech text-[10px] font-bold text-cyan-300">
                          {upg.shortTag}
                        </span>
                      </div>
                      <h3 className="font-display mt-1.5 text-sm font-bold text-white">
                        {upg.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {upg.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyUpgrade(upg.id, upg.cost)}
                      className={`font-display mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold tracking-wider uppercase transition ${
                        owned
                          ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                          : canBuy
                            ? 'cursor-pointer bg-amber-500/25 text-amber-200 border border-amber-400/50 hover:bg-amber-500/35'
                            : 'cursor-not-allowed bg-slate-950/60 text-slate-500 border border-slate-800'
                      }`}
                    >
                      {owned ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Installed
                        </>
                      ) : (
                        <>
                          <Cpu className="h-3.5 w-3.5" /> Install • {upg.cost}
                        </>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
