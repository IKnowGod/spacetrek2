import {
  Award,
  Compass,
  Crosshair,
  Flame,
  Play,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { BIOME_LABELS, getAdmiralRank } from '../data/roguelite'
import { ALL_OPPONENT_LIST, PLAYABLE_SHIP_LIST, SHIP_CLASSES } from '../data/ships'
import { ShipPreview3D } from '../three/ShipPreview3D'
import type {
  CareerRecord,
  GameMode,
  PlayerShipClassId,
  ShipClassId,
  SkirmishSize,
  SpaceBiomeId,
} from '../types/game'
import { StarshipSvg } from './StarshipSvg'

interface ShipSelectOverlayProps {
  selectedShipId: PlayerShipClassId
  mode: GameMode
  skirmishSize: SkirmishSize
  skirmishBiome: SpaceBiomeId
  opponentChoice: ShipClassId | 'random'
  career: CareerRecord
  muted: boolean
  onSelectShip: (id: PlayerShipClassId) => void
  onSelectMode: (mode: GameMode) => void
  onSelectSkirmishSize: (size: SkirmishSize) => void
  onSelectSkirmishBiome: (biome: SpaceBiomeId) => void
  onSelectOpponent: (id: ShipClassId | 'random') => void
  onToggleMute: () => void
  onStartBattle: () => void
}

const BIOME_KEYS: SpaceBiomeId[] = [
  'frontier',
  'nebula',
  'planet',
  'binary_star',
  'asteroid_belt',
  'borg_conduit',
]

export function ShipSelectOverlay({
  selectedShipId,
  mode,
  skirmishSize,
  skirmishBiome,
  opponentChoice,
  career,
  muted,
  onSelectShip,
  onSelectMode,
  onSelectSkirmishSize,
  onSelectSkirmishBiome,
  onSelectOpponent,
  onToggleMute,
  onStartBattle,
}: ShipSelectOverlayProps) {
  const selected = SHIP_CLASSES[selectedShipId]
  const rank = getAdmiralRank(career)

  return (
    <div className="relative z-30 flex h-dvh w-full flex-col overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
      {/* Top Bar: Title + Admiral Career Record + Audio */}
      <header className="mx-auto flex w-full max-w-6xl shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-lg sm:text-3xl font-black tracking-[0.16em] text-slate-100 uppercase">
            STARFLEET <span className="text-cyan-400">DUEL</span>
          </h1>
          <p className="font-mono-tech text-[10px] sm:text-xs tracking-widest text-slate-400 uppercase">
            3D Fleet Tactical Campaign • Star Chart • 3v3 Squadron Battles
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="glass-panel hidden md:flex items-center gap-3 rounded-xl px-3 py-1.5 text-[11px]">
            <div className="flex items-center gap-1.5 text-amber-300">
              <Award className="h-4 w-4 text-amber-400" />
              <span className="font-display font-bold tracking-wider uppercase">{rank}</span>
            </div>
            <span className="h-3.5 w-px bg-slate-700" />
            <div className="font-mono-tech flex items-center gap-3 text-slate-300">
              <span>
                BEST SEC <strong className="text-cyan-300">{career.bestSector || '—'}</strong>
              </span>
              <span>
                WINS <strong className="text-emerald-300">{career.totalWins}</strong>
              </span>
              <span>
                STREAK <strong className="text-amber-300">{career.currentStreak}</strong>
              </span>
              <span>
                BEST <strong className="text-yellow-300">{career.bestScore.toLocaleString()}</strong>
              </span>
            </div>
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
        </div>
      </header>

      {/* Main Content Split */}
      <main className="mx-auto mt-2.5 sm:mt-3.5 flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2.5 lg:grid lg:grid-cols-12 lg:gap-5">
        {/* Left: Mode Switcher + 6 Playable Flagships */}
        <section aria-label="Choose your flagship" className="flex min-h-0 flex-col lg:col-span-5">
          <div className="mb-2 grid grid-cols-2 gap-1.5">
            <button
              id="mode-campaign"
              type="button"
              onClick={() => onSelectMode('campaign')}
              className={`glass-panel flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-left transition ${
                mode === 'campaign'
                  ? 'ring-2 ring-cyan-400 bg-cyan-950/45 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Compass className="h-4 w-4 shrink-0 text-cyan-400" />
              <div className="min-w-0">
                <div className="font-display text-[11px] sm:text-xs font-extrabold tracking-wider uppercase truncate">
                  Star-Chart Campaign
                </div>
                <div className="font-mono-tech text-[9px] opacity-80 truncate">
                  Map • Events • Starbases • Fleet
                </div>
              </div>
            </button>

            <button
              id="mode-skirmish"
              type="button"
              onClick={() => onSelectMode('skirmish')}
              className={`glass-panel flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-left transition ${
                mode === 'skirmish'
                  ? 'ring-2 ring-amber-400 bg-amber-950/35 text-amber-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Swords className="h-4 w-4 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <div className="font-display text-[11px] sm:text-xs font-extrabold tracking-wider uppercase truncate">
                  Fleet Skirmish
                </div>
                <div className="font-mono-tech text-[9px] opacity-80 truncate">
                  Instant 1v1 / 2v2 / 3v3 Clash
                </div>
              </div>
            </button>
          </div>

          <div className="thin-scroll grid grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2">
            {PLAYABLE_SHIP_LIST.map((ship) => {
              const isSelected = ship.id === selectedShipId
              return (
                <button
                  key={ship.id}
                  id={`ship-card-${ship.id}`}
                  type="button"
                  onClick={() => onSelectShip(ship.id as PlayerShipClassId)}
                  className={`glass-panel group relative flex cursor-pointer flex-col rounded-xl p-2 text-left transition-all duration-150 ${
                    isSelected
                      ? 'ring-2 ring-cyan-400 bg-cyan-950/35'
                      : 'hover:bg-slate-900/90 hover:border-slate-600/50'
                  }`}
                >
                  <div className="relative mx-auto h-12 w-22 sm:h-14 sm:w-26">
                    <StarshipSvg classId={ship.id} facing="up-right" />
                  </div>
                  <div className="mt-0.5">
                    <div className="font-display truncate text-xs font-bold tracking-wide text-slate-100">
                      {ship.name}
                    </div>
                    <div className="truncate text-[10px] font-semibold text-slate-400">
                      {ship.className}
                    </div>
                    <div className="font-mono-tech mt-0.5 flex items-center justify-between text-[9px] text-slate-400">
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

        {/* Right: Real-Time Interactive 3D Three.js Ship Turntable + Loadout + Launch */}
        <section className="glass-panel flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-2xl p-3 sm:p-4 lg:col-span-7">
          <div className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
              {/* Interactive Rotating 3D WebGL Starship Preview! */}
              <div className="relative mx-auto h-36 w-full sm:col-span-5 sm:h-44 rounded-xl border border-cyan-500/20 bg-slate-950/45 overflow-hidden">
                <ShipPreview3D classId={selected.id} faction="federation" />
                <span className="font-mono-tech pointer-events-none absolute bottom-1.5 right-2 rounded bg-slate-950/75 px-1.5 py-0.5 text-[8px] font-bold tracking-widest text-cyan-300/80 uppercase">
                  3D MODEL • DRAG TO SPIN
                </span>
              </div>

              <div className="sm:col-span-7">
                <h2 className="font-display text-base sm:text-xl font-extrabold tracking-wider text-white uppercase">
                  {selected.name}
                </h2>
                <p className="font-mono-tech text-[10px] sm:text-[11px] font-semibold text-cyan-300">
                  {selected.className} • {selected.registry}
                </p>
                <p className="mt-1 text-xs text-slate-300">{selected.tagline}</p>

                <div className="mt-2 space-y-1">
                  <StatBar label="SHIELDS" value={selected.maxShields} max={410} color="bg-cyan-400" textColor="text-cyan-300" />
                  <StatBar label="ARMOR" value={selected.maxArmor} max={235} color="bg-amber-400" textColor="text-amber-300" />
                  <StatBar label="HULL" value={selected.maxHull} max={420} color="bg-emerald-400" textColor="text-emerald-300" />
                  <div className="font-mono-tech flex flex-wrap items-center gap-3 pt-0.5 text-[10px] text-slate-300">
                    <span>
                      EVADE <strong className="text-sky-300">{selected.baseEvasion}%</strong>
                    </span>
                    <span>
                      REGEN <strong className="text-amber-300">+{selected.reactorRegen}⚡/t</strong>
                    </span>
                    <span>
                      ULT RATE <strong className="text-yellow-300">{Math.round((selected.overdriveRate ?? 1) * 100)}%</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Signature Moves + Overdrive Ultimate */}
            <div className="mt-2.5 sm:mt-3">
              <div className="font-mono-tech mb-1 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                Flagship Weapons (1–4 • Power Q/W/E • Target Tab/Click • Ultimate 5/Space)
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {selected.moves.map((move, idx) => (
                  <div
                    key={move.id}
                    className="rounded-lg border border-slate-700/60 bg-slate-950/65 px-2.5 py-1.5"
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
                        <span className="font-display truncate text-[11px] font-bold text-slate-100">
                          {idx + 1}. {move.name}
                        </span>
                      </div>
                      <span className="font-mono-tech shrink-0 text-[10px] font-bold text-amber-300">
                        ⚡{move.powerCost}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-400">{move.subtitle}</p>
                  </div>
                ))}
              </div>

              {selected.ultimate && (
                <div className="mt-1.5 rounded-lg border border-amber-400/40 bg-amber-950/25 px-2.5 py-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-yellow-300" />
                      <span className="font-display truncate text-[11px] font-extrabold text-yellow-200 uppercase">
                        OVERDRIVE ULTIMATE: {selected.ultimate.name}
                      </span>
                    </div>
                    <span className="font-mono-tech shrink-0 text-[10px] font-bold text-yellow-300">
                      FREE AT 100%
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-amber-100/80">{selected.ultimate.tooltip}</p>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Bar: Campaign Info OR Skirmish Fleet/Biome/Hostile Controls + Launch */}
          <div className="mt-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
            {mode === 'skirmish' ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {/* Fleet Size Toggle 1v1 / 2v2 / 3v3 */}
                <div className="flex items-center gap-0.5 rounded-lg border border-slate-700 bg-slate-900/95 p-0.5">
                  <Users className="mx-1 h-3.5 w-3.5 text-cyan-400" />
                  {([1, 2, 3] as SkirmishSize[]).map((sz) => (
                    <button
                      key={sz}
                      id={`skirmish-size-${sz}`}
                      type="button"
                      onClick={() => onSelectSkirmishSize(sz)}
                      className={`font-mono-tech cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                        skirmishSize === sz
                          ? 'bg-cyan-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {sz}v{sz}
                    </button>
                  ))}
                </div>

                {/* Hostile Flagship Selector */}
                <div className="flex items-center gap-1">
                  <Shuffle className="h-3.5 w-3.5 text-rose-400" />
                  <select
                    id="opponent-select"
                    value={opponentChoice}
                    onChange={(e) => onSelectOpponent(e.target.value as ShipClassId | 'random')}
                    className="font-mono-tech rounded-lg border border-slate-700 bg-slate-900/95 px-2 py-1 text-[11px] font-semibold text-slate-200 focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="random">Random Alien Flagship</option>
                    {ALL_OPPONENT_LIST.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.isBoss ? '☠ BOSS: ' : ''}
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Space Biome Selector */}
                <select
                  id="biome-select"
                  value={skirmishBiome}
                  onChange={(e) => onSelectSkirmishBiome(e.target.value as SpaceBiomeId)}
                  className="font-mono-tech rounded-lg border border-slate-700 bg-slate-900/95 px-2 py-1 text-[11px] font-semibold text-cyan-200 focus:border-cyan-400 focus:outline-none"
                >
                  {BIOME_KEYS.map((bk) => (
                    <option key={bk} value={bk}>
                      {BIOME_LABELS[bk].name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="font-mono-tech text-[10px] sm:text-[11px] text-slate-300">
                <span className="text-cyan-300 font-bold">CAMPAIGN:</span> Plot Star-Chart → Story Events & Starbases → Recruit Wingmen →{' '}
                <span className="text-emerald-400 font-bold">Borg Armada Boss!</span>
              </div>
            )}

            <button
              id="btn-engage-battle"
              type="button"
              onClick={onStartBattle}
              className="font-display inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-5 py-2 text-xs sm:text-sm font-extrabold tracking-widest text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)] hover:from-cyan-400 hover:to-sky-400 active:scale-[0.98] transition uppercase"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              {mode === 'campaign' ? 'Open Star Chart' : `Launch ${skirmishSize}v${skirmishSize} Fleet`}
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
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900 ring-1 ring-white/5">
        <div
          className={`h-full rounded-full ${color} transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono-tech w-9 text-right text-[10px] font-bold text-slate-200">
        {value}
      </span>
    </div>
  )
}
