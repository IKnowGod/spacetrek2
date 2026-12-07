import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertOctagon,
  ArrowLeft,
  Crosshair,
  Flame,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react'
import { soundEngine } from './audio/soundEngine'
import { BattleSummaryModal } from './components/BattleSummaryModal'
import { BattlefieldCanvas } from './components/BattlefieldCanvas'
import { CommandDeck } from './components/CommandDeck'
import { FloatingCombatText } from './components/FloatingCombatText'
import { GalaxyMapScreen } from './components/GalaxyMapScreen'
import { ShipHud } from './components/ShipHud'
import { ShipSelectOverlay } from './components/ShipSelectOverlay'
import { StarbaseModal } from './components/StarbaseModal'
import { StoryEventModal } from './components/StoryEventModal'
import { UpgradeDraftModal } from './components/UpgradeDraftModal'
import {
  BIOME_LABELS,
  drawUpgradeChoices,
  generateCampaignMap,
  getStoryEventById,
  loadCareerRecord,
  saveCareerRecord,
  SECTOR_ANOMALIES,
} from './data/roguelite'
import { ALL_OPPONENT_LIST, ESCORT_TEMPLATES, SHIP_CLASSES, STATUS_METADATA } from './data/ships'
import {
  addOrRefreshStatus,
  applyUpgradeToFlagship,
  canUseMove,
  createEscortWingmanState,
  createShipBattleState,
  fieldRepairFleet,
  hasStatus,
  processEndOfTurn,
  resolveMoveExecution,
} from './engine/combatEngine'
import { selectEnemyMove } from './engine/enemyAi'
import { Battlefield3D, type ShipScreenCoord } from './three/Battlefield3D'
import type {
  ActiveVfx3D,
  AttackVfxType,
  BattleLogEntry,
  BattleStats,
  CampaignMap,
  CampaignNode,
  CareerRecord,
  EscortRoleId,
  ExplosionEvent3D,
  FloatingTextItem,
  GameMode,
  GameScreen,
  MoveDefinition,
  PlayerShipClassId,
  PowerStance,
  SectorAnomaly,
  ShipBattleState,
  ShipClassId,
  SkirmishSize,
  SpaceBiomeId,
  StoryChoice,
  StoryEventDefinition,
  TurnPhase,
  UpgradeDefinition,
  UpgradeId,
} from './types/game'

function pickRandomOpponent(excludeId: PlayerShipClassId): ShipClassId {
  const pool = ALL_OPPONENT_LIST.filter((s) => s.id !== excludeId)
  return pool[Math.floor(Math.random() * pool.length)]?.id ?? 'klingon_bop'
}

function getVfxTiming(vfx: AttackVfxType): { impactMs: number; totalMs: number } {
  switch (vfx) {
    case 'ult_alpha_overload':
    case 'ult_picard_maneuver':
    case 'ult_omega_barrage':
    case 'ult_temporal_rift':
    case 'ult_wing_scramble':
    case 'ult_trivector_warp':
      return { impactMs: 600, totalMs: 1180 }
    case 'tricobalt_torpedo':
    case 'transphasic_torpedo':
    case 'plasma_torpedo':
      return { impactMs: 560, totalMs: 1000 }
    case 'photon_torpedo':
    case 'quantum_torpedo':
    case 'micro_torpedo_swarm':
      return { impactMs: 480, totalMs: 920 }
    case 'fighter_strike':
      return { impactMs: 440, totalMs: 980 }
    case 'multi_vector_assault':
      return { impactMs: 520, totalMs: 980 }
    case 'pulse_phaser':
    case 'disruptor_bolts':
      return { impactMs: 340, totalMs: 840 }
    case 'phaser_array':
    case 'wide_phaser':
    case 'precision_lance':
    case 'dual_phaser':
    case 'regen_phaser':
    case 'tachyon_drain':
    case 'spiral_disruptor':
    case 'polaron_beam':
    case 'borg_cutting_beam':
    case 'borg_assimilation':
      return { impactMs: 320, totalMs: 860 }
    case 'sensor_lock':
      return { impactMs: 300, totalMs: 700 }
    default:
      return { impactMs: 220, totalMs: 640 }
  }
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('select')
  const [mode, setMode] = useState<GameMode>('campaign')
  const [selectedShipId, setSelectedShipId] = useState<PlayerShipClassId>('sovereign')
  const [skirmishSize, setSkirmishSize] = useState<SkirmishSize>(3)
  const [skirmishBiome, setSkirmishBiome] = useState<SpaceBiomeId>('nebula')
  const [opponentChoice, setOpponentChoice] = useState<ShipClassId | 'random'>('random')
  const [muted, setMuted] = useState(false)
  const [career, setCareer] = useState<CareerRecord>(() => loadCareerRecord())

  // Campaign & Fleet State
  const [campaignMap, setCampaignMap] = useState<CampaignMap>(() => generateCampaignMap(1))
  const [activeNode, setActiveNode] = useState<CampaignNode | null>(null)
  const [activeEvent, setActiveEvent] = useState<StoryEventDefinition | null>(null)
  const [starbaseShop, setStarbaseShop] = useState<UpgradeDefinition[]>([])
  const [dilithium, setDilithium] = useState(110)
  const [lastRewardDilithium, setLastRewardDilithium] = useState(0)
  const [biome, setBiome] = useState<SpaceBiomeId>('frontier')
  const [anomaly, setAnomaly] = useState<SectorAnomaly>(SECTOR_ANOMALIES.clear_space)
  const [upgrades, setUpgrades] = useState<UpgradeId[]>([])
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeDefinition[]>([])
  const [pendingBossAdvance, setPendingBossAdvance] = useState(false)

  // Live 3D Fleet Combat State (Up to 3 Player Ships vs Up to 3 Enemy Ships!)
  const [playerFleet, setPlayerFleet] = useState<ShipBattleState[]>(() => [
    createShipBattleState('sovereign', 'player', 0),
  ])
  const [enemyFleet, setEnemyFleet] = useState<ShipBattleState[]>(() => [
    createShipBattleState('klingon_bop', 'enemy', 0),
  ])
  const [lockedEnemyUid, setLockedEnemyUid] = useState<string | null>(null)
  const [enemyIntents, setEnemyIntents] = useState<Record<string, MoveDefinition | null>>({})

  const [turn, setTurn] = useState(1)
  const [phase, setPhase] = useState<TurnPhase>('player_input')
  const [logs, setLogs] = useState<BattleLogEntry[]>([])
  const [floatingTexts, setFloatingTexts] = useState<FloatingTextItem[]>([])
  const [activeVfx, setActiveVfx] = useState<ActiveVfx3D | null>(null)
  const [explosions, setExplosions] = useState<ExplosionEvent3D[]>([])
  const [shieldFlashMap, setShieldFlashMap] = useState<Record<string, number>>({})
  const [shipAnimMap, setShipAnimMap] = useState<
    Record<string, { type: 'hit' | 'lunge' | 'evade' | 'destroyed'; at: number }>
  >({})
  const [screenCoords, setScreenCoords] = useState<Record<string, ShipScreenCoord>>({})
  const [parallax, setParallax] = useState({ x: 0, y: 0 })

  const [stats, setStats] = useState<BattleStats>({
    mode: 'campaign',
    sector: 1,
    nodesCleared: 0,
    shipsDefeated: 0,
    turns: 1,
    playerDamageDealt: 0,
    playerDamageTaken: 0,
    playerCrits: 0,
    playerHighestHit: 0,
    shieldBreaks: 0,
    ultimatesFired: 0,
    dilithiumEarned: 0,
    score: 0,
    winner: null,
  })

  // Fresh refs for async fleet turn choreography
  const playerFleetRef = useRef(playerFleet)
  const enemyFleetRef = useRef(enemyFleet)
  const lockedEnemyRef = useRef(lockedEnemyUid)
  const enemyIntentsRef = useRef(enemyIntents)
  const upgradesRef = useRef(upgrades)
  const anomalyRef = useRef(anomaly)
  const modeRef = useRef(mode)
  const activeNodeRef = useRef(activeNode)
  const campaignMapRef = useRef(campaignMap)
  const statsRef = useRef(stats)
  const turnRef = useRef(turn)
  const sessionRef = useRef(0)
  const timersRef = useRef<number[]>([])
  const lowHullAlertedRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    playerFleetRef.current = playerFleet
  }, [playerFleet])
  useEffect(() => {
    enemyFleetRef.current = enemyFleet
  }, [enemyFleet])
  useEffect(() => {
    lockedEnemyRef.current = lockedEnemyUid
  }, [lockedEnemyUid])
  useEffect(() => {
    enemyIntentsRef.current = enemyIntents
  }, [enemyIntents])
  useEffect(() => {
    upgradesRef.current = upgrades
  }, [upgrades])
  useEffect(() => {
    anomalyRef.current = anomaly
  }, [anomaly])
  useEffect(() => {
    modeRef.current = mode
  }, [mode])
  useEffect(() => {
    activeNodeRef.current = activeNode
  }, [activeNode])
  useEffect(() => {
    campaignMapRef.current = campaignMap
  }, [campaignMap])
  useEffect(() => {
    statsRef.current = stats
  }, [stats])
  useEffect(() => {
    turnRef.current = turn
  }, [turn])

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []
  }, [])

  const schedule = useCallback((fn: () => void, ms: number) => {
    const expected = sessionRef.current
    const id = window.setTimeout(() => {
      if (sessionRef.current !== expected) return
      fn()
    }, ms)
    timersRef.current.push(id)
    return id
  }, [])

  useEffect(() => () => clearScheduledTimers(), [clearScheduledTimers])

  const pushLog = useCallback((text: string, tone: BattleLogEntry['tone'], turnNum?: number) => {
    const entry: BattleLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      turn: turnNum ?? turnRef.current,
      text,
      tone,
    }
    setLogs((prev) => [...prev.slice(-24), entry])
  }, [])

  const spawnFloating = useCallback(
    (
      shipUid: string,
      text: string,
      tone: FloatingTextItem['tone'],
      subtext?: string,
      offsetY = 0
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const offsetX = Math.round((Math.random() - 0.5) * 38)
      setFloatingTexts((prev) => [...prev, { id, shipUid, text, subtext, tone, offsetX, offsetY }])
      schedule(() => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id))
      }, 1450)
    },
    [schedule]
  )

  const triggerExplosion = useCallback(
    (shipUid: string, intensity: 'hit' | 'heavy' | 'destroy', color = '#f97316') => {
      const ex: ExplosionEvent3D = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        shipUid,
        intensity,
        color,
        startedAt: performance.now(),
      }
      setExplosions((prev) => [...prev.slice(-14), ex])
    },
    []
  )

  const triggerShipAnim = useCallback((shipUid: string, type: 'hit' | 'lunge' | 'evade' | 'destroyed') => {
    setShipAnimMap((prev) => ({ ...prev, [shipUid]: { type, at: performance.now() } }))
  }, [])

  const flashShield = useCallback((shipUid: string) => {
    setShieldFlashMap((prev) => ({ ...prev, [shipUid]: (prev[shipUid] ?? 0) + 1 }))
  }, [])

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute()
    setMuted(nextMuted)
    if (!nextMuted) soundEngine.playUiClick(920)
  }, [])

  const handleChangeStance = useCallback(
    (stance: PowerStance) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      const flagship = playerFleetRef.current[0]
      if (!flagship || flagship.stance === stance) return
      soundEngine.playPowerShift(stance)
      const updated = playerFleetRef.current.map((s, idx) => (idx === 0 ? { ...s, stance } : s))
      playerFleetRef.current = updated
      setPlayerFleet(updated)
    },
    [phase, screen]
  )

  const handleSelectEnemy = useCallback((uid: string) => {
    const found = enemyFleetRef.current.find((e) => e.uid === uid && e.hull > 0)
    if (!found) return
    soundEngine.playUiClick(980)
    lockedEnemyRef.current = uid
    setLockedEnemyUid(uid)
  }, [])

  const recordCareer = useCallback(
    (wonFight: boolean, defeatedBoss: boolean, finalScore: number, reachedSector: number, endedRun: boolean) => {
      setCareer((prev) => {
        const nextStreak = wonFight ? prev.currentStreak + 1 : 0
        const updated: CareerRecord = {
          totalWins: prev.totalWins + (wonFight ? 1 : 0),
          bossesDefeated: prev.bossesDefeated + (defeatedBoss ? 1 : 0),
          bestSector: Math.max(prev.bestSector, reachedSector),
          bestScore: Math.max(prev.bestScore, finalScore),
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          totalRuns: prev.totalRuns + (endedRun ? 1 : 0),
        }
        saveCareerRecord(updated)
        return updated
      })
    },
    []
  )

  const computeEnemyIntents = useCallback(
    (enemies: ShipBattleState[], pFleet: ShipBattleState[]) => {
      const target = pFleet.find((s) => s.isFlagship && s.hull > 0) ?? pFleet.find((s) => s.hull > 0)
      const intents: Record<string, MoveDefinition | null> = {}
      for (const e of enemies) {
        intents[e.uid] = e.hull > 0 && target ? selectEnemyMove(e, target) : null
      }
      enemyIntentsRef.current = intents
      setEnemyIntents(intents)
    },
    []
  )

  // ================= LAUNCH A 3D FLEET BATTLE =================
  const launchCombatEncounter = useCallback(
    (params: {
      pFleet: ShipBattleState[]
      enemyClasses: ShipClassId[]
      enemyScale: number
      combatBiome: SpaceBiomeId
      combatAnomaly: SectorAnomaly
      title: string
      rewardDilithium: number
    }) => {
      sessionRef.current += 1
      clearScheduledTimers()

      const freshPlayerFleet = params.pFleet.map((s) => ({
        ...s,
        shields: s.maxShields,
        reactor: s.maxReactor,
        statuses: [],
        usedOneTimeMoves: [],
        firstAttackDone: false,
      }))

      // Scale multi-ship enemy squadrons slightly so 3v3 stays crisp & thrilling, never sloggy
      const multiScaleAdjust = params.enemyClasses.length >= 3 ? 0.86 : params.enemyClasses.length === 2 ? 0.92 : 1.0
      const freshEnemyFleet = params.enemyClasses.map((cls, idx) =>
        createShipBattleState(cls, 'enemy', idx, params.enemyScale * multiScaleAdjust)
      )

      playerFleetRef.current = freshPlayerFleet
      enemyFleetRef.current = freshEnemyFleet
      const firstTargetUid = freshEnemyFleet[0]?.uid ?? null
      lockedEnemyRef.current = firstTargetUid
      anomalyRef.current = params.combatAnomaly
      turnRef.current = 1
      lowHullAlertedRef.current.clear()

      setPlayerFleet(freshPlayerFleet)
      setEnemyFleet(freshEnemyFleet)
      setLockedEnemyUid(firstTargetUid)
      setBiome(params.combatBiome)
      setAnomaly(params.combatAnomaly)
      setLastRewardDilithium(params.rewardDilithium)
      setTurn(1)
      setPhase('player_input')
      setActiveVfx(null)
      setExplosions([])
      setFloatingTexts([])
      setShieldFlashMap({})
      setShipAnimMap({})
      computeEnemyIntents(freshEnemyFleet, freshPlayerFleet)

      const isBoss = freshEnemyFleet.some((e) => e.isBoss)
      setLogs([
        {
          id: `init-${Date.now()}`,
          turn: 1,
          text: `${isBoss ? 'RED ALERT — BORG ARMADA! ' : ''}${params.title}: ${freshPlayerFleet.length} Federation ship${freshPlayerFleet.length > 1 ? 's' : ''} vs ${freshEnemyFleet.length} hostile${freshEnemyFleet.length > 1 ? 's' : ''}! Click any 3D enemy ship or press Tab to switch target.`,
          tone: isBoss ? 'alert' : 'system',
        },
      ])
      setScreen('combat')
    },
    [clearScheduledTimers, computeEnemyIntents]
  )

  // ================= START NEW CAMPAIGN OR FLEET SKIRMISH =================
  const startNewRun = useCallback(() => {
    soundEngine.playUiClick(1040)
    modeRef.current = mode

    const flagship = createShipBattleState(selectedShipId, 'player', 0, 1, [])
    const freshStats: BattleStats = {
      mode,
      sector: 1,
      nodesCleared: 0,
      shipsDefeated: 0,
      turns: 1,
      playerDamageDealt: 0,
      playerDamageTaken: 0,
      playerCrits: 0,
      playerHighestHit: 0,
      shieldBreaks: 0,
      ultimatesFired: 0,
      dilithiumEarned: 0,
      score: 0,
      winner: null,
    }
    statsRef.current = freshStats
    setStats(freshStats)
    setUpgrades([])
    upgradesRef.current = []
    setPendingBossAdvance(false)

    if (mode === 'campaign') {
      // Campaign starts with Flagship + 1 starter Frigate wingman OR solo? Give 1 starter wingman in Campaign so fleet action feels immediate, with 1 more open slot to recruit!
      const starterWingman = createEscortWingmanState('saber_phaser', 1)
      const startingFleet = [flagship, starterWingman]
      playerFleetRef.current = startingFleet
      setPlayerFleet(startingFleet)
      setDilithium(120)

      const map1 = generateCampaignMap(1)
      campaignMapRef.current = map1
      setCampaignMap(map1)
      setActiveNode(null)
      setBiome('frontier')
      setScreen('map')
    } else {
      // Instant 1v1 / 2v2 / 3v3 Fleet Skirmish!
      const pFleet: ShipBattleState[] = [flagship]
      const escortRoles: EscortRoleId[] = ['defiant_raider', 'intrepid_medic']
      for (let i = 1; i < skirmishSize; i++) {
        pFleet.push(createEscortWingmanState(escortRoles[(i - 1) % escortRoles.length], i))
      }

      const mainOpp = opponentChoice === 'random' ? pickRandomOpponent(selectedShipId) : opponentChoice
      const enemyClasses: ShipClassId[] = [mainOpp]
      for (let i = 1; i < skirmishSize; i++) {
        enemyClasses.push(mainOpp === 'borg_cube' ? 'borg_sphere' : i === 1 ? 'klingon_bop' : 'cardassian_galor')
      }

      launchCombatEncounter({
        pFleet,
        enemyClasses,
        enemyScale: 1.0,
        combatBiome: skirmishBiome,
        combatAnomaly: SECTOR_ANOMALIES.clear_space,
        title: `${skirmishSize}v${skirmishSize} Fleet Skirmish`,
        rewardDilithium: 0,
      })
    }
  }, [launchCombatEncounter, mode, opponentChoice, selectedShipId, skirmishBiome, skirmishSize])

  // ================= STAR-CHART MAP NODE NAVIGATION =================
  const handleSelectMapNode = useCallback(
    (node: CampaignNode) => {
      soundEngine.playUiClick(960)
      const updatedMap: CampaignMap = {
        ...campaignMapRef.current,
        currentNodeId: node.id,
        nodes: campaignMapRef.current.nodes.map((n) =>
          n.id === node.id ? { ...n, visited: true } : n
        ),
      }
      campaignMapRef.current = updatedMap
      setCampaignMap(updatedMap)
      setActiveNode(node)
      activeNodeRef.current = node
      setBiome(node.biome)

      setStats((prev) => {
        const next = { ...prev, nodesCleared: prev.nodesCleared + 1 }
        statsRef.current = next
        return next
      })

      if (node.type === 'starbase') {
        setStarbaseShop(drawUpgradeChoices(upgradesRef.current, 3))
        setScreen('starbase')
        return
      }

      if (node.type === 'event') {
        setActiveEvent(getStoryEventById(node.eventId))
        setScreen('event')
        return
      }

      // Combat, Elite, or Sector Boss!
      launchCombatEncounter({
        pFleet: playerFleetRef.current,
        enemyClasses: node.enemyRoster ?? ['klingon_bop'],
        enemyScale: node.enemyScale ?? 1.0,
        combatBiome: node.biome,
        combatAnomaly: SECTOR_ANOMALIES[node.anomaly],
        title: node.name,
        rewardDilithium: node.rewardDilithium ?? 100,
      })
    },
    [launchCombatEncounter]
  )

  // ================= STORY EVENT CHOICE RESOLUTION =================
  const handleResolveStoryChoice = useCallback(
    (choice: StoryChoice) => {
      soundEngine.playUpgradeInstall()

      let nextDilithium = dilithium + (choice.dilithiumDelta ?? 0)
      let nextFleet = [...playerFleetRef.current]

      if (choice.hullDeltaPct) {
        nextFleet = nextFleet.map((s) => ({
          ...s,
          hull: Math.max(
            Math.round(s.maxHull * 0.15),
            Math.min(s.maxHull, Math.round(s.hull + s.maxHull * choice.hullDeltaPct!))
          ),
        }))
      }

      if (choice.recruitEscort) {
        if (nextFleet.length < 3) {
          nextFleet.push(
            createEscortWingmanState(
              choice.recruitEscort,
              nextFleet.length,
              nextFleet.map((s) => s.name)
            )
          )
        } else {
          nextDilithium += 110
        }
      }

      setDilithium(Math.max(0, nextDilithium))
      playerFleetRef.current = nextFleet
      setPlayerFleet(nextFleet)
      setActiveEvent(null)

      if (choice.triggerCombat) {
        launchCombatEncounter({
          pFleet: nextFleet,
          enemyClasses: choice.triggerCombat.enemies,
          enemyScale: 0.95 + (campaignMapRef.current.sector - 1) * 0.2,
          combatBiome: choice.triggerCombat.biome,
          combatAnomaly: SECTOR_ANOMALIES.clear_space,
          title: 'Subspace Ambush!',
          rewardDilithium: choice.triggerCombat.rewardDilithium,
        })
        return
      }

      if (choice.freeUpgrade) {
        setLastRewardDilithium(choice.dilithiumDelta && choice.dilithiumDelta > 0 ? choice.dilithiumDelta : 0)
        setUpgradeChoices(drawUpgradeChoices(upgradesRef.current, 3))
        setScreen('upgrade')
        return
      }

      setScreen('map')
    },
    [dilithium, launchCombatEncounter]
  )

  // ================= STARBASE SHOP ACTIONS =================
  const handleRepairFleetAtStarbase = useCallback(
    (cost: number) => {
      if (dilithium < cost) return
      soundEngine.playUpgradeInstall()
      setDilithium((d) => d - cost)
      const repaired = playerFleetRef.current.map((s) => ({
        ...s,
        shields: s.maxShields,
        armor: s.maxArmor,
        hull: s.maxHull,
      }))
      playerFleetRef.current = repaired
      setPlayerFleet(repaired)
    },
    [dilithium]
  )

  const handleRecruitAtStarbase = useCallback(
    (roleId: EscortRoleId, cost: number) => {
      if (dilithium < cost || playerFleetRef.current.length >= 3) return
      soundEngine.playUpgradeInstall()
      setDilithium((d) => d - cost)
      const nextFleet = [
        ...playerFleetRef.current,
        createEscortWingmanState(
          roleId,
          playerFleetRef.current.length,
          playerFleetRef.current.map((s) => s.name)
        ),
      ]
      playerFleetRef.current = nextFleet
      setPlayerFleet(nextFleet)
    },
    [dilithium]
  )

  const handleBuyUpgradeAtStarbase = useCallback(
    (upgradeId: UpgradeId, cost: number) => {
      if (dilithium < cost || upgradesRef.current.includes(upgradeId)) return
      soundEngine.playUpgradeInstall()
      setDilithium((d) => d - cost)
      const nextUpg = [...upgradesRef.current, upgradeId]
      upgradesRef.current = nextUpg
      setUpgrades(nextUpg)
      const updatedFleet = playerFleetRef.current.map((s, idx) =>
        idx === 0 ? applyUpgradeToFlagship(s, upgradeId, nextUpg) : s
      )
      playerFleetRef.current = updatedFleet
      setPlayerFleet(updatedFleet)
    },
    [dilithium]
  )

  // ================= POST-COMBAT UPGRADE SELECTION =================
  const handlePickPostCombatUpgrade = useCallback(
    (upgradeId: UpgradeId) => {
      soundEngine.playUpgradeInstall()
      const nextUpg = [...upgradesRef.current, upgradeId]
      upgradesRef.current = nextUpg
      setUpgrades(nextUpg)

      const updatedFleet = fieldRepairFleet(
        playerFleetRef.current.map((s, idx) =>
          idx === 0 ? applyUpgradeToFlagship(s, upgradeId, nextUpg) : s
        ),
        0.25
      )
      playerFleetRef.current = updatedFleet
      setPlayerFleet(updatedFleet)
      setUpgradeChoices([])

      if (pendingBossAdvance) {
        // Sector Boss defeated! Advance to next Sector Star-Chart (Endless Deep Space!)
        const nextSec = campaignMapRef.current.sector + 1
        const nextMap = generateCampaignMap(nextSec)
        campaignMapRef.current = nextMap
        setCampaignMap(nextMap)
        setPendingBossAdvance(false)
        setStats((prev) => {
          const next = { ...prev, sector: nextSec }
          statsRef.current = next
          return next
        })
      }
      setScreen('map')
    },
    [pendingBossAdvance]
  )

  // ================= COMBAT END HANDLING =================
  const finishCombat = useCallback(
    (winner: 'player' | 'enemy') => {
      setPhase('game_over')
      const wasBoss = enemyFleetRef.current.some((e) => e.isBoss)
      const curSector = campaignMapRef.current.sector
      const isCampaign = modeRef.current === 'campaign'
      const bounty = winner === 'player' ? lastRewardDilithium : 0

      const bonusScore =
        winner === 'player'
          ? (wasBoss ? 1400 : 450) + curSector * 200 + statsRef.current.shieldBreaks * 65
          : 0

      const updatedStats: BattleStats = {
        ...statsRef.current,
        dilithiumEarned: statsRef.current.dilithiumEarned + bounty,
        score: statsRef.current.score + bonusScore + Math.round(statsRef.current.playerDamageDealt * 0.15),
        winner,
      }
      statsRef.current = updatedStats
      setStats(updatedStats)

      if (winner === 'player' && bounty > 0) {
        setDilithium((d) => d + bounty)
      }

      recordCareer(
        winner === 'player',
        winner === 'player' && wasBoss,
        updatedStats.score,
        curSector,
        winner === 'enemy' || !isCampaign
      )

      schedule(() => {
        if (winner === 'player') {
          soundEngine.playVictory()
          if (isCampaign) {
            setPendingBossAdvance(wasBoss || activeNodeRef.current?.type === 'boss')
            setUpgradeChoices(drawUpgradeChoices(upgradesRef.current, 3))
            setScreen('upgrade')
          } else {
            setScreen('summary')
          }
        } else {
          soundEngine.playDefeat()
          setScreen('summary')
        }
      }, 1350)
    },
    [lastRewardDilithium, recordCareer, schedule]
  )

  const checkLowHullAlert = useCallback(
    (ship: ShipBattleState) => {
      if (ship.hull <= 0 || !ship.isFlagship) return
      if (ship.hull / ship.maxHull <= 0.25 && !lowHullAlertedRef.current.has(ship.uid)) {
        lowHullAlertedRef.current.add(ship.uid)
        soundEngine.playLowHullAlert()
        pushLog(`WARNING: ${ship.name} hull integrity critical (<25%)!`, 'alert')
      }
    },
    [pushLog]
  )

  // Apply a single ship's attack (supports primary target + AoE fleet splash!)
  const executeSingleShipAction = useCallback(
    (
      attackerUid: string,
      primaryTargetUid: string,
      move: MoveDefinition,
      onDone: () => void
    ) => {
      const pList = playerFleetRef.current
      const eList = enemyFleetRef.current
      const isPlayerAttacker = pList.some((s) => s.uid === attackerUid)
      const attackerShip = (isPlayerAttacker ? pList : eList).find((s) => s.uid === attackerUid)
      const defenderFleet = isPlayerAttacker ? eList : pList
      const primaryDefender =
        defenderFleet.find((s) => s.uid === primaryTargetUid && s.hull > 0) ??
        defenderFleet.find((s) => s.hull > 0)

      if (!attackerShip || attackerShip.hull <= 0 || !primaryDefender) {
        onDone()
        return
      }

      const splashTargets =
        move.aoeSplashRatio && move.baseDamage > 0
          ? defenderFleet.filter((s) => s.hull > 0 && s.uid !== primaryDefender.uid)
          : []
      const allTargetUids = [primaryDefender.uid, ...splashTargets.map((s) => s.uid)]

      // Pre-resolve primary strike so 3D VFX knows hit/crit state
      const primaryOutcome = resolveMoveExecution(attackerShip, primaryDefender, move, {
        playerUpgrades: upgradesRef.current,
        anomaly: anomalyRef.current.id,
      })

      // Pre-resolve splash hits if AoE move
      let runningAttacker = primaryOutcome.attacker
      const defenderUpdates = new Map<string, { ship: ShipBattleState; res: typeof primaryOutcome.resolution }>()
      defenderUpdates.set(primaryDefender.uid, {
        ship: primaryOutcome.defender,
        res: primaryOutcome.resolution,
      })

      for (const sp of splashTargets) {
        const spOut = resolveMoveExecution(runningAttacker, sp, move, {
          playerUpgrades: upgradesRef.current,
          anomaly: anomalyRef.current.id,
          damageScale: move.aoeSplashRatio,
          skipResourceSpend: true,
        })
        runningAttacker = spOut.attacker
        defenderUpdates.set(sp.uid, { ship: spOut.defender, res: spOut.resolution })
      }

      const timing = getVfxTiming(move.vfx)

      // Launch 3D Weapon VFX + Audio + Attacker Lunge!
      setActiveVfx({
        id: `${Date.now()}-${Math.random()}`,
        vfx: move.vfx,
        attackerUid,
        targetUids: allTargetUids,
        hit: primaryOutcome.resolution.hit,
        isCrit: primaryOutcome.resolution.isCrit,
        shieldHit: primaryOutcome.resolution.shieldDamage > 0,
        hullHit: primaryOutcome.resolution.hullDamage > 0 || primaryOutcome.resolution.armorDamage > 0,
        startedAt: performance.now(),
        durationMs: timing.totalMs,
      })

      if (move.vfx === 'cloak_roll') {
        triggerShipAnim(attackerUid, 'evade')
      } else if (move.baseDamage > 0) {
        triggerShipAnim(attackerUid, 'lunge')
      }

      if (move.isUltimate) {
        soundEngine.playUltimate()
        if (move.damageType === 'energy') soundEngine.playPhaser(move.vfx)
        else soundEngine.playTorpedoLaunch(move.vfx, 0.1)
      } else if (move.damageType === 'energy') {
        soundEngine.playPhaser(move.vfx)
      } else if (move.damageType === 'kinetic') {
        soundEngine.playTorpedoLaunch(move.vfx)
      } else {
        soundEngine.playBuff(move.vfx)
      }

      // Impact frame!
      schedule(() => {
        let killsThisHit = 0
        let totalDmgThisHit = 0
        let critsThisHit = 0
        let breaksThisHit = 0

        const applyUpdate = (list: ShipBattleState[]) =>
          list.map((s) => {
            if (s.uid === attackerUid) return runningAttacker
            const upd = defenderUpdates.get(s.uid)
            return upd ? upd.ship : s
          })

        let nextPFleet = applyUpdate(playerFleetRef.current)
        let nextEFleet = applyUpdate(enemyFleetRef.current)

        // Check if Enemy Escorts just got wiped -> trigger FLANKED +20% on Enemy Flagship!
        if (isPlayerAttacker) {
          const hadLiveEscortBefore = enemyFleetRef.current.some((e) => !e.isFlagship && e.hull > 0)
          const hasLiveEscortAfter = nextEFleet.some((e) => !e.isFlagship && e.hull > 0)
          if (hadLiveEscortBefore && !hasLiveEscortAfter) {
            nextEFleet = nextEFleet.map((e) =>
              e.isFlagship && e.hull > 0
                ? { ...e, statuses: addOrRefreshStatus(e.statuses, 'flanked', 99) }
                : e
            )
            const boss = nextEFleet.find((e) => e.isFlagship && e.hull > 0)
            if (boss) {
              spawnFloating(boss.uid, 'FLANKS EXPOSED!', 'break', '+20% DAMAGE TAKEN', -30)
              pushLog(`Escort screen eliminated — ${boss.name}'s flanks are exposed (+20% damage)!`, 'crit')
            }
          }
        }

        playerFleetRef.current = nextPFleet
        enemyFleetRef.current = nextEFleet
        setPlayerFleet(nextPFleet)
        setEnemyFleet(nextEFleet)

        // Process per-target feedback, explosions, and floating combat numbers
        for (const [defUid, { ship: defAfter, res }] of defenderUpdates.entries()) {
          if (move.baseDamage > 0 || (move.targetStatuses && move.targetStatuses.length > 0)) {
            if (!res.hit) {
              soundEngine.playMiss()
              triggerShipAnim(defUid, 'evade')
              spawnFloating(defUid, 'EVADED', 'miss', 'MISS')
            } else {
              totalDmgThisHit += res.totalDamage
              if (res.isCrit) critsThisHit += 1
              if (res.shieldBreakTriggered) breaksThisHit += 1

              if (res.shieldBreakTriggered) soundEngine.playShieldBreak()
              else if (res.shieldDamage > 0) soundEngine.playShieldImpact()

              if (res.shieldDamage > 0) flashShield(defUid)
              if (res.armorDamage > 0 || res.hullDamage > 0) {
                soundEngine.playHullImpact(res.isCrit, res.heavyImpact)
                triggerShipAnim(defUid, 'hit')
                triggerExplosion(
                  defUid,
                  res.isCrit || res.heavyImpact ? 'heavy' : 'hit',
                  move.vfx === 'borg_cutting_beam' ? '#4ade80' : move.damageType === 'energy' ? '#38bdf8' : '#f97316'
                )
              } else if (res.shieldDamage > 0) {
                triggerShipAnim(defUid, 'hit')
              }

              let yStack = -14
              if (res.shieldBreakTriggered) {
                spawnFloating(defUid, 'SHIELD BREAK!', 'break', 'STAGGERED -40%', yStack - 20)
              }
              if (res.isCrit) {
                spawnFloating(defUid, 'CRITICAL!', 'crit', undefined, yStack)
                yStack += 22
              }
              if (res.shieldDamage > 0) {
                spawnFloating(defUid, `-${res.shieldDamage}`, 'shield', 'SHLD', yStack)
                yStack += 20
              }
              if (res.armorDamage > 0) {
                spawnFloating(defUid, `-${res.armorDamage}`, 'armor', 'ARM', yStack)
                yStack += 20
              }
              if (res.hullDamage > 0) {
                spawnFloating(defUid, `-${res.hullDamage}`, 'hull', 'HULL', yStack)
                yStack += 20
              }
              if (res.reflectedDamage > 0) {
                spawnFloating(attackerUid, `-${res.reflectedDamage}`, 'shield', 'REFLECT', -16)
              }

              // Ship Destroyed Cinema Explosion!
              if (defAfter.hull <= 0) {
                killsThisHit += 1
                triggerShipAnim(defUid, 'destroyed')
                triggerExplosion(defUid, 'destroy', '#f97316')
                soundEngine.playShipDestroyed()
                pushLog(`${defAfter.name} warp core breached — DESTROYED!`, 'alert')
              } else {
                checkLowHullAlert(defAfter)
              }
            }
          }
        }

        // Self heals & buffs callouts
        const pRes = primaryOutcome.resolution
        let selfY = -10
        if (pRes.shieldRestored > 0) {
          spawnFloating(attackerUid, `+${pRes.shieldRestored}`, 'shield', 'SHLD', selfY)
          selfY += 20
        }
        if (pRes.armorRestored > 0) {
          spawnFloating(attackerUid, `+${pRes.armorRestored}`, 'armor', 'ARM', selfY)
          selfY += 20
        }
        if (pRes.hullRestored > 0) {
          spawnFloating(attackerUid, `+${pRes.hullRestored}`, 'heal', 'HULL', selfY)
          selfY += 20
        }
        if (pRes.appliedSelfStatuses.length > 0) {
          spawnFloating(attackerUid, STATUS_METADATA[pRes.appliedSelfStatuses[0]].shortLabel, 'status', undefined, selfY)
        }

        pushLog(
          pRes.summaryLine,
          pRes.isCrit || pRes.shieldBreakTriggered ? 'crit' : isPlayerAttacker ? 'player' : 'enemy'
        )

        // Update run stats
        setStats((prev) => {
          const next: BattleStats = {
            ...prev,
            shipsDefeated: prev.shipsDefeated + (isPlayerAttacker ? killsThisHit : 0),
            playerDamageDealt: prev.playerDamageDealt + (isPlayerAttacker ? totalDmgThisHit : pRes.reflectedDamage),
            playerDamageTaken: prev.playerDamageTaken + (!isPlayerAttacker ? totalDmgThisHit : 0),
            playerCrits: prev.playerCrits + (isPlayerAttacker ? critsThisHit : 0),
            playerHighestHit: isPlayerAttacker ? Math.max(prev.playerHighestHit, totalDmgThisHit) : prev.playerHighestHit,
            shieldBreaks: prev.shieldBreaks + (isPlayerAttacker ? breaksThisHit : 0),
            ultimatesFired: prev.ultimatesFired + (isPlayerAttacker && move.isUltimate ? 1 : 0),
          }
          statsRef.current = next
          return next
        })

        // Auto-retarget next live enemy if locked target just exploded
        const curLocked = enemyFleetRef.current.find((e) => e.uid === lockedEnemyRef.current && e.hull > 0)
        if (!curLocked) {
          const nextLive = enemyFleetRef.current.find((e) => e.hull > 0)
          lockedEnemyRef.current = nextLive?.uid ?? null
          setLockedEnemyUid(nextLive?.uid ?? null)
        }
      }, timing.impactMs)

      schedule(() => {
        setActiveVfx(null)
        const anyEnemyAlive = enemyFleetRef.current.some((e) => e.hull > 0)
        const flagshipAlive = playerFleetRef.current[0]?.hull > 0
        if (!anyEnemyAlive) {
          finishCombat('player')
          return
        }
        if (!flagshipAlive) {
          finishCombat('enemy')
          return
        }
        onDone()
      }, timing.totalMs + 70)
    },
    [checkLowHullAlert, finishCombat, flashShield, pushLog, schedule, spawnFloating, triggerExplosion, triggerShipAnim]
  )

  // ================= END OF TURN TICK =================
  const concludeRound = useCallback(() => {
    const opts = { playerUpgrades: upgradesRef.current, anomaly: anomalyRef.current.id }

    const nextP = playerFleetRef.current.map((s) => {
      if (s.hull <= 0) return s
      const r = processEndOfTurn(s, opts)
      if (r.hullNaniteHeal > 0) spawnFloating(s.uid, `+${r.hullNaniteHeal}`, 'heal', 'NANITE', -22)
      if (r.burnDamage > 0) spawnFloating(s.uid, `-${r.burnDamage}`, 'debuff', 'BURN')
      return r.ship
    })

    const nextE = enemyFleetRef.current.map((s) => {
      if (s.hull <= 0) return s
      const r = processEndOfTurn(s, opts)
      if (r.burnDamage > 0) {
        spawnFloating(s.uid, `-${r.burnDamage}`, 'debuff', 'BURN')
        if (r.ship.hull <= 0) {
          triggerShipAnim(s.uid, 'destroyed')
          triggerExplosion(s.uid, 'destroy', '#f97316')
          soundEngine.playShipDestroyed()
        }
      }
      return r.ship
    })

    playerFleetRef.current = nextP
    enemyFleetRef.current = nextE
    setPlayerFleet(nextP)
    setEnemyFleet(nextE)

    if (!nextE.some((e) => e.hull > 0)) {
      finishCombat('player')
      return
    }
    if (!nextP[0] || nextP[0].hull <= 0) {
      finishCombat('enemy')
      return
    }

    computeEnemyIntents(nextE, nextP)
    const nextTurn = turnRef.current + 1
    turnRef.current = nextTurn
    setTurn(nextTurn)
    setStats((prev) => ({ ...prev, turns: prev.turns + 1 }))
    setPhase('player_input')
  }, [computeEnemyIntents, finishCombat, spawnFloating, triggerExplosion, triggerShipAnim])

  // ================= ENEMY SQUADRON SEQUENTIAL VOLLEY =================
  const runEnemySquadronTurn = useCallback(() => {
    setPhase('enemy_thinking')
    const aliveEnemies = enemyFleetRef.current.filter((e) => e.hull > 0).map((e) => e.uid)

    const stepEnemy = (idx: number) => {
      if (idx >= aliveEnemies.length) {
        concludeRound()
        return
      }
      const enemyUid = aliveEnemies[idx]
      const enemyShip = enemyFleetRef.current.find((e) => e.uid === enemyUid && e.hull > 0)
      if (!enemyShip) {
        stepEnemy(idx + 1)
        return
      }

      // Enemy picks a live player ship (72% Flagship, 28% live Escort so Escorts soak real fleet heat!)
      const livePlayers = playerFleetRef.current.filter((p) => p.hull > 0)
      if (livePlayers.length === 0) {
        finishCombat('enemy')
        return
      }
      const escortsAlive = livePlayers.filter((p) => !p.isFlagship)
      const targetPlayer =
        escortsAlive.length > 0 && Math.random() < 0.3
          ? escortsAlive[Math.floor(Math.random() * escortsAlive.length)]
          : livePlayers[0]

      const planned = enemyIntentsRef.current[enemyUid]
      const chosen =
        planned && canUseMove(enemyShip, planned)
          ? planned
          : selectEnemyMove(enemyShip, targetPlayer)

      if (!chosen) {
        const boosted = enemyFleetRef.current.map((e) =>
          e.uid === enemyUid ? { ...e, reactor: Math.min(e.maxReactor, e.reactor + 30) } : e
        )
        enemyFleetRef.current = boosted
        setEnemyFleet(boosted)
        spawnFloating(enemyUid, '+30⚡', 'status', 'AUX POWER')
        schedule(() => stepEnemy(idx + 1), 360)
        return
      }

      setPhase('enemy_animating')
      executeSingleShipAction(enemyUid, targetPlayer.uid, chosen, () => {
        schedule(() => stepEnemy(idx + 1), 160)
      })
    }

    schedule(() => stepEnemy(0), 340)
  }, [concludeRound, executeSingleShipAction, finishCombat, schedule, spawnFloating])

  // ================= PLAYER ESCORT WINGMEN VOLLEY =================
  const runPlayerWingmenTurn = useCallback(() => {
    const aliveWingmen = playerFleetRef.current.filter((p) => !p.isFlagship && p.hull > 0)
    if (aliveWingmen.length === 0) {
      runEnemySquadronTurn()
      return
    }
    setPhase('wingmen_animating')

    const stepWingman = (idx: number) => {
      if (idx >= aliveWingmen.length) {
        runEnemySquadronTurn()
        return
      }
      const wingman = playerFleetRef.current.find((p) => p.uid === aliveWingmen[idx].uid && p.hull > 0)
      const targetEnemy =
        enemyFleetRef.current.find((e) => e.uid === lockedEnemyRef.current && e.hull > 0) ??
        enemyFleetRef.current.find((e) => e.hull > 0)

      if (!wingman || !wingman.escortRole || !targetEnemy) {
        stepWingman(idx + 1)
        return
      }

      const tmpl = ESCORT_TEMPLATES[wingman.escortRole]
      // Support wingman transfers shields to Flagship!
      if (tmpl.flagshipShieldSupport && playerFleetRef.current[0]) {
        const flag = playerFleetRef.current[0]
        const before = flag.shields
        const nextShields = Math.min(flag.maxShields, flag.shields + tmpl.flagshipShieldSupport)
        const gained = Math.round(nextShields - before)
        if (gained > 0) {
          const updated = playerFleetRef.current.map((p, i) =>
            i === 0 ? { ...p, shields: nextShields } : p
          )
          playerFleetRef.current = updated
          setPlayerFleet(updated)
          spawnFloating(flag.uid, `+${gained}`, 'shield', `${wingman.name} SUPPORT`, -24)
        }
      }

      executeSingleShipAction(wingman.uid, targetEnemy.uid, tmpl.actionMove, () => {
        schedule(() => stepWingman(idx + 1), 140)
      })
    }

    schedule(() => stepWingman(0), 180)
  }, [executeSingleShipAction, runEnemySquadronTurn, schedule, spawnFloating])

  // ================= PLAYER FLAGSHIP ACTION =================
  const handlePlayerSelectMove = useCallback(
    (move: MoveDefinition) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      const flagship = playerFleetRef.current[0]
      const targetEnemy =
        enemyFleetRef.current.find((e) => e.uid === lockedEnemyRef.current && e.hull > 0) ??
        enemyFleetRef.current.find((e) => e.hull > 0)
      if (!flagship || !targetEnemy || !canUseMove(flagship, move, upgradesRef.current)) return

      soundEngine.playUiClick(move.isUltimate ? 1120 : 820)
      setPhase('player_animating')
      executeSingleShipAction(flagship.uid, targetEnemy.uid, move, () => {
        runPlayerWingmenTurn()
      })
    },
    [executeSingleShipAction, phase, runPlayerWingmenTurn, screen]
  )

  const handleEmergencyRecharge = useCallback(() => {
    if (phase !== 'player_input' || screen !== 'combat') return
    const flagship = playerFleetRef.current[0]
    if (!flagship) return
    soundEngine.playBuff('countermeasures')
    const updated = playerFleetRef.current.map((s, idx) =>
      idx === 0 ? { ...s, reactor: Math.min(s.maxReactor, s.reactor + 30) } : s
    )
    playerFleetRef.current = updated
    setPlayerFleet(updated)
    spawnFloating(flagship.uid, '+30⚡', 'status', 'AUX POWER')
    pushLog(`${flagship.name} diverted auxiliary power (+30 Reactor).`, 'player')
    setPhase('player_animating')
    schedule(() => runPlayerWingmenTurn(), 420)
  }, [phase, pushLog, runPlayerWingmenTurn, schedule, screen, spawnFloating])

  // Keyboard bindings: 1-4 moves, 5/Space Ultimate, Q/W/E Stance, Tab cycle enemy target, M Mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      const key = e.key.toLowerCase()
      if (key === 'm') {
        handleToggleMute()
        return
      }
      if (screen !== 'combat' || phase !== 'player_input') return

      if (e.key === 'Tab') {
        e.preventDefault()
        const live = enemyFleetRef.current.filter((s) => s.hull > 0)
        if (live.length > 1) {
          const curIdx = live.findIndex((s) => s.uid === lockedEnemyRef.current)
          const next = live[(curIdx + 1) % live.length]
          handleSelectEnemy(next.uid)
        }
        return
      }
      if (key === 'q') {
        handleChangeStance('weapons')
        return
      }
      if (key === 'w') {
        handleChangeStance('shields')
        return
      }
      if (key === 'e') {
        handleChangeStance('impulse')
        return
      }
      if (key === '5' || e.code === 'Space') {
        const flag = playerFleetRef.current[0]
        const ult = flag ? SHIP_CLASSES[flag.classId].ultimate : undefined
        if (flag && ult && canUseMove(flag, ult, upgradesRef.current)) {
          e.preventDefault()
          handlePlayerSelectMove(ult)
        }
        return
      }
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < 4) {
        const flag = playerFleetRef.current[0]
        const move = flag ? SHIP_CLASSES[flag.classId].moves[idx] : undefined
        if (flag && move && canUseMove(flag, move, upgradesRef.current)) {
          handlePlayerSelectMove(move)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleChangeStance, handlePlayerSelectMove, handleSelectEnemy, handleToggleMute, phase, screen])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    setParallax({
      x: (e.clientX / window.innerWidth - 0.5) * -14,
      y: (e.clientY / window.innerHeight - 0.5) * -10,
    })
  }

  const flagship = playerFleet[0]
  const lockedEnemy =
    enemyFleet.find((e) => e.uid === lockedEnemyUid && e.hull > 0) ??
    enemyFleet.find((e) => e.hull > 0) ??
    enemyFleet[0]
  const flagshipDef = flagship ? SHIP_CLASSES[flagship.classId] : SHIP_CLASSES.sovereign

  const eitherLowHull =
    screen === 'combat' &&
    Boolean(
      (flagship && flagship.hull > 0 && flagship.hull / flagship.maxHull <= 0.25) ||
        (lockedEnemy && lockedEnemy.hull > 0 && lockedEnemy.hull / lockedEnemy.maxHull <= 0.25)
    )

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#030712] select-none"
    >
      {/* 6 Distinct Animated Space Biome Backgrounds */}
      <BattlefieldCanvas biome={biome} parallaxX={parallax.x} parallaxY={parallax.y} />

      {eitherLowHull && (
        <div
          aria-hidden="true"
          className="animate-red-alert pointer-events-none fixed inset-0 z-10 shadow-[inset_0_0_95px_rgba(220,38,38,0.65)]"
        />
      )}

      {/* SCREEN 1: HANGAR WITH INTERACTIVE 3D SHIP TURNTABLE */}
      {screen === 'select' && (
        <ShipSelectOverlay
          selectedShipId={selectedShipId}
          mode={mode}
          skirmishSize={skirmishSize}
          skirmishBiome={skirmishBiome}
          opponentChoice={opponentChoice}
          career={career}
          muted={muted}
          onSelectShip={(id) => {
            soundEngine.playUiClick(760)
            setSelectedShipId(id)
          }}
          onSelectMode={(m) => {
            soundEngine.playUiClick(840)
            setMode(m)
          }}
          onSelectSkirmishSize={(sz) => {
            soundEngine.playUiClick(900)
            setSkirmishSize(sz)
          }}
          onSelectSkirmishBiome={(b) => {
            setSkirmishBiome(b)
            setBiome(b)
          }}
          onSelectOpponent={setOpponentChoice}
          onToggleMute={handleToggleMute}
          onStartBattle={startNewRun}
        />
      )}

      {/* SCREEN 2: INTERACTIVE STAR-CHART CAMPAIGN MAP */}
      {screen === 'map' && (
        <GalaxyMapScreen
          map={campaignMap}
          playerFleet={playerFleet}
          dilithium={dilithium}
          upgrades={upgrades}
          muted={muted}
          onSelectNode={handleSelectMapNode}
          onToggleMute={handleToggleMute}
          onAbandonRun={() => {
            soundEngine.playUiClick(640)
            setScreen('select')
          }}
        />
      )}

      {/* SCREEN 3: 3D FLEET COMBAT ARENA */}
      {(screen === 'combat' || screen === 'upgrade' || screen === 'summary') && flagship && lockedEnemy && (
        <div className="relative z-20 flex h-dvh w-full flex-col overflow-hidden">
          {/* TOP HUD */}
          <header className="relative z-30 grid grid-cols-2 sm:flex shrink-0 items-start justify-between gap-1.5 sm:gap-2 px-2 pt-2 sm:px-4 sm:pt-3">
            {/* Left: Player Flagship HUD + Escort Wingmen Mini-Pills */}
            <div className="flex min-w-0 flex-col gap-1 sm:w-[335px]">
              <ShipHud
                ship={flagship}
                align="left"
                isActiveTurn={phase === 'player_input'}
                upgrades={upgrades}
              />
              {playerFleet.length > 1 && (
                <div className="flex flex-wrap gap-1">
                  {playerFleet.slice(1).map((esc) => (
                    <div
                      key={esc.uid}
                      className={`glass-panel-subtle font-mono-tech flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[9px] ${
                        esc.hull <= 0 ? 'opacity-40 line-through text-slate-500' : 'text-cyan-200'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                      <span className="font-bold">{esc.name}</span>
                      <span className="text-emerald-300">
                        {esc.hull > 0 ? `${Math.ceil(esc.hull)}/${esc.maxHull}` : 'LOST'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Center Tactical Sector / Turn / Biome Pill */}
            <div className="glass-panel hidden sm:flex shrink-0 flex-col items-center gap-1 rounded-xl px-3.5 py-1.5">
              <div className="flex items-center gap-2">
                <button
                  id="btn-back-hangar"
                  type="button"
                  title="Return to Hangar"
                  onClick={() => {
                    sessionRef.current += 1
                    clearScheduledTimers()
                    soundEngine.playUiClick(640)
                    setScreen('select')
                  }}
                  className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <span className="font-display text-xs font-extrabold tracking-[0.16em] text-slate-100">
                  {mode === 'campaign' ? `SEC ${String(campaignMap.sector).padStart(2, '0')} • ` : ''}
                  T{String(turn).padStart(2, '0')}
                </span>
                <button
                  id="btn-mute-combat"
                  type="button"
                  title={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
                  onClick={handleToggleMute}
                  className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300 transition"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>
              <span
                className={`font-mono-tech text-[10px] font-bold tracking-widest uppercase ${
                  phase === 'player_input'
                    ? 'text-cyan-300'
                    : phase === 'wingmen_animating'
                      ? 'text-sky-300'
                      : phase === 'enemy_thinking' || phase === 'enemy_animating'
                        ? 'text-rose-400'
                        : 'text-amber-300'
                }`}
              >
                {phase === 'player_input'
                  ? 'YOUR COMMAND'
                  : phase === 'wingmen_animating'
                    ? 'WINGMEN ENGAGING'
                    : phase === 'player_animating'
                      ? 'FIRING SALVO'
                      : phase === 'enemy_thinking' || phase === 'enemy_animating'
                        ? 'HOSTILE FLEET FIRE'
                        : 'BATTLE ENDED'}
              </span>
              <span
                title={anomaly.description}
                className={`font-mono-tech rounded border px-2 py-0.5 text-[9px] font-bold ${
                  anomaly.id !== 'clear_space' ? anomaly.accentClass : BIOME_LABELS[biome].badgeClass
                }`}
              >
                {anomaly.id !== 'clear_space'
                  ? `${anomaly.name}: ${anomaly.shortRule}`
                  : BIOME_LABELS[biome].name}
              </span>
            </div>

            {/* Right: Locked Enemy Ship HUD + Clickable Enemy Squadron Target Selector Pills */}
            <div className="flex min-w-0 flex-col items-end gap-1 sm:w-[335px]">
              <ShipHud
                ship={lockedEnemy}
                align="right"
                isActiveTurn={phase === 'enemy_thinking' || phase === 'enemy_animating'}
              />
              {enemyFleet.length > 1 && (
                <div className="flex flex-wrap justify-end gap-1">
                  {enemyFleet.map((en) => {
                    const isLocked = en.uid === lockedEnemy.uid
                    const dead = en.hull <= 0
                    return (
                      <button
                        key={en.uid}
                        type="button"
                        disabled={dead}
                        onClick={() => handleSelectEnemy(en.uid)}
                        title="Click or press Tab to focus-fire this enemy ship"
                        className={`font-mono-tech flex items-center gap-1 rounded-md border px-2 py-0.5 text-[9px] font-bold transition ${
                          dead
                            ? 'border-slate-800 bg-slate-950/60 text-slate-600 line-through cursor-not-allowed'
                            : isLocked
                              ? 'border-rose-400 bg-rose-950/85 text-rose-100 cursor-pointer ring-1 ring-rose-400/50'
                              : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-rose-400/60 cursor-pointer'
                        }`}
                      >
                        <Crosshair className="h-2.5 w-2.5 text-rose-400" />
                        <span>{en.name}</span>
                        {!dead && (
                          <span className="text-amber-300">
                            {Math.round((en.hull / en.maxHull) * 100)}%
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </header>

          {/* CENTER REAL-TIME 3D WEBGL FLEET STAGE */}
          <main className="relative min-h-0 flex-1 overflow-hidden">
            <Battlefield3D
              playerFleet={playerFleet}
              enemyFleet={enemyFleet}
              lockedEnemyUid={lockedEnemy.uid}
              biome={biome}
              activeVfx={activeVfx}
              explosions={explosions}
              shieldFlashMap={shieldFlashMap}
              shipAnimMap={shipAnimMap}
              onSelectEnemy={handleSelectEnemy}
              onUpdateScreenCoords={setScreenCoords}
            />

            {/* 3D-Projected Per-Ship Overlays (Enemy Telegraphed Intents, Borg Adaptation, Mini Fleet Bars) */}
            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              {enemyFleet.map((en) => {
                if (en.hull <= 0) return null
                const pt = screenCoords[en.uid]
                if (!pt) return null
                const intent = enemyIntents[en.uid]
                const isLocked = en.uid === lockedEnemy.uid
                return (
                  <div
                    key={en.uid}
                    style={{ left: `${pt.x}px`, top: `${pt.y}px` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    {/* Telegraphed Enemy Intent Pill */}
                    {intent && phase === 'player_input' && (
                      <div
                        className={`font-mono-tech absolute -top-14 sm:-top-16 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[9px] font-bold shadow-lg ${
                          intent.damageType === 'kinetic'
                            ? 'border-rose-400/65 bg-rose-950/90 text-rose-200'
                            : intent.damageType === 'energy'
                              ? 'border-amber-400/65 bg-amber-950/90 text-amber-200'
                              : 'border-cyan-400/55 bg-slate-900/90 text-cyan-200'
                        }`}
                      >
                        {intent.damageType === 'kinetic' ? (
                          <Flame className="h-2.5 w-2.5 text-rose-400" />
                        ) : intent.damageType === 'energy' ? (
                          <Zap className="h-2.5 w-2.5 text-amber-400" />
                        ) : (
                          <Shield className="h-2.5 w-2.5 text-cyan-400" />
                        )}
                        <span>{intent.intentTag ?? intent.name.toUpperCase()}</span>
                      </div>
                    )}

                    {/* Mini 3D Ship Health/Shield Bar when multiple ships are on screen */}
                    {enemyFleet.length > 1 && (
                      <div
                        className={`mt-14 sm:mt-16 w-24 rounded-md bg-slate-950/85 px-1.5 py-0.5 border ${
                          isLocked ? 'border-rose-400/75' : 'border-slate-700/70'
                        }`}
                      >
                        <div className="font-mono-tech truncate text-center text-[8px] font-bold text-slate-200">
                          {en.name}
                        </div>
                        <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-cyan-400"
                            style={{ width: `${(en.shields / en.maxShields) * 100}%` }}
                          />
                        </div>
                        <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${(en.hull / en.maxHull) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Borg Adaptation Callout */}
                    {en.classId === 'borg_cube' &&
                      (hasStatus(en, 'adaptedEnergy') || hasStatus(en, 'adaptedKinetic')) && (
                        <div className="font-mono-tech mt-1 flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-400/70 bg-emerald-950/90 px-2 py-0.5 text-[9px] font-bold text-emerald-200">
                          <AlertOctagon className="h-3 w-3 text-emerald-400" />
                          {hasStatus(en, 'adaptedEnergy')
                            ? 'ADAPTED: ENERGY -> USE TORPEDOES!'
                            : 'ADAPTED: KINETIC -> USE PHASERS!'}
                        </div>
                      )}
                  </div>
                )
              })}

              {/* Player Overdrive Ready Floating Badge */}
              {flagship.overdrive >= 100 && screenCoords[flagship.uid] && (
                <div
                  style={{
                    left: `${screenCoords[flagship.uid].x}px`,
                    top: `${screenCoords[flagship.uid].y - 68}px`,
                  }}
                  className="font-mono-tech absolute -translate-x-1/2 flex items-center gap-1 whitespace-nowrap rounded-full border border-yellow-300/75 bg-amber-950/90 px-2.5 py-0.5 text-[9px] font-extrabold text-yellow-200 animate-pulse"
                >
                  <Sparkles className="h-3 w-3 text-yellow-300" />
                  OVERDRIVE 100% READY [5]
                </div>
              )}
            </div>

            {/* Live 3D-Projected Floating Combat Text */}
            <FloatingCombatText items={floatingTexts} coords={screenCoords} />
          </main>

          {/* BOTTOM COMMAND DECK */}
          <CommandDeck
            player={flagship}
            moves={flagshipDef.moves}
            ultimate={flagshipDef.ultimate}
            upgrades={upgrades}
            disabled={phase !== 'player_input' || screen !== 'combat'}
            logs={logs}
            onSelectMove={handlePlayerSelectMove}
            onChangeStance={handleChangeStance}
            onEmergencyRecharge={handleEmergencyRecharge}
          />
        </div>
      )}

      {/* STORY EVENT MODAL (CAMPAIGN MIDDLE!) */}
      {screen === 'event' && activeEvent && (
        <StoryEventModal
          event={activeEvent}
          dilithium={dilithium}
          fleetCount={playerFleet.length}
          onResolveChoice={handleResolveStoryChoice}
        />
      )}

      {/* FEDERATION STARBASE SPACEDOCK MODAL */}
      {screen === 'starbase' && (
        <StarbaseModal
          stationName={activeNode?.name ?? 'Federation Starbase'}
          dilithium={dilithium}
          playerFleet={playerFleet}
          ownedUpgrades={upgrades}
          shopUpgrades={starbaseShop}
          onRepairFleet={handleRepairFleetAtStarbase}
          onRecruitEscort={handleRecruitAtStarbase}
          onBuyUpgrade={handleBuyUpgradeAtStarbase}
          onDepart={() => {
            soundEngine.playUiClick(820)
            setScreen('map')
          }}
        />
      )}

      {/* POST-COMBAT / EVENT TECH UPGRADE DRAFT */}
      {screen === 'upgrade' && (
        <UpgradeDraftModal
          title={pendingBossAdvance ? `Sector ${campaignMap.sector} Borg Armada Defeated!` : 'Select Starship Tech Upgrade'}
          subtitle={
            pendingBossAdvance
              ? 'Preparing Warp Jump to Next Deep Space Sector'
              : 'Hostile Fleet Neutralized • Field Repair Complete'
          }
          dilithiumEarned={lastRewardDilithium}
          choices={upgradeChoices}
          onPickUpgrade={handlePickPostCombatUpgrade}
        />
      )}

      {/* DEBRIEF SUMMARY MODAL */}
      {screen === 'summary' && flagship && (
        <BattleSummaryModal
          stats={stats}
          career={career}
          upgrades={upgrades}
          flagship={flagship}
          onPlayAgain={startNewRun}
          onChangeShip={() => {
            soundEngine.playUiClick(760)
            setScreen('select')
          }}
        />
      )}
    </div>
  )
}
