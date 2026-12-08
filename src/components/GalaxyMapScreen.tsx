import { useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Compass,
  Cpu,
  Flame,
  Gem,
  Heart,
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
import type {
  CampaignMap,
  CampaignNode,
  CampaignStoryState,
  ShipBattleState,
  UpgradeId,
} from '../types/game'

interface GalaxyMapScreenProps {
  map: CampaignMap
  story: CampaignStoryState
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
  story,
  playerFleet,
  dilithium,
  upgrades,
  muted,
  onSelectNode,
  onToggleMute,
  onAbandonRun,
}: GalaxyMapScreenProps) {
  const currentNode = map.nodes.find((n) => n.id === map.currentNodeId)
  // Non-linear Open-Sector Map: allow moving BOTH forward AND backtracking along connected star-lanes
  // (e.g. returning to a Starbase to repair/rearm or switching branches before striking the Boss!)
  const reachableIds = new Set<string>(currentNode?.nextIds ?? [])
  if (currentNode) {
    for (const n of map.nodes) {
      if (n.nextIds.includes(currentNode.id)) reachableIds.add(n.id)
    }
  }
  const [hoveredNode, setHoveredNode] = useState<CampaignNode | null>(null)

  const flagship = playerFleet[0]
  const escorts = playerFleet.slice(1)

  const colX = (col: number) => 8 + (col / 5) * 84
  const rowY = (row: number) => 22 + row * 28

  const getNodeMeta = (type: CampaignNode['type']) => {
    switch (type) {
      case 'start':
        return { label: 'STARBASE LAUNCH', icon: Compass, color: 'text-cyan-300 border-cyan-400/60 bg-cyan-950/85' }
      case 'starbase':
        return { label: 'STARBASE DOCK', icon: Wrench, color: 'text-emerald-300 border-emerald-400/65 bg-emerald-950/85' }
      case 'event':
        return { label: 'STORY EVENT', icon: HelpCircle, color: 'text-sky-300 border-sky-400/65 bg-sky-950/85' }
      case 'elite':
        return { label: 'ELITE ARMADA', icon: Sparkles, color: 'text-amber-300 border-amber-400/70 bg-amber-950/85' }
      case 'boss':
        return { label: 'BORG ARMADA BOSS', icon: Skull, color: 'text-emerald-300 border-emerald-400 bg-emerald-950/95' }
      default:
        return { label: 'HOSTILE FLEET', icon: Swords, color: 'text-rose-300 border-rose-400/65 bg-rose-950/85' }
    }
  }

  const previewNode = hoveredNode ?? map.nodes.find((n) => reachableIds.has(n.id)) ?? currentNode
  const hasBorgCodes = story.storyFlags.includes('stole_borg_codes')
  const hasSavedConvoy = story.storyFlags.includes('saved_nightingale')
  const hasFullTaskForce = playerFleet.length >= 4

  return (
    <div className="relative z-30 flex h-dvh w-full flex-col overflow-hidden px-3 py-2 sm:px-6 sm:py-3">
      {/* Top Fleet, Mission Objective, Threat & Morale Command Bar */}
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
              {map.sectorTitle} • OPEN-SECTOR SANDBOX (FREE JUMP & BACKTRACK ENABLED)
            </div>
            <p className="font-mono-tech text-[10px] sm:text-[11px] text-slate-300">
              <span className="font-bold text-amber-300">CAMPAIGN GOAL:</span> {map.actObjective}
            </p>
          </div>
        </div>

        {/* Strategic Meters: Threat, Morale, Fleet, Dilithium, Mute */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            title="Sector Threat Level: Raids & delays raise Threat (making enemies deadlier & increasing Warp Reinforcement chance)."
            className={`glass-panel flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10px] font-mono-tech font-bold ${
              story.threatLevel >= 60
                ? 'border-rose-400/60 text-rose-200'
                : 'border-amber-400/35 text-amber-200'
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-rose-400" />
            <span>THREAT {story.threatLevel}%</span>
          </div>

          <div
            title="Fleet Morale: Rescuing Starfleet allies boosts Morale (>=70% gives +6% Fleet Crit)."
            className="glass-panel flex items-center gap-1.5 rounded-xl border border-cyan-400/35 px-2.5 py-1 text-[10px] font-mono-tech font-bold text-cyan-200"
          >
            <Heart className="h-3.5 w-3.5 text-cyan-400" />
            <span>MORALE {story.fleetMorale}%</span>
          </div>

          {flagship && (
            <div className="glass-panel hidden md:flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10px]">
              <Shield className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-display font-bold text-slate-100">{flagship.name}</span>
              <span className="font-mono-tech font-bold text-emerald-300">
                {Math.ceil(flagship.hull)}/{flagship.maxHull}
              </span>
              <span className="font-mono-tech text-cyan-300">• {playerFleet.length}/6</span>
            </div>
          )}

          <div className="glass-panel flex items-center gap-1 rounded-xl border border-amber-400/35 px-2.5 py-1">
            <Gem className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-mono-tech text-[11px] font-extrabold text-amber-200">
              {dilithium}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="glass-panel flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-300 hover:text-cyan-300 transition"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Strategic Beginning / Mid-Game Operations Tracker */}
      <div className="mx-auto mt-1.5 flex w-full max-w-6xl shrink-0 flex-wrap items-center gap-1.5">
        <span className="font-mono-tech text-[9px] font-bold tracking-widest text-slate-400 uppercase">
          SECTOR OPS:
        </span>
        <span
          className={`font-mono-tech rounded-full border px-2.5 py-0.5 text-[9px] font-bold ${
            hasSavedConvoy
              ? 'border-cyan-400/65 bg-cyan-950/85 text-cyan-200'
              : 'border-slate-700 bg-slate-900/70 text-slate-400'
          }`}
        >
          {hasSavedConvoy ? '✓' : '○'} I. Rescue SS Nightingale (South)
        </span>
        <span
          className={`font-mono-tech rounded-full border px-2.5 py-0.5 text-[9px] font-bold ${
            hasFullTaskForce
              ? 'border-sky-400/65 bg-sky-950/85 text-sky-200'
              : 'border-slate-700 bg-slate-900/70 text-slate-400'
          }`}
        >
          {hasFullTaskForce ? '✓' : '○'} II. Build 4+ Ship Armada ({playerFleet.length}/4)
        </span>
        <span
          className={`font-mono-tech rounded-full border px-2.5 py-0.5 text-[9px] font-bold ${
            hasBorgCodes
              ? 'border-emerald-400/65 bg-emerald-950/85 text-emerald-200'
              : 'border-slate-700 bg-slate-900/70 text-slate-400'
          }`}
        >
          {hasBorgCodes ? '✓' : '○'} III. Capture Borg Codes (Center — Disables Boss Adaptation!)
        </span>
      </div>

      {/* Main Interactive Star-Chart Canvas */}
      <main className="mx-auto mt-2 flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2">
        <div className="glass-panel relative min-h-0 flex-1 overflow-hidden rounded-2xl">
          {/* Lane Strategy Legend along top */}
          <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-between px-4 sm:px-10 font-mono-tech text-[9px] sm:text-[10px] font-bold tracking-widest uppercase">
            <span className="text-amber-300/85">NORTH: HIGH-BOUNTY / ALLY RENDEZVOUS</span>
            <span className="hidden md:inline text-sky-300/85">CENTER: CRITICAL INTEL & BORG CODES</span>
            <span className="text-emerald-300/85">SOUTH: RESCUE & SPACEDOCKS</span>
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
                {node.routeTag && (isReachable || node.type === 'boss') && (
                  <span className="font-mono-tech mb-1 whitespace-nowrap rounded-full border border-cyan-400/40 bg-slate-950/90 px-1.5 py-0.2 text-[7px] sm:text-[8px] font-bold text-cyan-200 uppercase">
                    {node.routeTag}
                  </span>
                )}
                <div
                  className={`relative flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border-2 shadow-lg transition-all ${
                    isCurrent
                      ? 'border-white bg-cyan-500/30 text-white shadow-[0_0_24px_rgba(34,211,238,0.85)]'
                      : isReachable
                        ? `${meta.color} ring-4 ring-cyan-400/25 shadow-[0_0_22px_rgba(34,211,238,0.45)] animate-pulse`
                        : node.visited
                          ? 'border-slate-600 bg-slate-900/75 text-slate-500 opacity-65'
                          : `${meta.color} opacity-55`
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <span
                  className={`font-mono-tech mt-1 max-w-[110px] sm:max-w-[170px] truncate rounded bg-slate-950/90 px-1.5 py-0.5 text-[8px] sm:text-[9.5px] font-bold tracking-wide ${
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

        {/* Bottom Rich Route Comparison & Tactical Briefing Card */}
        <div className="glass-panel flex shrink-0 flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 rounded-2xl px-4 py-2.5">
          {previewNode && (
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {previewNode.routeTag && (
                  <span className="font-mono-tech rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-200 border border-cyan-400/40">
                    {previewNode.routeTag}
                  </span>
                )}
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

              <p className="mt-1 text-[11px] sm:text-xs leading-snug text-slate-200">
                {previewNode.storySummary}
              </p>

              <div className="mt-1 flex flex-wrap items-center gap-2 font-mono-tech text-[10px]">
                {previewNode.enemyRoster && (
                  <span className="text-rose-300 font-bold">
                    HOSTILES ({previewNode.enemyRoster.length}): {previewNode.enemyRoster.map((id) => SHIP_CLASSES[id].name).join(' + ')}
                  </span>
                )}
                {previewNode.tacticalHint && (
                  <span className="flex items-center gap-1 text-amber-300">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    {previewNode.tacticalHint}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Fleet Escorts & Upgrades Quick Summary */}
          <div className="flex shrink-0 flex-wrap items-center gap-1">
            {escorts.slice(0, 3).map((e) => (
              <span
                key={e.uid}
                className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-950/60 px-2 py-0.5 text-[9px] font-bold text-cyan-200"
              >
                <Shield className="h-2.5 w-2.5 text-cyan-400" />
                {e.name}
              </span>
            ))}
            {upgrades.slice(-2).map((uid) => (
              <span
                key={uid}
                title={UPGRADE_CATALOG[uid].description}
                className="font-mono-tech hidden lg:inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-950/60 px-2 py-0.5 text-[9px] font-semibold text-amber-200"
              >
                <Cpu className="h-2.5 w-2.5 text-amber-400" />
                {UPGRADE_CATALOG[uid].name}
              </span>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
