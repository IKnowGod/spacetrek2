import { Award, Cpu, RotateCcw, ShieldAlert, Ship, Trophy } from 'lucide-react'
import { getAdmiralRank, UPGRADE_CATALOG } from '../data/roguelite'
import type { BattleStats, CareerRecord, ShipBattleState, UpgradeId } from '../types/game'

interface BattleSummaryModalProps {
  stats: BattleStats
  career: CareerRecord
  upgrades: UpgradeId[]
  player: ShipBattleState
  enemy: ShipBattleState
  onPlayAgain: () => void
  onChangeShip: () => void
}

export function BattleSummaryModal({
  stats,
  career,
  upgrades,
  player,
  enemy,
  onPlayAgain,
  onChangeShip,
}: BattleSummaryModalProps) {
  const isVictory = stats.winner === 'player'
  const rank = getAdmiralRank(career)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="battle-result-title"
    >
      <div className="glass-panel relative w-full max-w-lg overflow-hidden rounded-2xl p-5 sm:p-6">
        <div
          className={`absolute inset-x-0 top-0 h-1 ${
            isVictory
              ? 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-cyan-400'
              : 'bg-gradient-to-r from-red-600 via-rose-400 to-red-600'
          }`}
        />

        <div className="flex flex-col items-center text-center">
          <div
            className={`mb-2.5 flex h-13 w-13 items-center justify-center rounded-2xl border ${
              isVictory
                ? 'border-cyan-400/40 bg-cyan-950/70 text-cyan-300'
                : 'border-rose-500/40 bg-rose-950/70 text-rose-400'
            }`}
          >
            {isVictory ? <Trophy className="h-6 w-6" /> : <ShieldAlert className="h-6 w-6" />}
          </div>

          <h2
            id="battle-result-title"
            className={`font-display text-2xl sm:text-3xl font-black tracking-[0.16em] uppercase ${
              isVictory ? 'text-cyan-300' : 'text-rose-400'
            }`}
          >
            {isVictory ? 'VICTORY' : stats.mode === 'gauntlet' ? 'RUN ENDED' : 'DEFEAT'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            {isVictory
              ? `${enemy.name} (${enemy.className}) neutralized in tactical combat.`
              : `${player.name} fell in Sector ${stats.sector} against ${enemy.name}.`}
          </p>

          <div className="font-mono-tech mt-2 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-950/50 px-3 py-1 text-[11px] font-bold text-amber-200">
            <Award className="h-3.5 w-3.5 text-amber-400" />
            <span>{rank}</span>
            <span className="opacity-50">•</span>
            <span>SCORE {stats.score.toLocaleString()}</span>
          </div>
        </div>

        {/* Debrief Stats Grid */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <MetricCard
            label={stats.mode === 'gauntlet' ? 'Sector Reached' : 'Turns Survived'}
            value={stats.mode === 'gauntlet' ? `SEC ${stats.sector}` : String(stats.turns)}
            accent="text-slate-100"
          />
          <MetricCard
            label="Ships Destroyed"
            value={String(stats.shipsDefeated)}
            accent="text-emerald-300"
          />
          <MetricCard
            label="Shield Breaks"
            value={String(stats.shieldBreaks)}
            accent="text-cyan-300"
          />
          <MetricCard
            label="Damage Dealt"
            value={stats.playerDamageDealt.toLocaleString()}
            accent="text-cyan-200"
          />
          <MetricCard
            label="Crits / Max Hit"
            value={`${stats.playerCrits} / ${stats.playerHighestHit}`}
            accent="text-yellow-300"
          />
          <MetricCard
            label="Ultimates Fired"
            value={String(stats.ultimatesFired)}
            accent="text-amber-300"
          />
        </div>

        {/* Installed Upgrades Build Summary */}
        {upgrades.length > 0 && (
          <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/65 px-3 py-2">
            <div className="font-mono-tech mb-1 text-[9px] font-bold tracking-wider text-slate-400 uppercase">
              Run Build ({upgrades.length} Systems Installed)
            </div>
            <div className="flex flex-wrap gap-1">
              {upgrades.map((uid) => (
                <span
                  key={uid}
                  className="font-mono-tech inline-flex items-center gap-1 rounded bg-amber-950/75 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 border border-amber-400/25"
                >
                  <Cpu className="h-2.5 w-2.5 text-amber-400" />
                  {UPGRADE_CATALOG[uid].name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            id="btn-play-again"
            type="button"
            onClick={onPlayAgain}
            className="font-display inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2.5 text-xs sm:text-sm font-extrabold tracking-widest text-slate-950 hover:from-cyan-400 hover:to-sky-400 active:scale-[0.98] transition uppercase"
          >
            <RotateCcw className="h-4 w-4" />
            {stats.mode === 'gauntlet' ? 'New Gauntlet Run' : 'Play Again'}
          </button>
          <button
            id="btn-change-ship"
            type="button"
            onClick={onChangeShip}
            className="font-display inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs sm:text-sm font-bold tracking-wider text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200 active:scale-[0.98] transition uppercase"
          >
            <Ship className="h-4 w-4" />
            Change Ship
          </button>
        </div>
      </div>
    </div>
  )
}

function MetricCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-2.5 py-2">
      <div className="font-mono-tech text-[9px] font-semibold tracking-wider text-slate-400 uppercase truncate">
        {label}
      </div>
      <div className={`font-display mt-0.5 text-sm sm:text-base font-extrabold ${accent}`}>
        {value}
      </div>
    </div>
  )
}
