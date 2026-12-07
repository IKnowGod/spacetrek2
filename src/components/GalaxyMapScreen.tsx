import { useState } from 'react'
import {
  ArrowLeft,
  Compass,
  Cpu,
  Gem,
  HelpCircle,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react'
import { BIOME_LABELS, SECTOR_ANOMALIES, UPGRADE_CATALOG } from '../data/roguelite'
import { SHIP_CLASSES } from '../data/ships'
import type { CampaignMap, CampaignNode, ShipBattleState, UpgradeId } from '../types/game'

interface GalaxyMapScreenProps {
  map: CampaignMap
  playerFleet: ShipBattleState[]
  dilithium: number
  upgrades: UpgradeId[]
  muted: boolean
  onSelectNode: (node: CampaignNode) => void
  onToggleMute: () => void
  onAbandonRun: () => void
}

export function GalaxyMapScreen({
  map,
  playerFleet,
  dilithium,
  upgrades,
  muted,
  onSelectNode,
  onToggleMute,
  onAbandonRun,
}: GalaxyMapScreenProps) {
  const currentNode = map.nodes.find((n) => n.id === map.currentNodeId)
  const reachableIds = new Set(currentNode?.nextIds ?? [])
  const [hoveredNode, setHoveredNode] = useState<CampaignNode | null>(null)

  const flagship = playerFleet[0]
  const escorts = playerFleet.slice(1)

  const colX = (col: number) => 8 + (col / 5) * 84 // % X coordinate (8% .. 92%)
  const rowY = (row: number) => 20 + row * 30 // % Y coordinate (20%, 50%, 80%)

  const getNodeMeta = (type: CampaignNode['type']) => {
    switch (type) {
      case 'start':
        return { label: 'STARBASE LAUNCH', icon: Compass, color: 'text-cyan-300 border-cyan-400/60 bg-cyan-950/85' }
      case 'starbase':
        return { label: 'STARBASE DOCK', icon: Wrench, color: 'text-emerald-300 border-emerald-400/65 bg-emerald-950/85' }
      case 'event':
        return { label: 'SUBSPACE EVENT', icon: HelpCircle, color: 'text-sky-300 border-sky-400/65 bg-sky-950/85' }
      case 'elite':
        return { label: 'ELITE SQUADRON', icon: Sparkles, color: 'text-amber-300 border-amber-400/70 bg-amber-950/85' }
      case 'boss':
        return { label: 'BORG ARMADA BOSS', icon: Skull, color: 'text-emerald-300 border-emerald-400 bg-emerald-950/95' }
      default:
        return { label: 'HOSTILE PATROL', icon: Swords, color: 'text-rose-300 border-rose-400/65 bg-rose-950/85' }
    }
  }

  const previewNode = hoveredNode ?? map.nodes.find((n) => reachableIds.has(n.id)) ?? currentNode

  return (
    <div className="relative z-30 flex h-dvh w-full flex-col overflow-hidden px-3 py-2.5 sm:px-6 sm:py-4">
      {/* Top Fleet & Sector Command Bar */}
      <header className="mx-auto flex w-full max-w-6xl shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            title="Return to Hangar"
            onClick={onAbandonRun}
            className="glass-panel flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="font-mono-tech text-[10px] font-bold tracking-widest text-cyan-400 uppercase">
              Starfleet Tactical Chart • {map.sectorTitle}
            </div>
            <h1 className="font-display text-base sm:text-xl font-extrabold tracking-wider text-white uppercase">
              Plot Warp Course
            </h1>
          </div>
        </div>

        {/* Fleet Status + Dilithium + Audio */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Flagship Hull Pill */}
          {flagship && (
            <div className="glass-panel flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs">
              <Shield className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-display font-bold text-slate-100">{flagship.name}</span>
              <span className="font-mono-tech text-[11px] font-bold text-emerald-300">
                HULL {Math.ceil(flagship.hull)}/{flagship.maxHull}
              </span>
              <span className="font-mono-tech hidden sm:inline text-[11px] text-cyan-300">
                • FLEET {playerFleet.length}/3
              </span>
            </div>
          )}

          {/* Dilithium Credits */}
          <div className="glass-panel flex items-center gap-1.5 rounded-xl border border-amber-400/35 px-3 py-1.5">
            <Gem className="h-4 w-4 text-amber-400" />
            <span className="font-mono-tech text-xs font-extrabold text-amber-200">
              {dilithium} <span className="hidden sm:inline font-semibold text-amber-400/80">DILITHIUM</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="glass-panel flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-300 hover:text-cyan-300 transition"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Interactive Star-Chart Canvas */}
      <main className="mx-auto mt-3 flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3">
        <div className="glass-panel relative min-h-0 flex-1 overflow-hidden rounded-2xl">
          {/* Act Labels along top */}
          <div className="pointer-events-none absolute inset-x-0 top-2.5 z-10 flex justify-between px-6 sm:px-12 font-mono-tech text-[9px] sm:text-[10px] font-bold tracking-widest text-slate-500 uppercase">
            <span>I. FRONTIER LAUNCH</span>
            <span className="hidden sm:inline">II. DEEP SPACE EXPLORATION & FLEET BUILDUP</span>
            <span className="text-emerald-400/80">III. BORG ARMADA CLIMAX</span>
          </div>

          {/* SVG Star-Lane Connections */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            {map.nodes.map((node) =>
              node.nextIds.map((targetId) => {
                const target = map.nodes.find((n) => n.id === targetId)
                if (!target) return null
                const isActiveRoute = node.id === map.currentNodeId && reachableIds.has(target.id)
                const isVisitedLane = node.visited && target.visited
                return (
                  <line
                    key={`${node.id}-${target.id}`}
                    x1={`${colX(node.col)}%`}
                    y1={`${rowY(node.row)}%`}
                    x2={`${colX(target.col)}%`}
                    y2={`${rowY(target.row)}%`}
                    stroke={
                      isActiveRoute
                        ? '#22d3ee'
                        : isVisitedLane
                          ? '#38bdf8'
                          : 'rgba(148, 163, 184, 0.25)'
                    }
                    strokeWidth={isActiveRoute ? 2.8 : 1.5}
                    strokeDasharray={isActiveRoute ? '7 5' : isVisitedLane ? undefined : '4 6'}
                    opacity={isActiveRoute ? 0.95 : isVisitedLane ? 0.65 : 0.45}
                  />
                )
              })
            )}
          </svg>

          {/* Interactive Star System Nodes */}
          {map.nodes.map((node) => {
            const meta = getNodeMeta(node.type)
            const Icon = meta.icon
            const isCurrent = node.id === map.currentNodeId
            const isReachable = reachableIds.has(node.id)

            return (
              <button
                key={node.id}
                id={`map-node-${node.id}`}
                type="button"
                disabled={!isReachable}
                onMouseEnter={() => setHoveredNode(node)}
                onFocus={() => setHoveredNode(node)}
                onClick={() => isReachable && onSelectNode(node)}
                style={{ left: `${colX(node.col)}%`, top: `${rowY(node.row)}%` }}
                className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-all duration-200 ${
                  isReachable ? 'cursor-pointer hover:scale-110' : 'cursor-default'
                }`}
              >
                <div
                  className={`relative flex h-11 w-11 sm:h-13 sm:w-13 items-center justify-center rounded-2xl border-2 shadow-lg transition-all ${
                    isCurrent
                      ? 'border-white bg-cyan-500/30 text-white shadow-[0_0_24px_rgba(34,211,238,0.85)]'
                      : isReachable
                        ? `${meta.color} ring-4 ring-cyan-400/25 shadow-[0_0_22px_rgba(34,211,238,0.45)] animate-pulse`
                        : node.visited
                          ? 'border-slate-600 bg-slate-900/75 text-slate-500 opacity-65'
                          : `${meta.color} opacity-55`
                  }`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>

                <span
                  className={`font-mono-tech mt-1.5 max-w-[96px] sm:max-w-[130px] truncate rounded bg-slate-950/85 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold tracking-wide ${
                    isReachable
                      ? 'text-cyan-200 border border-cyan-400/40'
                      : isCurrent
                        ? 'text-white border border-white/40'
                        : 'text-slate-400'
                  }`}
                >
                  {node.name}
                </span>
              </button>
            )
          })}
        </div>

        {/* Bottom Intel Strip: Selected / Next Node Telemetry + Escort Fleet & Installed Tech */}
        <div className="glass-panel flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
          {previewNode && (
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-xs sm:text-sm font-extrabold tracking-wider text-white uppercase">
                  {previewNode.name}
                </span>
                <span
                  className={`font-mono-tech rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${BIOME_LABELS[previewNode.biome].badgeClass}`}
                >
                  {BIOME_LABELS[previewNode.biome].name}
                </span>
                {previewNode.anomaly !== 'clear_space' && (
                  <span
                    className={`font-mono-tech rounded border px-1.5 py-0.5 text-[9px] font-bold ${SECTOR_ANOMALIES[previewNode.anomaly].accentClass}`}
                  >
                    {SECTOR_ANOMALIES[previewNode.anomaly].name}: {SECTOR_ANOMALIES[previewNode.anomaly].shortRule}
                  </span>
                )}
              </div>
              <p className="font-mono-tech mt-0.5 text-[10px] sm:text-[11px] text-slate-300">
                {previewNode.type === 'starbase'
                  ? 'Dock to repair fleet hulls, recruit Escort Wingmen (up to 3 ships!), and purchase Tech Upgrades.'
                  : previewNode.type === 'event'
                    ? 'Subspace signal detected — investigate for narrative choices, crew rescues, free upgrades, or ambush bounties.'
                    : previewNode.enemyRoster
                      ? `Hostile Fleet (${previewNode.enemyRoster.length} ship${previewNode.enemyRoster.length > 1 ? 's' : ''}): ${previewNode.enemyRoster.map((id) => SHIP_CLASSES[id].name).join(' + ')} • Bounty: +${previewNode.rewardDilithium ?? 100} Dilithium`
                      : 'Click any pulsing cyan connected star system to engage warp drive!'}
              </p>
            </div>
          )}

          {/* Fleet Escorts & Upgrades Quick Summary */}
          <div className="flex flex-wrap items-center gap-1.5">
            {escorts.length > 0 ? (
              escorts.map((e) => (
                <span
                  key={e.uid}
                  className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-950/60 px-2 py-1 text-[10px] font-bold text-cyan-200"
                >
                  <Shield className="h-3 w-3 text-cyan-400" />
                  {e.name} ({Math.ceil(e.hull)}/{e.maxHull})
                </span>
              ))
            ) : (
              <span className="font-mono-tech rounded-lg border border-slate-700 bg-slate-900/70 px-2 py-1 text-[10px] text-slate-400">
                Escort Slots: 0/2 (Recruit at Events & Starbases!)
              </span>
            )}
            {upgrades.slice(-3).map((uid) => (
              <span
                key={uid}
                title={UPGRADE_CATALOG[uid].description}
                className="font-mono-tech hidden md:inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-950/60 px-2 py-1 text-[10px] font-semibold text-amber-200"
              >
                <Cpu className="h-3 w-3 text-amber-400" />
                {UPGRADE_CATALOG[uid].name}
              </span>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
