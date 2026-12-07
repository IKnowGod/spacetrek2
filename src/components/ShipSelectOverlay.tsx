import { Crosshair, Flame, Play, Shield, Shuffle, Volume2, VolumeX, Zap } from 'lucide-react'
import { SHIP_CLASSES, SHIP_CLASS_LIST } from '../data/ships'
import type { ShipClassId } from '../types/game'
import { ShieldBubble } from './ShieldBubble'
import { StarshipSvg } from './StarshipSvg'

interface ShipSelectOverlayProps {
  selectedShipId: ShipClassId
  opponentChoice: ShipClassId | 'random'
  muted: boolean
  onSelectShip: (id: ShipClassId) => void
  onSelectOpponent: (id: ShipClassId | 'random') => void
  onToggleMute: () => void
  onStartBattle: () => void
}

export function ShipSelectOverlay({
  selectedShipId,
  opponentChoice,
  muted,
  onSelectShip,
  onSelectOpponent,
  onToggleMute,
  onStartBattle,
}: ShipSelectOverlayProps) {
  const selected = SHIP_CLASSES[selectedShipId]

  return (
    <div className="relative z-30 flex h-dvh w-full flex-col overflow-hidden px-3 py-3 sm:px-6 sm:py-5">
      {/* Top Bar: Game Title + Sound Toggle */}
      <header className="mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-3xl font-black tracking-[0.16em] text-slate-100 uppercase">
            STARFLEET <span className="text-cyan-400">DUEL</span>
          </h1>
          <p className="font-mono-tech text-[10px] sm:text-xs tracking-widest text-slate-400 uppercase">
            2.5D Isometric Capital Ship Tactical Combat
          </p>
        </div>

        <button
          id="btn-mute-select"
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="glass-panel flex h-9 w-9 sm:h-10 sm:w-10 cursor-pointer items-center justify-center rounded-lg text-slate-300 hover:text-cyan-300 transition"
        >
          {muted ? <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" /> : <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />}
        </button>
      </header>

      {/* Main Content Split: Ship Hangar Roster + Selected Ship Showcase */}
      <main className="mx-auto mt-3 sm:mt-4 flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 lg:grid lg:grid-cols-12 lg:gap-5">
        {/* Left: 6 Starship Class Cards */}
        <section
          aria-label="Choose your starship"
          className="flex min-h-0 flex-col lg:col-span-5"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-semibold tracking-widest text-cyan-300 uppercase">
              Select Command Vessel ({SHIP_CLASS_LIST.length} Classes)
            </span>
          </div>

          <div className="thin-scroll grid grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2">
            {SHIP_CLASS_LIST.map((ship) => {
              const isSelected = ship.id === selectedShipId
              return (
                <button
                  key={ship.id}
                  id={`ship-card-${ship.id}`}
                  type="button"
                  onClick={() => onSelectShip(ship.id)}
                  className={`glass-panel group relative flex cursor-pointer flex-col rounded-xl p-2 sm:p-2.5 text-left transition-all duration-150 ${
                    isSelected
                      ? 'ring-2 ring-cyan-400 bg-cyan-950/35'
                      : 'hover:bg-slate-900/90 hover:border-slate-600/50'
                  }`}
                >
                  {/* Mini Ship Silhouette */}
                  <div className="relative mx-auto h-14 w-24 sm:h-16 sm:w-28">
                    <StarshipSvg classId={ship.id} facing="up-right" />
                  </div>
                  <div className="mt-1">
                    <div className="font-display truncate text-xs font-bold tracking-wide text-slate-100">
                      {ship.name}
                    </div>
                    <div className="truncate text-[10px] font-semibold text-slate-400">
                      {ship.className}
                    </div>
                    <div className="font-mono-tech mt-1 flex items-center justify-between text-[9px] text-slate-400">
                      <span className="text-cyan-300">SHD {ship.maxShields}</span>
                      <span className="text-amber-300">ARM {ship.maxArmor}</span>
                      <span className="text-emerald-300">HUL {ship.maxHull}</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* Right: Detailed Live Preview, Stats, Weapons & Launch */}
        <section className="glass-panel flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-2xl p-3 sm:p-5 lg:col-span-7">
          <div className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1">
            {/* Top Showcase: Live Floating SVG + Core Stats */}
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
              <div className="relative mx-auto flex h-32 w-52 sm:col-span-5 sm:h-40 sm:w-full items-center justify-center">
                <div className="animate-ship-bob-player relative h-full w-full max-w-[230px]">
                  <StarshipSvg classId={selected.id} facing="up-right" />
                  <ShieldBubble shieldRatio={0.85} side="player" hitTrigger={0} />
                </div>
              </div>

              <div className="sm:col-span-7">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-wider text-white uppercase">
                      {selected.name}
                    </h2>
                    <p className="font-mono-tech text-[11px] font-semibold text-cyan-300">
                      {selected.className} • {selected.registry} • {selected.role}
                    </p>
                  </div>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">{selected.tagline}</p>

                {/* Stat Comparison Bars */}
                <div className="mt-2.5 space-y-1.5">
                  <StatBar label="SHIELDS" value={selected.maxShields} max={400} color="bg-cyan-400" textColor="text-cyan-300" />
                  <StatBar label="ARMOR" value={selected.maxArmor} max={230} color="bg-amber-400" textColor="text-amber-300" />
                  <StatBar label="HULL" value={selected.maxHull} max={420} color="bg-emerald-400" textColor="text-emerald-300" />
                  <div className="font-mono-tech flex items-center gap-4 pt-1 text-[10px] sm:text-[11px] text-slate-300">
                    <span>
                      EVASION <strong className="text-sky-300">{selected.baseEvasion}%</strong>
                    </span>
                    <span>
                      REACTOR REGEN <strong className="text-amber-300">+{selected.reactorRegen}/turn</strong>
                    </span>
                    <span>
                      SHIELD REGEN <strong className="text-cyan-300">{Math.round(selected.shieldRegenPercent * 100)}%/turn</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tactical Weapons & Abilities Preview */}
            <div className="mt-3 sm:mt-4">
              <div className="font-mono-tech mb-1.5 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                Tactical Loadout (Keys 1 – 4)
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {selected.moves.map((move, idx) => (
                  <div
                    key={move.id}
                    className="rounded-lg border border-slate-700/60 bg-slate-950/65 px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {move.damageType === 'energy' ? (
                          <Zap className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                        ) : move.damageType === 'kinetic' ? (
                          <Flame className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        ) : move.vfx === 'sensor_lock' ? (
                          <Crosshair className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                        ) : (
                          <Shield className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        )}
                        <span className="font-display truncate text-xs font-bold text-slate-100">
                          {idx + 1}. {move.name}
                        </span>
                      </div>
                      <span className="font-mono-tech shrink-0 text-[10px] font-bold text-amber-300">
                        ⚡{move.powerCost}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{move.subtitle}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Bar: Opponent Selector + Engage Button */}
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="opponent-select"
                className="font-mono-tech flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
              >
                <Shuffle className="h-3.5 w-3.5 text-rose-400" />
                Hostile:
              </label>
              <select
                id="opponent-select"
                value={opponentChoice}
                onChange={(e) => onSelectOpponent(e.target.value as ShipClassId | 'random')}
                className="font-mono-tech rounded-lg border border-slate-700 bg-slate-900/95 px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-cyan-400 focus:outline-none"
              >
                <option value="random">Random Starfleet Rival</option>
                {SHIP_CLASS_LIST.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.className}
                  </option>
                ))}
              </select>
            </div>

            <button
              id="btn-engage-battle"
              type="button"
              onClick={onStartBattle}
              className="font-display inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-5 py-2.5 text-xs sm:text-sm font-extrabold tracking-widest text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)] hover:from-cyan-400 hover:to-sky-400 active:scale-[0.98] transition uppercase"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              Engage Battle
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}

function StatBar({
  label,
  value,
  max,
  color,
  textColor,
}: {
  label: string
  value: number
  max: number
  color: string
  textColor: string
}) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  return (
    <div className="flex items-center gap-2">
      <span className={`font-mono-tech w-14 text-[10px] font-semibold tracking-wider ${textColor}`}>
        {label}
      </span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-900 ring-1 ring-white/5">
        <div
          className={`h-full rounded-full ${color} transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono-tech w-9 text-right text-[11px] font-bold text-slate-200">
        {value}
      </span>
    </div>
  )
}
