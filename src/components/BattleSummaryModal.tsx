import { RotateCcw, ShieldAlert, Ship, Trophy } from 'lucide-react'
import type { BattleStats, ShipBattleState } from '../types/game'

interface BattleSummaryModalProps {
  stats: BattleStats
  player: ShipBattleState
  enemy: ShipBattleState
  onPlayAgain: () => void
  onChangeShip: () => void
}

export function BattleSummaryModal({
  stats,
  player,
  enemy,
  onPlayAgain,
  onChangeShip,
}: BattleSummaryModalProps) {
  const isVictory = stats.winner === 'player'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="battle-result-title"
    >
      <div className="glass-panel relative w-full max-w-md overflow-hidden rounded-2xl p-5 sm:p-6">
        <div
          className={`absolute inset-x-0 top-0 h-1 ${
            isVictory
              ? 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-cyan-400'
              : 'bg-gradient-to-r from-red-600 via-rose-400 to-red-600'
          }`}
        />

        <div className="flex flex-col items-center text-center">
          <div
            className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border ${
              isVictory
                ? 'border-cyan-400/40 bg-cyan-950/70 text-cyan-300'
                : 'border-rose-500/40 bg-rose-950/70 text-rose-400'
            }`}
          >
            {isVictory ? <Trophy className="h-7 w-7" /> : <ShieldAlert className="h-7 w-7" />}
          </div>

          <h2
            id="battle-result-title"
            className={`font-display text-2xl sm:text-3xl font-black tracking-[0.16em] uppercase ${
              isVictory ? 'text-cyan-300' : 'text-rose-400'
            }`}
          >
            {isVictory ? 'VICTORY' : 'DEFEAT'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            {isVictory
              ? `${enemy.name} (${enemy.className}) neutralized in sector combat.`
              : `${player.name} suffered catastrophic hull failure against ${enemy.name}.`}
          </p>
        </div>

        {/* Debrief Stats Grid */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <MetricCard label="Turns Survived" value={String(stats.turns)} accent="text-slate-100" />
          <MetricCard
            label="Total Damage Dealt"
            value={stats.playerDamageDealt.toLocaleString()}
            accent="text-cyan-300"
          />
          <MetricCard
            label="Damage Sustained"
            value={stats.playerDamageTaken.toLocaleString()}
            accent="text-amber-300"
          />
          <MetricCard
            label="Critical Strikes"
            value={`${stats.playerCrits} (Max ${stats.playerHighestHit})`}
            accent="text-yellow-300"
          />
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button
            id="btn-play-again"
            type="button"
            onClick={onPlayAgain}
            className="font-display inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2.5 text-xs sm:text-sm font-extrabold tracking-widest text-slate-950 hover:from-cyan-400 hover:to-sky-400 active:scale-[0.98] transition uppercase"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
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
    <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
      <div className="font-mono-tech text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
        {label}
      </div>
      <div className={`font-display mt-0.5 text-base sm:text-lg font-extrabold ${accent}`}>
        {value}
      </div>
    </div>
  )
}
