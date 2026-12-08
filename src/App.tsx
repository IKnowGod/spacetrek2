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
import { CinematicOverlay } from './components/CinematicOverlay'
import { CombatEffectsCanvas } from './components/CombatEffectsCanvas'
import { CommandDeck } from './components/CommandDeck'
import { FloatingCombatText } from './components/FloatingCombatText'
import { GalaxyMapScreen } from './components/GalaxyMapScreen'
import { ShieldBubble } from './components/ShieldBubble'
import { ShipHud } from './components/ShipHud'
import { ShipSelectOverlay } from './components/ShipSelectOverlay'
import { StarbaseModal } from './components/StarbaseModal'
import { StarshipSvg } from './components/StarshipSvg'
import { StoryEventModal } from './components/StoryEventModal'
import { UpgradeDraftModal } from './components/UpgradeDraftModal'
import {
  FLEET_FORMATIONS,
  FORMATION_SLOTS,
  SUBSYSTEM_META,
} from './data/formations'
import {
  BIOME_LABELS,
  drawUpgradeChoices,
  generateCampaignMap,
  getCampaignOpeningBriefing,
  getStoryEventById,
  loadCareerRecord,
  saveCareerRecord,
  SECTOR_ANOMALIES,
} from './data/roguelite'
import { ALL_OPPONENT_LIST, SHIP_CLASSES } from './data/ships'
import {
  addOrRefreshStatus,
  applyUpgradeToFlagship,
  canUseMove,
  createDeployedCraftState,
  createShipBattleState,
  executeDamageControl,
  fieldRepairFleet,
  fullSubsystems,
  hasStatus,
  processEndOfTurn,
  resolveMoveExecution,
} from './engine/combatEngine'
import { selectEnemyIntentPlan } from './engine/enemyAi'
import type {
  ActiveVfxEvent,
  AttackVfxType,
  BattleLogEntry,
  BattleStats,
  CampaignMap,
  CampaignNode,
  CampaignStoryState,
  CareerRecord,
  CinematicBanner,
  EnemyIntentPlan,
  ExplosionEvent2D,
  FactionId,
  FactionWarpStyle,
  FleetFormationId,
  FloatingTextItem,
  GameMode,
  GameScreen,
  IncomingReinforcement,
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
  TargetSubsystem,
  TurnPhase,
  UpgradeDefinition,
  UpgradeId,
} from './types/game'

type ShipAnimState =
  | 'idle'
  | 'hit'
  | 'lunge'
  | 'evade'
  | 'destroyed'
  | 'warp_in'
  | 'hangar_launch'
  | 'homeworld_warp'
  | 'decloak'
  | 'panic_flee'

function getFactionWarpStyle(faction: FactionId): FactionWarpStyle {
  if (faction === 'cardassian' || faction === 'dominion') return 'homeworld_window'
  if (faction === 'klingon' || faction === 'romulan') return 'decloak_ripple'
  if (faction === 'borg') return 'borg_conduit'
  return 'starfleet_streak'
}

function getFactionArrivalAnim(faction: FactionId): ShipAnimState {
  if (faction === 'cardassian' || faction === 'dominion') return 'homeworld_warp'
  if (faction === 'klingon' || faction === 'romulan') return 'decloak'
  return 'warp_in'
}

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
    case 'bomber_payload':
    case 'gravimetric_torpedo':
      return { impactMs: 560, totalMs: 980 }
    case 'photon_torpedo':
    case 'quantum_torpedo':
    case 'micro_torpedo_swarm':
      return { impactMs: 480, totalMs: 900 }
    case 'multi_vector_assault':
      return { impactMs: 500, totalMs: 920 }
    case 'pulse_phaser':
    case 'disruptor_bolts':
    case 'fighter_strafe':
      return { impactMs: 340, totalMs: 800 }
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
      return { impactMs: 320, totalMs: 820 }
    default:
      return { impactMs: 220, totalMs: 620 }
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

  // Campaign Story, Threat/Morale, Economy & Cinematics
  const [campaignMap, setCampaignMap] = useState<CampaignMap>(() => generateCampaignMap(1))
  const [story, setStory] = useState<CampaignStoryState>({
    threatLevel: 20,
    fleetMorale: 60,
    storyFlags: [],
    completedObjectives: [],
  })
  const [activeNode, setActiveNode] = useState<CampaignNode | null>(null)
  const [activeEvent, setActiveEvent] = useState<StoryEventDefinition | null>(null)
  const [starbaseShop, setStarbaseShop] = useState<UpgradeDefinition[]>([])
  const [dilithium, setDilithium] = useState(150)
  const [lastRewardDilithium, setLastRewardDilithium] = useState(0)
  const [biome, setBiome] = useState<SpaceBiomeId>('frontier')
  const [anomaly, setAnomaly] = useState<SectorAnomaly>(SECTOR_ANOMALIES.clear_space)
  const [upgrades, setUpgrades] = useState<UpgradeId[]>([])
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeDefinition[]>([])
  const [pendingBossAdvance, setPendingBossAdvance] = useState(false)

  // Cinematic & Warp Transition State
  const [warpActive, setWarpActive] = useState(false)
  const [cinematic, setCinematic] = useState<CinematicBanner | null>(null)
  const cinematicDismissRef = useRef<(() => void) | null>(null)
  const cinematicTimerRef = useRef<number | null>(null)

  // Tactical Fleet Formations, Precision Subsystem Targeting & Probabilistic Enemy Reinforcements!
  const [playerFormation, setPlayerFormation] = useState<FleetFormationId>('wedge')
  const [enemyFormation, setEnemyFormation] = useState<FleetFormationId>('echelon')
  const [targetSubsystem, setTargetSubsystem] = useState<TargetSubsystem>('hull')
  const [warpInUsedThisTurn, setWarpInUsedThisTurn] = useState(false)
  const [incomingReinforcement, setIncomingReinforcement] = useState<IncomingReinforcement | null>(null)
  const incomingReinforcementRef = useRef<IncomingReinforcement | null>(null)
  const reinforcementRolledRef = useRef(false)
  const previousNodeIdRef = useRef<string>('c0-r1')

  // Live Fleet Combat State: Active Player Fleet (up to 6 units) + Warp Reserves + Enemy Armada (up to 6!)
  const [playerFleet, setPlayerFleet] = useState<ShipBattleState[]>(() => [
    createShipBattleState('sovereign', 'player', 0),
  ])
  const [playerReserves, setPlayerReserves] = useState<ShipBattleState[]>([])
  const [enemyFleet, setEnemyFleet] = useState<ShipBattleState[]>(() => [
    createShipBattleState('klingon_bop', 'enemy', 0),
  ])
  const [activePlayerUid, setActivePlayerUid] = useState<string>('')
  const [lockedEnemyUid, setLockedEnemyUid] = useState<string | null>(null)
  const [enemyIntents, setEnemyIntents] = useState<Record<string, EnemyIntentPlan | null>>({})

  const [turn, setTurn] = useState(1)
  const [phase, setPhase] = useState<TurnPhase>('player_input')
  const [logs, setLogs] = useState<BattleLogEntry[]>([])
  const [floatingTexts, setFloatingTexts] = useState<FloatingTextItem[]>([])
  const [activeVfx, setActiveVfx] = useState<ActiveVfxEvent | null>(null)
  const [explosions, setExplosions] = useState<ExplosionEvent2D[]>([])
  const [shieldFlashMap, setShieldFlashMap] = useState<Record<string, number>>({})
  const [shipAnimMap, setShipAnimMap] = useState<Record<string, ShipAnimState>>({})
  const [screenShake, setScreenShake] = useState<'none' | 'light' | 'heavy'>('none')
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

  // DOM measurement refs for pixel-exact beam/missile/explosion anchors
  const stageRef = useRef<HTMLDivElement | null>(null)
  const shipDomRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const playerFleetRef = useRef(playerFleet)
  const playerReservesRef = useRef(playerReserves)
  const enemyFleetRef = useRef(enemyFleet)
  const activePlayerUidRef = useRef(activePlayerUid)
  const lockedEnemyRef = useRef(lockedEnemyUid)
  const enemyIntentsRef = useRef(enemyIntents)
  const upgradesRef = useRef(upgrades)
  const anomalyRef = useRef(anomaly)
  const modeRef = useRef(mode)
  const activeNodeRef = useRef(activeNode)
  const campaignMapRef = useRef(campaignMap)
  const storyRef = useRef(story)
  const playerFormationRef = useRef(playerFormation)
  const enemyFormationRef = useRef(enemyFormation)
  const targetSubsystemRef = useRef(targetSubsystem)
  const statsRef = useRef(stats)
  const turnRef = useRef(turn)
  const sessionRef = useRef(0)
  const timersRef = useRef<number[]>([])
  const lowHullAlertedRef = useRef<Set<string>>(new Set())

  useEffect(() => { playerFleetRef.current = playerFleet }, [playerFleet])
  useEffect(() => { playerReservesRef.current = playerReserves }, [playerReserves])
  useEffect(() => { enemyFleetRef.current = enemyFleet }, [enemyFleet])
  useEffect(() => { activePlayerUidRef.current = activePlayerUid }, [activePlayerUid])
  useEffect(() => { lockedEnemyRef.current = lockedEnemyUid }, [lockedEnemyUid])
  useEffect(() => { enemyIntentsRef.current = enemyIntents }, [enemyIntents])
  useEffect(() => { upgradesRef.current = upgrades }, [upgrades])
  useEffect(() => { anomalyRef.current = anomaly }, [anomaly])
  useEffect(() => { modeRef.current = mode }, [mode])
  useEffect(() => { activeNodeRef.current = activeNode }, [activeNode])
  useEffect(() => { campaignMapRef.current = campaignMap }, [campaignMap])
  useEffect(() => { storyRef.current = story }, [story])
  useEffect(() => { playerFormationRef.current = playerFormation }, [playerFormation])
  useEffect(() => { enemyFormationRef.current = enemyFormation }, [enemyFormation])
  useEffect(() => { targetSubsystemRef.current = targetSubsystem }, [targetSubsystem])
  useEffect(() => { statsRef.current = stats }, [stats])
  useEffect(() => { turnRef.current = turn }, [turn])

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

  const getShipCenter = useCallback((uid: string) => {
    const stage = stageRef.current
    const el = shipDomRefs.current.get(uid)
    if (!stage || !el) return null
    const sr = stage.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    return {
      x: r.left - sr.left + r.width * 0.5,
      y: r.top - sr.top + r.height * 0.48,
    }
  }, [])

  const dismissCinematic = useCallback(() => {
    if (cinematicTimerRef.current !== null) {
      window.clearTimeout(cinematicTimerRef.current)
      cinematicTimerRef.current = null
    }
    setCinematic(null)
    setWarpActive(false)
    const cb = cinematicDismissRef.current
    cinematicDismissRef.current = null
    if (cb) cb()
  }, [])

  const showCinematic = useCallback(
    (
      banner: Omit<CinematicBanner, 'id'>,
      durationMs = 1350,
      withWarpStreaks = false,
      onComplete?: () => void
    ) => {
      if (cinematicTimerRef.current !== null) {
        window.clearTimeout(cinematicTimerRef.current)
        cinematicTimerRef.current = null
      }
      const full: CinematicBanner = { ...banner, id: `${Date.now()}-${Math.random()}` }
      cinematicDismissRef.current = onComplete ?? null
      setCinematic(full)
      setWarpActive(withWarpStreaks)

      // Interactive viewscreen bridge comms / boss intros wait for player click or Space!
      if (!banner.interactive) {
        cinematicTimerRef.current = window.setTimeout(() => {
          cinematicTimerRef.current = null
          setCinematic((cur) => (cur?.id === full.id ? null : cur))
          if (withWarpStreaks) setWarpActive(false)
          const cb = cinematicDismissRef.current
          cinematicDismissRef.current = null
          if (cb) cb()
        }, durationMs)
      }
    },
    []
  )

  const pushLog = useCallback((text: string, tone: BattleLogEntry['tone'], turnNum?: number) => {
    const entry: BattleLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      turn: turnNum ?? turnRef.current,
      text,
      tone,
    }
    setLogs((prev) => [...prev.slice(-26), entry])
  }, [])

  const spawnFloating = useCallback(
    (shipUid: string, text: string, tone: FloatingTextItem['tone'], subtext?: string, offsetY = 0) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const offsetX = Math.round((Math.random() - 0.5) * 34)
      setFloatingTexts((prev) => [...prev, { id, shipUid, text, subtext, tone, offsetX, offsetY }])
      schedule(() => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id))
      }, 1450)
    },
    [schedule]
  )

  const triggerShake = useCallback(
    (intensity: 'light' | 'heavy') => {
      setScreenShake('none')
      requestAnimationFrame(() => setScreenShake(intensity))
      schedule(() => setScreenShake('none'), intensity === 'heavy' ? 560 : 340)
    },
    [schedule]
  )

  const triggerExplosion = useCallback(
    (
      shipUid: string,
      intensity: ExplosionEvent2D['intensity'],
      color = '#f97316',
      cachedX?: number,
      cachedY?: number,
      warpStyle?: FactionWarpStyle
    ) => {
      const live = getShipCenter(shipUid)
      const ex: ExplosionEvent2D = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        shipUid,
        x: cachedX ?? live?.x,
        y: cachedY ?? live?.y,
        intensity,
        warpStyle,
        color,
        startedAt: performance.now(),
      }
      setExplosions((prev) => [...prev.slice(-24), ex])
    },
    [getShipCenter]
  )

  const triggerShipAnim = useCallback(
    (shipUid: string, anim: ShipAnimState, durationMs = 520) => {
      const syncAnims: ShipAnimState[] = [
        'destroyed',
        'warp_in',
        'hangar_launch',
        'homeworld_warp',
        'decloak',
        'panic_flee',
      ]
      if (syncAnims.includes(anim)) {
        setShipAnimMap((prev) => ({ ...prev, [shipUid]: anim }))
        if (anim !== 'destroyed' && anim !== 'panic_flee') {
          schedule(() => {
            setShipAnimMap((prev) => (prev[shipUid] === anim ? { ...prev, [shipUid]: 'idle' } : prev))
          }, durationMs)
        }
        return
      }
      setShipAnimMap((prev) => ({ ...prev, [shipUid]: 'idle' }))
      requestAnimationFrame(() => setShipAnimMap((prev) => ({ ...prev, [shipUid]: anim })))
      schedule(() => {
        setShipAnimMap((prev) => (prev[shipUid] === anim ? { ...prev, [shipUid]: 'idle' } : prev))
      }, durationMs)
    },
    [schedule]
  )

  const flashShield = useCallback((shipUid: string) => {
    setShieldFlashMap((prev) => ({ ...prev, [shipUid]: (prev[shipUid] ?? 0) + 1 }))
  }, [])

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute()
    setMuted(nextMuted)
    if (!nextMuted) soundEngine.playUiClick(920)
  }, [])

  const handleSelectActivePlayerShip = useCallback((uid: string) => {
    const found = playerFleetRef.current.find((s) => s.uid === uid && s.hull > 0)
    if (!found) return
    soundEngine.playUiClick(880)
    activePlayerUidRef.current = uid
    setActivePlayerUid(uid)
  }, [])

  const handleSelectEnemy = useCallback((uid: string) => {
    const found = enemyFleetRef.current.find((e) => e.uid === uid && e.hull > 0)
    if (!found) return
    soundEngine.playUiClick(980)
    lockedEnemyRef.current = uid
    setLockedEnemyUid(uid)
  }, [])

  const handleChangeStance = useCallback(
    (stance: PowerStance) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      const curUid = activePlayerUidRef.current
      soundEngine.playPowerShift(stance)
      const updated = playerFleetRef.current.map((s) => (s.uid === curUid ? { ...s, stance } : s))
      playerFleetRef.current = updated
      setPlayerFleet(updated)
    },
    [phase, screen]
  )

  const handleChangeFormation = useCallback(
    (formation: FleetFormationId) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      soundEngine.playUiClick(760)
      playerFormationRef.current = formation
      setPlayerFormation(formation)
      const def = FLEET_FORMATIONS[formation]
      pushLog(`FLEET FORMATION → ${def.name.toUpperCase()} (${def.bonuses} | ${def.tradeoff})`, 'system')
    },
    [phase, pushLog, screen]
  )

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
      const intents: Record<string, EnemyIntentPlan | null> = {}
      for (const e of enemies) {
        intents[e.uid] = e.hull > 0 ? selectEnemyIntentPlan(e, pFleet, enemies) : null
      }
      enemyIntentsRef.current = intents
      setEnemyIntents(intents)
    },
    []
  )

  // ================= LAUNCH BATTLE WITH REAL SHIP WARP-IN & VIEWSCREEN HAIL =================
  const launchCombatEncounter = useCallback(
    (params: {
      allOwnedShips: ShipBattleState[]
      enemyClasses: ShipClassId[]
      enemyScale: number
      combatBiome: SpaceBiomeId
      combatAnomaly: SectorAnomaly
      title: string
      rewardDilithium: number
      introHail?: CampaignNode['introHail']
    }) => {
      sessionRef.current += 1
      clearScheduledTimers()

      const prepared = params.allOwnedShips
        .filter((s) => !s.parentUid && (s.isFlagship || s.hull > 0))
        .map((s, idx) => ({
          ...s,
          slotIndex: idx,
          shields: s.maxShields,
          reactor: s.maxReactor,
          statuses: [],
          usedOneTimeMoves: [],
          craftCooldowns: {},
          corvetteDetached: false,
          hasActed: false,
          firstAttackDone: false,
        }))

      const activeStart = prepared.slice(0, 3)
      const reserveStart = prepared.slice(3)

      const usedEnemyNames: string[] = []
      const multiAdjust =
        params.enemyClasses.length >= 5
          ? 0.84
          : params.enemyClasses.length >= 3
            ? 0.9
            : params.enemyClasses.length === 2
              ? 0.95
              : 1.0

      // Sector Threat Level increases enemy readiness & hull scaling!
      const threatScale =
        modeRef.current === 'campaign'
          ? 1 + Math.max(0, (storyRef.current.threatLevel - 20) * 0.004)
          : 1.0

      const freshEnemyFleet = params.enemyClasses.map((cls, idx) => {
        const ship = createShipBattleState(
          cls,
          'enemy',
          idx,
          params.enemyScale * multiAdjust * threatScale,
          [],
          usedEnemyNames,
          idx === 0
        )
        usedEnemyNames.push(ship.name)
        return ship
      })

      // Assign an enemy tactical formation based on fleet composition
      const enForm: FleetFormationId =
        freshEnemyFleet.some((e) => e.isBoss)
          ? 'phalanx'
          : freshEnemyFleet.length >= 4
            ? 'pincer'
            : 'wedge'
      enemyFormationRef.current = enForm
      setEnemyFormation(enForm)
      targetSubsystemRef.current = 'hull'
      setTargetSubsystem('hull')
      setWarpInUsedThisTurn(false)
      incomingReinforcementRef.current = null
      setIncomingReinforcement(null)
      reinforcementRolledRef.current = false

      playerFleetRef.current = activeStart
      playerReservesRef.current = reserveStart
      enemyFleetRef.current = freshEnemyFleet
      const firstPlayerUid = activeStart[0]?.uid ?? ''
      const firstEnemyUid = freshEnemyFleet[0]?.uid ?? null
      activePlayerUidRef.current = firstPlayerUid
      lockedEnemyRef.current = firstEnemyUid
      anomalyRef.current = params.combatAnomaly
      turnRef.current = 1
      lowHullAlertedRef.current.clear()

      setPlayerFleet(activeStart)
      setPlayerReserves(reserveStart)
      setEnemyFleet(freshEnemyFleet)
      setActivePlayerUid(firstPlayerUid)
      setLockedEnemyUid(firstEnemyUid)
      setBiome(params.combatBiome)
      setAnomaly(params.combatAnomaly)
      setLastRewardDilithium(params.rewardDilithium)
      setTurn(1)
      setPhase('player_input')
      setActiveVfx(null)
      setExplosions([])
      setFloatingTexts([])
      setShieldFlashMap({})
      computeEnemyIntents(freshEnemyFleet, activeStart)

      // Trigger Faction-Specific Warp Arrival Animations (Starfleet Streak, Homeworld Hyperspace Window, Decloak, Borg Conduit)!
      const warpAnimInit: Record<string, ShipAnimState> = {}
      for (const s of activeStart) warpAnimInit[s.uid] = 'warp_in'
      for (const e of freshEnemyFleet) warpAnimInit[e.uid] = getFactionArrivalAnim(e.faction)
      setShipAnimMap(warpAnimInit)

      const leadEnemyStyle = freshEnemyFleet[0] ? getFactionWarpStyle(freshEnemyFleet[0].faction) : 'starfleet_streak'
      schedule(() => {
        for (const s of activeStart) {
          triggerExplosion(s.uid, 'warp_in', '#38bdf8', undefined, undefined, 'starfleet_streak')
        }
        for (const e of freshEnemyFleet) {
          const style = getFactionWarpStyle(e.faction)
          const portalColor =
            e.faction === 'borg'
              ? '#4ade80'
              : e.faction === 'dominion'
                ? '#a855f7'
                : e.faction === 'cardassian'
                  ? '#fbbf24'
                  : '#34d399'
          triggerExplosion(e.uid, 'warp_in', portalColor, undefined, undefined, style)
        }
      }, 90)
      schedule(() => {
        setShipAnimMap((prev) => {
          const next = { ...prev }
          for (const k of Object.keys(next)) {
            if (next[k] === 'warp_in' || next[k] === 'homeworld_warp' || next[k] === 'decloak') {
              next[k] = 'idle'
            }
          }
          return next
        })
      }, 940)

      const isBoss = freshEnemyFleet.some((e) => e.isBoss)
      soundEngine.playFactionWarp(leadEnemyStyle, true)

      const hasBorgCodes = storyRef.current.storyFlags.includes('stole_borg_codes')
      if (params.introHail) {
        showCinematic(
          {
            kind: isBoss ? 'boss_intro' : 'bridge_comms',
            eyebrow: isBoss ? 'RED ALERT — BORG TRANSWARP CONDUIT' : `${BIOME_LABELS[params.combatBiome].name}`,
            title: params.title,
            speakerName: params.introHail.speakerName,
            speakerTitle: params.introHail.speakerTitle,
            portrait: params.introHail.portrait,
            dialogue: params.introHail.dialogue,
            consequenceHint:
              isBoss && hasBorgCodes
                ? 'STORY PAYOFF ACTIVE: Stolen Borg Modulation Codes DISABLE Borg Adaptation!'
                : params.introHail.consequenceHint,
            interactive: true,
            accent: params.introHail.accent,
          },
          0,
          false
        )
      } else {
        showCinematic(
          {
            kind: isBoss ? 'boss_intro' : 'warp_in',
            eyebrow: isBoss ? 'RED ALERT — SECTOR CLIMAX' : `${BIOME_LABELS[params.combatBiome].name}`,
            title: isBoss ? 'BORG ARMADA DETECTED' : params.title,
            subtitle: `${activeStart.length} Active Ships${reserveStart.length > 0 ? ` (+${reserveStart.length} Warp Reserves)` : ''} vs ${freshEnemyFleet.length} Hostiles (${FLEET_FORMATIONS[enForm].name})`,
            interactive: isBoss,
            portrait: isBoss ? 'borg' : undefined,
            dialogue: isBoss
              ? '"WE ARE THE BORG. RESISTANCE IS FUTILE."'
              : undefined,
            accent: isBoss ? 'emerald' : 'cyan',
          },
          1200,
          false
        )
      }

      setLogs([
        {
          id: `init-${Date.now()}`,
          turn: 1,
          text: `${params.title}: Hostile armada deployed in ${FLEET_FORMATIONS[enForm].name}. Pick your Formation, aim for enemy Subsystems, and watch Damage Control!`,
          tone: isBoss ? 'alert' : 'system',
        },
      ])
      setScreen('combat')
    },
    [clearScheduledTimers, computeEnemyIntents, schedule, showCinematic, triggerExplosion]
  )

  // ================= START NEW CAMPAIGN OR ARMADA SKIRMISH =================
  const startNewRun = useCallback(() => {
    soundEngine.playWarpJump(false)
    modeRef.current = mode

    const flagship = createShipBattleState(selectedShipId, 'player', 0, 1, [], [], true)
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
    const initStory: CampaignStoryState = {
      threatLevel: 20,
      fleetMorale: 60,
      storyFlags: [],
      completedObjectives: [],
    }
    storyRef.current = initStory
    setStory(initStory)

    if (mode === 'campaign') {
      const secondClass: PlayerShipClassId = selectedShipId === 'defiant' ? 'intrepid' : 'defiant'
      const reserveClass: PlayerShipClassId = selectedShipId === 'akira' ? 'sovereign' : 'akira'
      const names = [flagship.name]
      const escort = createShipBattleState(secondClass, 'player', 1, 1, [], names, false)
      names.push(escort.name)
      const reserve = createShipBattleState(reserveClass, 'player', 2, 1, [], names, false)

      const startActive = [flagship, escort]
      const startReserves = [reserve]
      playerFleetRef.current = startActive
      playerReservesRef.current = startReserves
      setPlayerFleet(startActive)
      setPlayerReserves(startReserves)
      setDilithium(150)

      const map1 = generateCampaignMap(1)
      campaignMapRef.current = map1
      setCampaignMap(map1)
      setActiveNode(null)
      setBiome('frontier')
      setScreen('map')

      // Opening Story Briefing Cutscene with Admiral Vance!
      const brief = getCampaignOpeningBriefing(1, flagship.name)
      showCinematic(
        {
          kind: 'bridge_comms',
          eyebrow: brief.eyebrow,
          title: brief.title,
          speakerName: brief.speakerName,
          speakerTitle: brief.speakerTitle,
          portrait: brief.portrait,
          dialogue: brief.dialogue,
          consequenceHint: brief.consequenceHint,
          interactive: true,
          accent: brief.accent,
        },
        0,
        false
      )
    } else {
      const owned: ShipBattleState[] = [flagship]
      const names = [flagship.name]
      const extraClasses: PlayerShipClassId[] = ['defiant', 'akira', 'intrepid', 'prometheus']
      for (let i = 1; i < skirmishSize; i++) {
        const cls = extraClasses[(i - 1) % extraClasses.length]
        const s = createShipBattleState(cls, 'player', i, 1, [], names, false)
        names.push(s.name)
        owned.push(s)
      }

      const mainOpp = opponentChoice === 'random' ? pickRandomOpponent(selectedShipId) : opponentChoice
      const enemyClasses: ShipClassId[] = [mainOpp]
      if (skirmishSize >= 3) {
        enemyClasses.push(
          mainOpp === 'borg_cube' ? 'borg_sphere' : 'klingon_bop',
          mainOpp === 'borg_cube' ? 'borg_drones' : 'klingon_fighters'
        )
      }
      if (skirmishSize >= 5) {
        enemyClasses.push(
          mainOpp === 'borg_cube' ? 'borg_sphere' : 'cardassian_galor',
          mainOpp === 'borg_cube' ? 'borg_drones' : 'klingon_fighters'
        )
      }

      // Play a punchy Warp 9 Fleet Flyby Cutscene into the Skirmish Arena!
      showCinematic(
        {
          kind: 'warp_transit',
          eyebrow: 'ENGAGING WARP 9.6',
          title: `${skirmishSize}v${skirmishSize} ARMADA SKIRMISH`,
          subtitle: `Dropping out of warp into ${BIOME_LABELS[skirmishBiome].name}...`,
          stardate: 'STARDATE 58415.9',
          fleetPreviewClasses: owned.slice(0, 3).map((s) => s.classId),
          accent: 'cyan',
        },
        1450,
        true,
        () => {
          launchCombatEncounter({
            allOwnedShips: owned,
            enemyClasses,
            enemyScale: 1.04,
            combatBiome: skirmishBiome,
            combatAnomaly: SECTOR_ANOMALIES.clear_space,
            title: `${skirmishSize}v${skirmishSize} Armada Skirmish`,
            rewardDilithium: 0,
          })
        }
      )
    }
  }, [launchCombatEncounter, mode, opponentChoice, selectedShipId, showCinematic, skirmishBiome, skirmishSize])

  // ================= WARP-IN RESERVE SHIP MID-BATTLE! =================
  const handleWarpInReserve = useCallback(
    (reserveUid: string) => {
      if (phase !== 'player_input' || screen !== 'combat' || warpInUsedThisTurn) return
      const resShip = playerReservesRef.current.find((r) => r.uid === reserveUid)
      if (!resShip) return

      const liveCapital = playerFleetRef.current.filter((s) => s.hull > 0 && !s.parentUid)
      if (liveCapital.length >= 4) return

      const usedSlots = new Set(playerFleetRef.current.filter((s) => s.hull > 0).map((s) => s.slotIndex))
      let openSlot = 3
      for (let s = 0; s < 4; s++) {
        if (!usedSlots.has(s)) {
          openSlot = s
          break
        }
      }

      const arriving: ShipBattleState = {
        ...resShip,
        slotIndex: openSlot,
        hasActed: false,
        shields: resShip.maxShields,
        reactor: resShip.maxReactor,
        warpedInAt: performance.now(),
      }

      const nextActive = [...playerFleetRef.current, arriving]
      const nextReserves = playerReservesRef.current.filter((r) => r.uid !== reserveUid)

      playerFleetRef.current = nextActive
      playerReservesRef.current = nextReserves
      setPlayerFleet(nextActive)
      setPlayerReserves(nextReserves)
      setWarpInUsedThisTurn(true)
      activePlayerUidRef.current = arriving.uid
      setActivePlayerUid(arriving.uid)

      soundEngine.playWarpJump(true)
      triggerShipAnim(arriving.uid, 'warp_in', 760)
      showCinematic(
        {
          kind: 'reinforcement',
          eyebrow: 'WARP RESERVES ARRIVING',
          title: `${arriving.name} DROPPED OUT OF WARP!`,
          subtitle: `${arriving.className} locked into ${FLEET_FORMATIONS[playerFormationRef.current].name} — weapons hot!`,
          accent: 'cyan',
        },
        1000,
        false
      )
      schedule(() => triggerExplosion(arriving.uid, 'warp_in', '#38bdf8'), 75)
      pushLog(`REINFORCEMENTS: ${arriving.name} (${arriving.className}) dropped out of warp!`, 'crit')
    },
    [phase, pushLog, schedule, screen, showCinematic, triggerExplosion, triggerShipAnim, warpInUsedThisTurn]
  )

  // ================= STAR-CHART NAVIGATION (OPEN-SECTOR BACKTRACKING + WARP 9 FLYBY) =================
  const handleSelectMapNode = useCallback(
    (node: CampaignNode) => {
      const alreadyVisited = node.visited
      previousNodeIdRef.current = campaignMapRef.current.currentNodeId
      soundEngine.playWarpJump(false)
      const updatedMap: CampaignMap = {
        ...campaignMapRef.current,
        currentNodeId: node.id,
        nodes: campaignMapRef.current.nodes.map((n) => (n.id === node.id ? { ...n, visited: true } : n)),
      }
      campaignMapRef.current = updatedMap
      setCampaignMap(updatedMap)
      setActiveNode(node)
      activeNodeRef.current = node
      setBiome(node.biome)

      // Backtracking across an already-cleared node: Starbases re-open freely; cleared lanes move position (+5 Threat)
      if (alreadyVisited) {
        if (node.type === 'starbase') {
          setStarbaseShop((prev) => (prev.length > 0 ? prev : drawUpgradeChoices(upgradesRef.current, 3)))
          setScreen('starbase')
          return
        }
        setStory((prev) => {
          const next: CampaignStoryState = {
            ...prev,
            threatLevel: Math.min(100, prev.threatLevel + 5),
          }
          storyRef.current = next
          return next
        })
        return
      }

      // Apply route threat/morale/flag shifts immediately when committing to a new lane
      if (node.threatDelta || node.moraleDelta || node.storyFlag) {
        setStory((prev) => {
          const next: CampaignStoryState = {
            threatLevel: Math.max(0, Math.min(100, prev.threatLevel + (node.threatDelta ?? 0))),
            fleetMorale: Math.max(0, Math.min(100, prev.fleetMorale + (node.moraleDelta ?? 0))),
            storyFlags:
              node.storyFlag && !prev.storyFlags.includes(node.storyFlag)
                ? [...prev.storyFlags, node.storyFlag]
                : prev.storyFlags,
            completedObjectives: prev.completedObjectives,
          }
          storyRef.current = next
          return next
        })
      }

      setStats((prev) => {
        const next = { ...prev, nodesCleared: prev.nodesCleared + 1 }
        statsRef.current = next
        return next
      })

      const fullTaskForce = [...playerFleetRef.current.filter((s) => !s.parentUid), ...playerReservesRef.current]
      const arriveAtDestination = () => {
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
        launchCombatEncounter({
          allOwnedShips: fullTaskForce,
          enemyClasses: node.enemyRoster ?? ['klingon_bop'],
          enemyScale: node.enemyScale ?? 1.0,
          combatBiome: node.biome,
          combatAnomaly: SECTOR_ANOMALIES[node.anomaly],
          title: node.name,
          rewardDilithium: node.rewardDilithium ?? 120,
          introHail: node.introHail,
        })
      }

      // Play a genuine Star Trek Warp 9 Fleet Flyby Cutscene (skippable by clicking!)
      showCinematic(
        {
          kind: 'warp_transit',
          eyebrow: node.routeTag ?? 'WARP TRANSIT',
          title: node.name,
          subtitle: `${BIOME_LABELS[node.biome].name} • Warp 9.4 Course Locked`,
          stardate: `STARDATE ${58414 + statsRef.current.nodesCleared * 2}.${(statsRef.current.nodesCleared * 3) % 9}`,
          fleetPreviewClasses: fullTaskForce.slice(0, 3).map((s) => s.classId),
          accent: node.type === 'boss' ? 'emerald' : node.type === 'starbase' ? 'emerald' : 'cyan',
        },
        1450,
        true,
        arriveAtDestination
      )
    },
    [launchCombatEncounter, showCinematic]
  )

  // ================= TACTICAL RETREAT FROM CAMPAIGN COMBAT =================
  const handleRetreat = useCallback(() => {
    if (phase !== 'player_input' || screen !== 'combat' || modeRef.current !== 'campaign') return
    sessionRef.current += 1
    clearScheduledTimers()
    soundEngine.playWarpJump(false)

    // Keep surviving capital ships (and reserves) intact while returning to open sector chart
    const survivingActive = playerFleetRef.current.filter((s) => !s.parentUid && s.hull > 0)
    const combined = [...survivingActive, ...playerReservesRef.current]
    const nextActive = combined.slice(0, 3)
    const nextReserves = combined.slice(3)
    playerFleetRef.current = nextActive
    playerReservesRef.current = nextReserves
    setPlayerFleet(nextActive)
    setPlayerReserves(nextReserves)

    // Pull task force back to previous node and unmark combat node so player can pivot or rearm
    const curNodeId = activeNodeRef.current?.id
    const fallbackNodeId = previousNodeIdRef.current || 'c0-r1'
    if (curNodeId) {
      const updatedMap: CampaignMap = {
        ...campaignMapRef.current,
        currentNodeId: fallbackNodeId,
        nodes: campaignMapRef.current.nodes.map((n) =>
          n.id === curNodeId ? { ...n, visited: false } : n
        ),
      }
      campaignMapRef.current = updatedMap
      setCampaignMap(updatedMap)
    }

    setStory((prev) => {
      const next: CampaignStoryState = {
        ...prev,
        threatLevel: Math.min(100, prev.threatLevel + 10),
        fleetMorale: Math.max(0, prev.fleetMorale - 8),
      }
      storyRef.current = next
      return next
    })

    incomingReinforcementRef.current = null
    setIncomingReinforcement(null)

    showCinematic(
      {
        kind: 'retreat',
        eyebrow: 'EMERGENCY EVASION — WARP 9',
        title: 'TACTICAL RETREAT ENGAGED',
        subtitle: 'Task force breaking contact (+10 Threat, -8 Morale) • Charting alternate Starbase route',
        accent: 'amber',
      },
      1150,
      true,
      () => {
        setScreen('map')
      }
    )
  }, [clearScheduledTimers, phase, screen, showCinematic])

  // ================= STORY EVENT RESOLUTION =================
  const handleResolveStoryChoice = useCallback(
    (choice: StoryChoice) => {
      soundEngine.playUpgradeInstall()
      let nextDilithium = dilithium + (choice.dilithiumDelta ?? 0)
      let combined = [...playerFleetRef.current.filter((s) => !s.parentUid), ...playerReservesRef.current]

      if (choice.threatDelta || choice.moraleDelta || choice.storyFlag) {
        setStory((prev) => {
          const nextFlags =
            choice.storyFlag && !prev.storyFlags.includes(choice.storyFlag)
              ? [...prev.storyFlags, choice.storyFlag]
              : prev.storyFlags
          const nextObjs =
            choice.storyFlag && !prev.completedObjectives.includes(choice.storyFlag)
              ? [...prev.completedObjectives, choice.storyFlag]
              : prev.completedObjectives
          const next: CampaignStoryState = {
            threatLevel: Math.max(0, Math.min(100, prev.threatLevel + (choice.threatDelta ?? 0))),
            fleetMorale: Math.max(0, Math.min(100, prev.fleetMorale + (choice.moraleDelta ?? 0))),
            storyFlags: nextFlags,
            completedObjectives: nextObjs,
          }
          storyRef.current = next
          return next
        })
      }

      if (choice.hullDeltaPct) {
        combined = combined.map((s) => ({
          ...s,
          hull: Math.max(
            Math.round(s.maxHull * 0.15),
            Math.min(s.maxHull, Math.round(s.hull + s.maxHull * choice.hullDeltaPct!))
          ),
          subsystems: choice.hullDeltaPct! > 0 ? fullSubsystems() : s.subsystems,
        }))
      }

      if (choice.recruitShipClass) {
        if (combined.length < 6) {
          const newShip = createShipBattleState(
            choice.recruitShipClass,
            'player',
            combined.length,
            1,
            [],
            combined.map((s) => s.name),
            false
          )
          combined.push(newShip)
        } else {
          nextDilithium += 120
        }
      }

      const nextActive = combined.slice(0, 3)
      const nextReserves = combined.slice(3)
      setDilithium(Math.max(0, nextDilithium))
      playerFleetRef.current = nextActive
      playerReservesRef.current = nextReserves
      setPlayerFleet(nextActive)
      setPlayerReserves(nextReserves)
      setActiveEvent(null)

      if (choice.triggerCombat) {
        launchCombatEncounter({
          allOwnedShips: combined,
          enemyClasses: choice.triggerCombat.enemies,
          enemyScale: 0.98 + (campaignMapRef.current.sector - 1) * 0.18,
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

  // ================= STARBASE SHOP (REPAIRS 100% HULL + 100% SUBSYSTEMS!) =================
  const handleRepairAtStarbase = useCallback(
    (cost: number) => {
      if (dilithium < cost) return
      soundEngine.playUpgradeInstall()
      setDilithium((d) => d - cost)
      const heal = (arr: ShipBattleState[]) =>
        arr.map((s) => ({
          ...s,
          shields: s.maxShields,
          armor: s.maxArmor,
          hull: s.maxHull,
          subsystems: fullSubsystems(),
        }))
      const p1 = heal(playerFleetRef.current)
      const p2 = heal(playerReservesRef.current)
      playerFleetRef.current = p1
      playerReservesRef.current = p2
      setPlayerFleet(p1)
      setPlayerReserves(p2)
    },
    [dilithium]
  )

  const handleRecruitAtStarbase = useCallback(
    (classId: PlayerShipClassId, cost: number) => {
      const combined = [...playerFleetRef.current.filter((s) => !s.parentUid), ...playerReservesRef.current]
      if (dilithium < cost || combined.length >= 6) return
      soundEngine.playUpgradeInstall()
      setDilithium((d) => d - cost)
      const commissioned = createShipBattleState(
        classId,
        'player',
        combined.length,
        1,
        [],
        combined.map((s) => s.name),
        false
      )
      combined.push(commissioned)
      const nextA = combined.slice(0, 3)
      const nextR = combined.slice(3)
      playerFleetRef.current = nextA
      playerReservesRef.current = nextR
      setPlayerFleet(nextA)
      setPlayerReserves(nextR)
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
      const updated = playerFleetRef.current.map((s, idx) =>
        idx === 0 ? applyUpgradeToFlagship(s, upgradeId, nextUpg) : s
      )
      playerFleetRef.current = updated
      setPlayerFleet(updated)
    },
    [dilithium]
  )

  // ================= POST-COMBAT UPGRADE =================
  const handlePickPostCombatUpgrade = useCallback(
    (upgradeId: UpgradeId) => {
      soundEngine.playUpgradeInstall()
      const nextUpg = [...upgradesRef.current, upgradeId]
      upgradesRef.current = nextUpg
      setUpgrades(nextUpg)

      const repairedActive = fieldRepairFleet(
        playerFleetRef.current.map((s, idx) => (idx === 0 ? applyUpgradeToFlagship(s, upgradeId, nextUpg) : s)),
        0.18,
        45
      )
      const repairedReserves = fieldRepairFleet(playerReservesRef.current, 0.25, 65)
      const combined = [...repairedActive, ...repairedReserves]

      playerFleetRef.current = combined.slice(0, 3)
      playerReservesRef.current = combined.slice(3)
      setPlayerFleet(combined.slice(0, 3))
      setPlayerReserves(combined.slice(3))
      setUpgradeChoices([])

      if (pendingBossAdvance) {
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
        soundEngine.playWarpJump(false)
        const flagshipName = combined[0]?.name ?? 'Flagship'
        const brief = getCampaignOpeningBriefing(nextSec, flagshipName)
        setScreen('map')
        showCinematic(
          {
            kind: 'bridge_comms',
            eyebrow: brief.eyebrow,
            title: brief.title,
            speakerName: brief.speakerName,
            speakerTitle: brief.speakerTitle,
            portrait: brief.portrait,
            dialogue: brief.dialogue,
            consequenceHint: brief.consequenceHint,
            interactive: true,
            accent: brief.accent,
          },
          0,
          false
        )
        return
      }
      setScreen('map')
    },
    [pendingBossAdvance, showCinematic]
  )

  // ================= COMBAT END WITH VICTORY CINEMATIC =================
  const finishCombat = useCallback(
    (winner: 'player' | 'enemy') => {
      setPhase('game_over')
      const wasBoss = enemyFleetRef.current.some((e) => e.isBoss)
      const curSector = campaignMapRef.current.sector
      const isCampaign = modeRef.current === 'campaign'
      const bounty = winner === 'player' ? lastRewardDilithium : 0

      const bonusScore =
        winner === 'player'
          ? (wasBoss ? 1500 : 480) + curSector * 220 + statsRef.current.shieldBreaks * 65
          : 0

      const updatedStats: BattleStats = {
        ...statsRef.current,
        dilithiumEarned: statsRef.current.dilithiumEarned + bounty,
        score: statsRef.current.score + bonusScore + Math.round(statsRef.current.playerDamageDealt * 0.15),
        winner,
      }
      statsRef.current = updatedStats
      setStats(updatedStats)

      if (winner === 'player' && bounty > 0) setDilithium((d) => d + bounty)

      recordCareer(
        winner === 'player',
        winner === 'player' && wasBoss,
        updatedStats.score,
        curSector,
        winner === 'enemy' || !isCampaign
      )

      if (winner === 'player') {
        soundEngine.playVictory()
        showCinematic(
          {
            kind: 'victory',
            eyebrow: wasBoss ? 'SECTOR BOSS ANNIHILATED' : 'ENGAGEMENT COMPLETE',
            title: 'FLEET VICTORY',
            subtitle: bounty > 0 ? `+${bounty} Dilithium Salvaged • Preparing Warp Jump` : 'All Hostile Vessels Neutralized',
            accent: 'cyan',
          },
          1550,
          true
        )
      } else {
        soundEngine.playDefeat()
        showCinematic(
          {
            kind: 'ship_breach',
            eyebrow: 'TASK FORCE LOST',
            title: 'ALL HANDS ABANDON SHIP',
            subtitle: 'Your armada was overwhelmed in combat.',
            accent: 'rose',
          },
          1550,
          false
        )
      }

      schedule(() => {
        if (winner === 'player') {
          if (isCampaign) {
            setPendingBossAdvance(wasBoss || activeNodeRef.current?.type === 'boss')
            setUpgradeChoices(drawUpgradeChoices(upgradesRef.current, 3))
            setScreen('upgrade')
          } else {
            setScreen('summary')
          }
        } else {
          setScreen('summary')
        }
      }, 1550)
    },
    [lastRewardDilithium, recordCareer, schedule, showCinematic]
  )

  // ================= EXECUTE ONE SHIP'S ACTION =================
  const executeSingleShipAction = useCallback(
    (
      attackerUid: string,
      primaryTargetUid: string,
      move: MoveDefinition,
      aimSubsystem: TargetSubsystem,
      onDone: () => void
    ) => {
      const isPlayerAttacker = playerFleetRef.current.some((s) => s.uid === attackerUid)
      const attackerFleet = isPlayerAttacker ? playerFleetRef.current : enemyFleetRef.current
      const defenderFleet = isPlayerAttacker ? enemyFleetRef.current : playerFleetRef.current

      const attackerShip = attackerFleet.find((s) => s.uid === attackerUid && s.hull > 0)
      const primaryDefender =
        defenderFleet.find((s) => s.uid === primaryTargetUid && s.hull > 0) ??
        defenderFleet.find((s) => s.hull > 0)

      if (!attackerShip || !primaryDefender) {
        onDone()
        return
      }

      // Captain Ultimate Cut-In Cinematic!
      if (move.isUltimate) {
        showCinematic(
          {
            kind: 'ultimate',
            eyebrow: `${attackerShip.name} OVERDRIVE 100%`,
            title: move.name,
            accent: 'amber',
          },
          820,
          false
        )
      }

      // Dedicated Corvette Undocking & Release Cinematic Event!
      if (move.deployCraft?.isCorvetteSplit) {
        soundEngine.playCorvetteUndock()
        showCinematic(
          {
            kind: 'corvette_undock',
            eyebrow: 'DOCKING CLAMPS RELEASED',
            title: `${SHIP_CLASSES[move.deployCraft.craftId].name} UNDOCKED!`,
            subtitle: `${attackerShip.name} released tactical escort — now under your direct helm!`,
            motherClassId: attackerShip.classId,
            corvetteClassId: move.deployCraft.craftId,
            accent: 'amber',
          },
          1300,
          false
        )
      }

      const splashTargets =
        move.aoeSplashRatio && move.baseDamage > 0
          ? defenderFleet.filter((s) => s.hull > 0 && s.uid !== primaryDefender.uid)
          : []
      const allTargetUids = [primaryDefender.uid, ...splashTargets.map((s) => s.uid)]

      const atkFormation = isPlayerAttacker ? playerFormationRef.current : enemyFormationRef.current
      const defFormation = isPlayerAttacker ? enemyFormationRef.current : playerFormationRef.current

      const primaryOutcome = resolveMoveExecution(attackerShip, primaryDefender, move, {
        playerUpgrades: upgradesRef.current,
        anomaly: anomalyRef.current.id,
        targetSubsystem: aimSubsystem,
        attackerFormation: atkFormation,
        defenderFormation: defFormation,
        storyFlags: storyRef.current.storyFlags,
        fleetMorale: storyRef.current.fleetMorale,
      })

      let runningAttacker: ShipBattleState = { ...primaryOutcome.attacker, hasActed: true }
      const defenderUpdates = new Map<string, { ship: ShipBattleState; res: typeof primaryOutcome.resolution }>()
      defenderUpdates.set(primaryDefender.uid, { ship: primaryOutcome.defender, res: primaryOutcome.resolution })

      for (const sp of splashTargets) {
        const spOut = resolveMoveExecution(runningAttacker, sp, move, {
          playerUpgrades: upgradesRef.current,
          anomaly: anomalyRef.current.id,
          damageScale: move.aoeSplashRatio,
          skipResourceSpend: true,
          targetSubsystem: 'hull',
          attackerFormation: atkFormation,
          defenderFormation: defFormation,
          storyFlags: storyRef.current.storyFlags,
          fleetMorale: storyRef.current.fleetMorale,
          isSplash: true,
        })
        runningAttacker = { ...spOut.attacker, hasActed: true }
        defenderUpdates.set(sp.uid, { ship: spOut.defender, res: spOut.resolution })
      }

      const timing = getVfxTiming(move.vfx)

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

      if (move.vfx === 'cloak_roll') triggerShipAnim(attackerUid, 'evade', 540)
      else if (move.baseDamage > 0) triggerShipAnim(attackerUid, 'lunge', 420)

      if (move.isUltimate) {
        soundEngine.playUltimate()
        if (move.damageType === 'energy') soundEngine.playPhaser(move.vfx)
        else soundEngine.playTorpedoLaunch(move.vfx, 0.1)
      } else if (move.damageType === 'energy') {
        soundEngine.playPhaser(move.vfx)
        if (move.vfx === 'fighter_strafe') soundEngine.playPdcBurst(4)
      } else if (move.damageType === 'kinetic') {
        soundEngine.playTorpedoLaunch(move.vfx)
        soundEngine.playPdcBurst(3)
      } else if (!move.deployCraft?.isCorvetteSplit) {
        soundEngine.playBuff(move.vfx)
      }

      // Impact Frame!
      schedule(() => {
        let killsThisHit = 0
        let totalDmgThisHit = 0
        let critsThisHit = 0
        let breaksThisHit = 0

        // CRITICAL FIX: Capture screen pixel centers of ALL targets BEFORE updating hull = 0
        // so dying ship explosions ALWAYS detonate visibly right on top of the ship!
        const capturedCenters = new Map<string, { x: number; y: number }>()
        for (const defUid of defenderUpdates.keys()) {
          const c = getShipCenter(defUid)
          if (c) capturedCenters.set(defUid, c)
        }

        const updateSide = (list: ShipBattleState[]) =>
          list.map((s) => {
            if (s.uid === attackerUid) return runningAttacker
            const upd = defenderUpdates.get(s.uid)
            return upd ? upd.ship : s
          })

        let nextPFleet = updateSide(playerFleetRef.current)
        let nextEFleet = updateSide(enemyFleetRef.current)

        // Ally Flagship Shield Transfer (e.g. Support Corvettes!)
        if (isPlayerAttacker && move.restoreAllyFlagshipShields && nextPFleet[0] && nextPFleet[0].hull > 0) {
          const flag = nextPFleet[0]
          const nextShld = Math.min(flag.maxShields, flag.shields + move.restoreAllyFlagshipShields)
          const diff = Math.round(nextShld - flag.shields)
          nextPFleet = nextPFleet.map((s, i) => (i === 0 ? { ...s, shields: nextShld } : s))
          if (diff > 0) spawnFloating(flag.uid, `+${diff}`, 'shield', 'CORVETTE LINK', -20)
        }

        // Handle Deployable Persistent Fighters / Bombers / Corvette Splits (smooth hangar launch — zero warp glitch!)
        if (move.deployCraft) {
          const targetSideFleet = isPlayerAttacker ? nextPFleet : nextEFleet
          const usedSlots = new Set(targetSideFleet.filter((s) => s.hull > 0).map((s) => s.slotIndex))
          const preferredSlots = [4, 5, 3, 2, 1]
          const slot = preferredSlots.find((sl) => !usedSlots.has(sl)) ?? 4
          const deployed = createDeployedCraftState(move.deployCraft.craftId, runningAttacker, slot)

          if (isPlayerAttacker) {
            nextPFleet = [...nextPFleet.filter((s) => s.hull > 0 || s.isFlagship), deployed]
          } else {
            nextEFleet = [...nextEFleet.filter((s) => s.hull > 0 || s.isFlagship), deployed]
          }
          triggerShipAnim(deployed.uid, 'hangar_launch', 620)
          schedule(() => triggerExplosion(deployed.uid, 'detach', '#38bdf8'), 65)
        }

        const setParentCooldownIfCraftDied = (fleet: ShipBattleState[], deadShip: ShipBattleState) => {
          if (!deadShip.parentUid) return fleet
          const parentClass = fleet.find((s) => s.uid === deadShip.parentUid)
          if (!parentClass) return fleet
          const launchMove = SHIP_CLASSES[parentClass.classId].moves.find(
            (m) => m.deployCraft?.craftId === deadShip.classId
          )
          const cd = launchMove?.deployCraft?.relaunchCooldownTurns ?? 2
          return fleet.map((s) =>
            s.uid === deadShip.parentUid
              ? { ...s, craftCooldowns: { ...s.craftCooldowns, [deadShip.classId]: cd } }
              : s
          )
        }

        const fleeOrphanedCorvettes = (fleet: ShipBattleState[], deadMother: ShipBattleState) => {
          const orphans = fleet.filter(
            (s) => s.parentUid === deadMother.uid && s.unitRole === 'corvette' && s.hull > 0
          )
          if (orphans.length === 0) return fleet
          for (const corv of orphans) {
            triggerShipAnim(corv.uid, 'panic_flee', 900)
            spawnFloating(corv.uid, 'FLEEING!', 'miss', 'MOTHER SHIP LOST', -16)
            soundEngine.playWarpJump(false)
            pushLog(
              `${corv.name} panicked after losing its mother ship (${deadMother.name}) and fled into warp!`,
              'alert'
            )
          }
          const orphanUids = new Set(orphans.map((o) => o.uid))
          return fleet.map((s) => (orphanUids.has(s.uid) ? { ...s, hull: 0 } : s))
        }

        for (const [defUid, { ship: defAfter, res }] of defenderUpdates.entries()) {
          const pos = capturedCenters.get(defUid)
          if (move.baseDamage > 0 || (move.targetStatuses && move.targetStatuses.length > 0)) {
            if (!res.hit) {
              soundEngine.playMiss()
              triggerShipAnim(defUid, 'evade', 500)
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
                if (defAfter.hull > 0) triggerShipAnim(defUid, 'hit', 460)
                triggerExplosion(
                  defUid,
                  res.isCrit || res.heavyImpact ? 'heavy' : 'hit',
                  move.vfx === 'borg_cutting_beam' || move.vfx === 'gravimetric_torpedo'
                    ? '#4ade80'
                    : move.damageType === 'energy'
                      ? '#38bdf8'
                      : '#f97316',
                  pos?.x,
                  pos?.y
                )
              } else if (res.shieldDamage > 0 && defAfter.hull > 0) {
                triggerShipAnim(defUid, 'hit', 360)
              }

              if (res.isCrit || res.heavyImpact || res.shieldBreakTriggered) triggerShake('heavy')
              else if (res.hullDamage > 0) triggerShake('light')

              let yStack = -16
              if (res.shieldBreakTriggered) {
                spawnFloating(defUid, 'SHIELD BREAK!', 'break', 'STAGGERED', yStack - 20)
              }
              if (res.subsystemCrossedState === 'offline' && res.targetSubsystem !== 'hull') {
                spawnFloating(
                  defUid,
                  `${SUBSYSTEM_META[res.targetSubsystem].short} OFFLINE!`,
                  'break',
                  SUBSYSTEM_META[res.targetSubsystem].offlineEffect,
                  yStack - 36
                )
                soundEngine.playLowHullAlert()
              } else if (res.targetSubsystem !== 'hull' && res.subsystemDamage > 0) {
                spawnFloating(
                  defUid,
                  `-${res.subsystemDamage}% ${SUBSYSTEM_META[res.targetSubsystem].short}`,
                  'debuff',
                  res.subsystemCrossedState === 'damaged' ? 'SYSTEM DAMAGED' : 'SUBSYSTEM HIT',
                  yStack - 18
                )
              }
              if (res.isCrit) {
                spawnFloating(defUid, 'CRITICAL!', 'crit', undefined, yStack)
                yStack += 20
              }
              if (res.shieldDamage > 0) {
                spawnFloating(defUid, `-${res.shieldDamage}`, 'shield', 'SHLD', yStack)
                yStack += 18
              }
              if (res.armorDamage > 0) {
                spawnFloating(defUid, `-${res.armorDamage}`, 'armor', 'ARM', yStack)
                yStack += 18
              }
              if (res.hullDamage > 0) {
                spawnFloating(defUid, `-${res.hullDamage}`, 'hull', 'HULL', yStack)
                yStack += 18
              }
              if (res.reflectedDamage > 0) {
                spawnFloating(attackerUid, `-${res.reflectedDamage}`, 'shield', 'REFLECT', -16)
              }

              if (defAfter.hull <= 0) {
                killsThisHit += 1
                // Set 'destroyed' synchronously & pass pre-captured (x, y) so massive explosion ALWAYS fires!
                triggerShipAnim(defUid, 'destroyed', 1050)
                triggerExplosion(
                  defUid,
                  'destroy',
                  defAfter.faction === 'borg' ? '#4ade80' : '#f97316',
                  pos?.x,
                  pos?.y
                )
                triggerShake('heavy')
                soundEngine.playShipDestroyed()

                if (defAfter.isFlagship || defAfter.isBoss) {
                  showCinematic(
                    {
                      kind: 'ship_breach',
                      eyebrow: 'CRITICAL WARP CORE BREACH',
                      title: `${defAfter.name} DESTROYED!`,
                      subtitle: 'Catastrophic antimatter containment failure detected!',
                      accent: defAfter.side === 'enemy' ? 'amber' : 'rose',
                    },
                    1050,
                    false
                  )
                }

                if (defAfter.side === 'player') {
                  nextPFleet = setParentCooldownIfCraftDied(nextPFleet, defAfter)
                  nextPFleet = fleeOrphanedCorvettes(nextPFleet, defAfter)
                } else {
                  nextEFleet = setParentCooldownIfCraftDied(nextEFleet, defAfter)
                  nextEFleet = fleeOrphanedCorvettes(nextEFleet, defAfter)
                }

                const isWing = defAfter.unitRole === 'fighter' || defAfter.unitRole === 'bomber'
                pushLog(
                  isWing
                    ? `${defAfter.name} SHOT DOWN COMPLETELY! Must be relaunched by carrier.`
                    : `${defAfter.name} obliterated in warp-core breach!`,
                  'alert'
                )
              } else if (defAfter.isFlagship && defAfter.hull / defAfter.maxHull <= 0.25 && !lowHullAlertedRef.current.has(defAfter.uid)) {
                lowHullAlertedRef.current.add(defAfter.uid)
                soundEngine.playLowHullAlert()
              }
            }
          }
        }

        // Check Flanking Exposure when enemy escorts all fall!
        if (isPlayerAttacker) {
          const hadLiveEscort = enemyFleetRef.current.some((e) => !e.isFlagship && e.hull > 0)
          const stillLiveEscort = nextEFleet.some((e) => !e.isFlagship && e.hull > 0)
          if (hadLiveEscort && !stillLiveEscort) {
            nextEFleet = nextEFleet.map((e) =>
              e.isFlagship && e.hull > 0
                ? { ...e, statuses: addOrRefreshStatus(e.statuses, 'flanked', 99) }
                : e
            )
            const boss = nextEFleet.find((e) => e.isFlagship && e.hull > 0)
            if (boss) {
              spawnFloating(boss.uid, 'FLANKS EXPOSED!', 'break', '+22% DAMAGE TAKEN', -28)
              pushLog(`Enemy escort screen eliminated — ${boss.name} takes +22% Flanked damage!`, 'crit')
            }
          }
        }

        playerFleetRef.current = nextPFleet
        enemyFleetRef.current = nextEFleet
        setPlayerFleet(nextPFleet)
        setEnemyFleet(nextEFleet)

        const pRes = primaryOutcome.resolution
        if (pRes.shieldRestored > 0) spawnFloating(attackerUid, `+${pRes.shieldRestored}`, 'shield', 'SHLD', -14)
        if (pRes.armorRestored > 0) spawnFloating(attackerUid, `+${pRes.armorRestored}`, 'armor', 'ARM', 8)
        if (pRes.hullRestored > 0) spawnFloating(attackerUid, `+${pRes.hullRestored}`, 'heal', 'HULL', 28)

        pushLog(
          pRes.summaryLine,
          pRes.isCrit || pRes.shieldBreakTriggered || pRes.subsystemCrossedState === 'offline'
            ? 'crit'
            : isPlayerAttacker
              ? 'player'
              : 'enemy'
        )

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

        const curLocked = nextEFleet.find((e) => e.uid === lockedEnemyRef.current && e.hull > 0)
        if (!curLocked) {
          const nextLive = nextEFleet.find((e) => e.hull > 0)
          lockedEnemyRef.current = nextLive?.uid ?? null
          setLockedEnemyUid(nextLive?.uid ?? null)
        }
      }, timing.impactMs)

      // Allow full 1.1s explosion & shatter spectacle to play out before pruning destroyed ships!
      const settleDelay = Math.max(timing.totalMs + 160, timing.impactMs + 1080)
      schedule(() => {
        setActiveVfx(null)
        const cleanedP = playerFleetRef.current.filter((s) => s.hull > 0 || s.isFlagship)
        const cleanedE = enemyFleetRef.current.filter((s) => s.hull > 0 || s.isFlagship)
        playerFleetRef.current = cleanedP
        enemyFleetRef.current = cleanedE
        setPlayerFleet(cleanedP)
        setEnemyFleet(cleanedE)

        const anyEnemyAlive = cleanedE.some((e) => e.hull > 0)
        const anyPlayerAlive = cleanedP.some((p) => p.hull > 0)
        if (!anyEnemyAlive) {
          finishCombat('player')
          return
        }
        if (!anyPlayerAlive) {
          finishCombat('enemy')
          return
        }
        onDone()
      }, settleDelay)
    },
    [finishCombat, flashShield, getShipCenter, pushLog, schedule, showCinematic, spawnFloating, triggerExplosion, triggerShake, triggerShipAnim]
  )

  // ================= END OF TURN TICK =================
  const concludeRound = useCallback(() => {
    const pOpts = {
      playerUpgrades: upgradesRef.current,
      anomaly: anomalyRef.current.id,
      formation: playerFormationRef.current,
    }
    const eOpts = {
      playerUpgrades: upgradesRef.current,
      anomaly: anomalyRef.current.id,
      formation: enemyFormationRef.current,
    }

    const nextP = playerFleetRef.current
      .filter((s) => s.hull > 0 || s.isFlagship)
      .map((s) => {
        if (s.hull <= 0) return s
        const pos = getShipCenter(s.uid)
        const r = processEndOfTurn(s, pOpts)
        if (r.hullNaniteHeal > 0) spawnFloating(s.uid, `+${r.hullNaniteHeal}`, 'heal', 'NANITE', -20)
        if (r.burnDamage > 0) {
          spawnFloating(s.uid, `-${r.burnDamage}`, 'debuff', s.subsystems.reactor <= 0 ? 'CORE LEAK' : 'BURN')
          if (r.ship.hull <= 0) {
            triggerShipAnim(s.uid, 'destroyed', 1050)
            triggerExplosion(s.uid, 'destroy', '#f97316', pos?.x, pos?.y)
            soundEngine.playShipDestroyed()
          }
        }
        return r.ship
      })

    let nextE = enemyFleetRef.current
      .filter((s) => s.hull > 0 || s.isFlagship)
      .map((s) => {
        if (s.hull <= 0) return s
        const pos = getShipCenter(s.uid)
        const r = processEndOfTurn(s, eOpts)
        if (r.burnDamage > 0) {
          spawnFloating(s.uid, `-${r.burnDamage}`, 'debuff', s.subsystems.reactor <= 0 ? 'CORE LEAK' : 'BURN')
          if (r.ship.hull <= 0) {
            triggerShipAnim(s.uid, 'destroyed', 1050)
            triggerExplosion(s.uid, 'destroy', s.faction === 'borg' ? '#4ade80' : '#f97316', pos?.x, pos?.y)
            soundEngine.playShipDestroyed()
          }
        }
        return r.ship
      })

    // Probabilistic Enemy Warp Reinforcements (with explicit Ship Class Telegraph & Flagship/CORE Cancel!)
    const enemyFlagship = nextE.find((e) => e.isFlagship && e.hull > 0)
    const liveEnemyCount = nextE.filter((e) => e.hull > 0).length
    const pendingReinf = incomingReinforcementRef.current
    if (pendingReinf) {
      if (enemyFlagship && enemyFlagship.subsystems.reactor > 0 && liveEnemyCount < 6) {
        const usedSlots = new Set(nextE.filter((e) => e.hull > 0).map((e) => e.slotIndex))
        let openSlot = 4
        for (let sl = 1; sl < 6; sl++) {
          if (!usedSlots.has(sl)) {
            openSlot = sl
            break
          }
        }
        const reinfScale = (activeNodeRef.current?.enemyScale ?? 0.96) * 0.88
        const arrived = createShipBattleState(
          pendingReinf.classId,
          'enemy',
          openSlot,
          reinfScale,
          [],
          nextE.map((e) => e.name),
          false
        )
        nextE = [...nextE, arrived]
        const style = getFactionWarpStyle(arrived.faction)
        const portalColor =
          arrived.faction === 'borg'
            ? '#4ade80'
            : arrived.faction === 'dominion'
              ? '#a855f7'
              : arrived.faction === 'cardassian'
                ? '#fbbf24'
                : '#34d399'
        triggerShipAnim(arrived.uid, getFactionArrivalAnim(arrived.faction), 820)
        schedule(() => triggerExplosion(arrived.uid, 'warp_in', portalColor, undefined, undefined, style), 75)
        soundEngine.playFactionWarp(style, true)
        showCinematic(
          {
            kind: 'reinforcement',
            eyebrow: 'HOSTILE WARP SIGNATURE ARRIVED',
            title: `${arrived.name} (${arrived.className})`,
            subtitle: `Enemy reinforcement exited ${style === 'homeworld_window' ? 'Hyperspace Window' : style === 'borg_conduit' ? 'Transwarp Conduit' : style === 'decloak_ripple' ? 'Cloaking Field' : 'Warp'}!`,
            accent: arrived.faction === 'borg' ? 'emerald' : 'rose',
          },
          1050,
          false
        )
        pushLog(`HOSTILE REINFORCEMENT: ${arrived.name} (${arrived.className}) entered the battlefield!`, 'alert')
      } else {
        pushLog(
          `REINFORCEMENT CANCELLED: ${pendingReinf.className} aborted warp — Flagship beacon/CORE disrupted!`,
          'crit'
        )
      }
      incomingReinforcementRef.current = null
      setIncomingReinforcement(null)
    } else if (
      !reinforcementRolledRef.current &&
      turnRef.current >= 2 &&
      enemyFlagship &&
      enemyFlagship.subsystems.reactor > 0 &&
      liveEnemyCount < 5 &&
      (enemyFlagship.isBoss || activeNodeRef.current?.type === 'elite' || storyRef.current.threatLevel >= 40)
    ) {
      reinforcementRolledRef.current = true
      const chance = storyRef.current.threatLevel >= 65 ? 0.42 : enemyFlagship.isBoss ? 0.35 : 0.28
      if (Math.random() < chance) {
        const reinfClass: ShipClassId =
          enemyFlagship.faction === 'borg'
            ? 'borg_sphere'
            : enemyFlagship.faction === 'dominion'
              ? 'dominion_bug'
              : enemyFlagship.faction === 'cardassian'
                ? 'cardassian_galor'
                : enemyFlagship.faction === 'romulan'
                  ? 'romulan_warbird'
                  : 'klingon_bop'
        const clsDef = SHIP_CLASSES[reinfClass]
        const telegraphed: IncomingReinforcement = {
          classId: reinfClass,
          faction: clsDef.faction,
          shipName: clsDef.name,
          className: clsDef.className,
          turnsRemaining: 1,
        }
        incomingReinforcementRef.current = telegraphed
        setIncomingReinforcement(telegraphed)
        soundEngine.playLowHullAlert()
        pushLog(
          `SUBSPACE ALERT: Hostile ${clsDef.className} (${clsDef.name}) warping in next turn — destroy Flagship or disable its CORE to cancel!`,
          'alert'
        )
      }
    }

    playerFleetRef.current = nextP
    enemyFleetRef.current = nextE
    setPlayerFleet(nextP)
    setEnemyFleet(nextE)

    if (!nextE.some((e) => e.hull > 0)) {
      finishCombat('player')
      return
    }
    if (!nextP.some((p) => p.hull > 0)) {
      finishCombat('enemy')
      return
    }

    const firstReady = nextP.find((p) => p.hull > 0)
    if (firstReady) {
      activePlayerUidRef.current = firstReady.uid
      setActivePlayerUid(firstReady.uid)
    }

    setWarpInUsedThisTurn(false)
    computeEnemyIntents(nextE, nextP)
    const nextTurn = turnRef.current + 1
    turnRef.current = nextTurn
    setTurn(nextTurn)
    setStats((prev) => ({ ...prev, turns: prev.turns + 1 }))
    setPhase('player_input')
  }, [computeEnemyIntents, finishCombat, getShipCenter, pushLog, schedule, showCinematic, spawnFloating, triggerExplosion, triggerShipAnim])

  // ================= ENEMY ARMADA TURN (COORDINATED FOCUS-FIRE & SUBSYSTEM TARGETING) =================
  const runEnemyArmadaTurn = useCallback(() => {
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

      const livePlayers = playerFleetRef.current.filter((p) => p.hull > 0)
      if (livePlayers.length === 0) {
        finishCombat('enemy')
        return
      }

      // If an enemy capital ship has >= 2 OFFLINE subsystems, it performs emergency Damage Control!
      const offlineCount = Object.values(enemyShip.subsystems).filter((v) => v <= 0).length
      if (offlineCount >= 2 && Math.random() < 0.7) {
        const dc = executeDamageControl(enemyShip)
        const updated = enemyFleetRef.current.map((e) => (e.uid === enemyUid ? dc.ship : e))
        enemyFleetRef.current = updated
        setEnemyFleet(updated)
        soundEngine.playBuff('shield_boost')
        spawnFloating(enemyUid, 'REPAIRED', 'heal', 'DAMAGE CONTROL')
        pushLog(`${enemyShip.name} ran emergency Damage Control — offline subsystems restored!`, 'enemy')
        schedule(() => stepEnemy(idx + 1), 420)
        return
      }

      const planned = enemyIntentsRef.current[enemyUid]
      const fallbackPlan = selectEnemyIntentPlan(enemyShip, livePlayers, enemyFleetRef.current)
      const validPlannedTarget = planned && livePlayers.some((p) => p.uid === planned.targetUid)
      const plan =
        planned && validPlannedTarget && canUseMove(enemyShip, planned.move, [], enemyFleetRef.current)
          ? planned
          : fallbackPlan

      if (!plan) {
        const boosted = enemyFleetRef.current.map((e) =>
          e.uid === enemyUid ? { ...e, reactor: Math.min(e.maxReactor, e.reactor + 30) } : e
        )
        enemyFleetRef.current = boosted
        setEnemyFleet(boosted)
        spawnFloating(enemyUid, '+30⚡', 'status', 'AUX POWER')
        schedule(() => stepEnemy(idx + 1), 320)
        return
      }

      setPhase('enemy_animating')
      executeSingleShipAction(enemyUid, plan.targetUid, plan.move, plan.targetSubsystem, () => {
        schedule(() => stepEnemy(idx + 1), 130)
      })
    }

    schedule(() => stepEnemy(0), 280)
  }, [concludeRound, executeSingleShipAction, finishCombat, pushLog, schedule, spawnFloating])

  // After one of your ships acts, auto-select your next READY ship — or start Enemy Turn if all have acted!
  const advanceAfterPlayerShipActed = useCallback(() => {
    const nextReady = playerFleetRef.current.find((s) => s.hull > 0 && !s.hasActed)
    if (nextReady) {
      activePlayerUidRef.current = nextReady.uid
      setActivePlayerUid(nextReady.uid)
      setPhase('player_input')
    } else {
      runEnemyArmadaTurn()
    }
  }, [runEnemyArmadaTurn])

  const handlePlayerSelectMove = useCallback(
    (move: MoveDefinition) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      const activeShip =
        playerFleetRef.current.find((s) => s.uid === activePlayerUidRef.current && s.hull > 0) ??
        playerFleetRef.current.find((s) => s.hull > 0 && !s.hasActed)
      const targetEnemy =
        enemyFleetRef.current.find((e) => e.uid === lockedEnemyRef.current && e.hull > 0) ??
        enemyFleetRef.current.find((e) => e.hull > 0)

      if (!activeShip || activeShip.hasActed || !targetEnemy) return
      if (!canUseMove(activeShip, move, upgradesRef.current, playerFleetRef.current)) return

      soundEngine.playUiClick(move.isUltimate ? 1120 : 820)
      setPhase('player_animating')
      executeSingleShipAction(activeShip.uid, targetEnemy.uid, move, targetSubsystemRef.current, () => {
        advanceAfterPlayerShipActed()
      })
    },
    [advanceAfterPlayerShipActed, executeSingleShipAction, phase, screen]
  )

  const handleDamageControl = useCallback(() => {
    if (phase !== 'player_input' || screen !== 'combat') return
    const cur = playerFleetRef.current.find((s) => s.uid === activePlayerUidRef.current && s.hull > 0)
    if (!cur || cur.hasActed) return
    const dc = executeDamageControl(cur)
    const updated = playerFleetRef.current.map((s) => (s.uid === cur.uid ? dc.ship : s))
    playerFleetRef.current = updated
    setPlayerFleet(updated)
    soundEngine.playUpgradeInstall()
    spawnFloating(
      cur.uid,
      dc.hullPatched > 0 ? `+${dc.hullPatched} HULL` : 'SYSTEMS ONLINE',
      'heal',
      'DAMAGE CONTROL'
    )
    pushLog(
      `${cur.name} ran Engineering Damage Control (${dc.repairedList.length > 0 ? `Restored ${dc.repairedList.map((k) => SUBSYSTEM_META[k].short).join('/')}` : 'Sealed breaches'}${dc.hullPatched > 0 ? ` • +${dc.hullPatched} Hull` : ''}).`,
      'player'
    )
    advanceAfterPlayerShipActed()
  }, [advanceAfterPlayerShipActed, phase, pushLog, screen, spawnFloating])

  const handleEmergencyRecharge = useCallback(() => {
    if (phase !== 'player_input' || screen !== 'combat') return
    const cur = playerFleetRef.current.find((s) => s.uid === activePlayerUidRef.current && s.hull > 0)
    if (!cur || cur.hasActed) return
    soundEngine.playBuff('countermeasures')
    const updated = playerFleetRef.current.map((s) =>
      s.uid === cur.uid ? { ...s, reactor: Math.min(s.maxReactor, s.reactor + 30), hasActed: true } : s
    )
    playerFleetRef.current = updated
    setPlayerFleet(updated)
    spawnFloating(cur.uid, '+30⚡', 'status', 'AUX POWER')
    pushLog(`${cur.name} diverted auxiliary power (+30 Reactor).`, 'player')
    advanceAfterPlayerShipActed()
  }, [advanceAfterPlayerShipActed, phase, pushLog, screen, spawnFloating])

  // Keyboard bindings: Space/Enter dismisses interactive cinematics; 1-4 moves, 5 Ult, Q/W/E Stance, A/D switch ship, Tab switch enemy, Z/X/C/V Subsystem Aim, M Mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      const key = e.key.toLowerCase()
      if (cinematic && (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault()
        dismissCinematic()
        return
      }
      if (key === 'm') {
        handleToggleMute()
        return
      }
      if (screen !== 'combat' || phase !== 'player_input') return

      if (e.key === 'Tab') {
        e.preventDefault()
        const live = enemyFleetRef.current.filter((s) => s.hull > 0)
        if (live.length > 1) {
          const idx = live.findIndex((s) => s.uid === lockedEnemyRef.current)
          handleSelectEnemy(live[(idx + 1) % live.length].uid)
        }
        return
      }
      if (key === 'a' || key === 'd') {
        const live = playerFleetRef.current.filter((s) => s.hull > 0)
        if (live.length > 1) {
          const idx = live.findIndex((s) => s.uid === activePlayerUidRef.current)
          const nextIdx = (idx + (key === 'd' ? 1 : -1) + live.length) % live.length
          handleSelectActivePlayerShip(live[nextIdx].uid)
        }
        return
      }
      if (key === 'q') { handleChangeStance('weapons'); return }
      if (key === 'w') { handleChangeStance('shields'); return }
      if (key === 'e') { handleChangeStance('impulse'); return }
      if (key === 'z') { setTargetSubsystem('weapons'); return }
      if (key === 'x') { setTargetSubsystem('shields'); return }
      if (key === 'c') { setTargetSubsystem('engines'); return }
      if (key === 'v') { setTargetSubsystem('reactor'); return }
      if (key === 'h') { setTargetSubsystem('hull'); return }
      if (key === '5' || e.code === 'Space') {
        const cur = playerFleetRef.current.find((s) => s.uid === activePlayerUidRef.current && s.hull > 0)
        const ult = cur?.isFlagship ? SHIP_CLASSES[cur.classId].ultimate : undefined
        if (cur && ult && !cur.hasActed && canUseMove(cur, ult, upgradesRef.current, playerFleetRef.current)) {
          e.preventDefault()
          handlePlayerSelectMove(ult)
        }
        return
      }
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < 4) {
        const cur = playerFleetRef.current.find((s) => s.uid === activePlayerUidRef.current && s.hull > 0)
        const move = cur ? SHIP_CLASSES[cur.classId].moves[idx] : undefined
        if (cur && move && !cur.hasActed && canUseMove(cur, move, upgradesRef.current, playerFleetRef.current)) {
          handlePlayerSelectMove(move)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cinematic, dismissCinematic, handleChangeStance, handlePlayerSelectMove, handleSelectActivePlayerShip, handleSelectEnemy, handleToggleMute, phase, screen])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    setParallax({
      x: (e.clientX / window.innerWidth - 0.5) * -14,
      y: (e.clientY / window.innerHeight - 0.5) * -10,
    })
  }

  const activePlayerShip =
    playerFleet.find((s) => s.uid === activePlayerUid && s.hull > 0) ??
    playerFleet.find((s) => s.hull > 0) ??
    playerFleet[0]

  const lockedEnemy =
    enemyFleet.find((e) => e.uid === lockedEnemyUid && e.hull > 0) ??
    enemyFleet.find((e) => e.hull > 0) ??
    enemyFleet[0]

  const activeClassDef = activePlayerShip ? SHIP_CLASSES[activePlayerShip.classId] : SHIP_CLASSES.sovereign

  const getAnimClass = (uid: string, side: 'player' | 'enemy') => {
    const a = shipAnimMap[uid] ?? 'idle'
    if (a === 'destroyed') return 'animate-ship-destroyed'
    if (a === 'panic_flee') return 'animate-panic-flee'
    if (a === 'warp_in') return side === 'player' ? 'animate-warp-in-player' : 'animate-warp-in-enemy'
    if (a === 'hangar_launch') return side === 'player' ? 'animate-hangar-launch-player' : 'animate-hangar-launch-enemy'
    if (a === 'homeworld_warp') return 'animate-homeworld-emerge'
    if (a === 'decloak') return 'animate-decloak-emerge'
    if (a === 'hit') return side === 'player' ? 'animate-hit-player' : 'animate-hit-enemy'
    if (a === 'lunge') return side === 'player' ? 'animate-lunge-player' : 'animate-lunge-enemy'
    if (a === 'evade') return 'animate-evade'
    return ''
  }

  const eitherLowHull =
    screen === 'combat' &&
    Boolean(
      (playerFleet[0] && playerFleet[0].hull > 0 && playerFleet[0].hull / playerFleet[0].maxHull <= 0.25) ||
        (lockedEnemy && lockedEnemy.hull > 0 && lockedEnemy.hull / lockedEnemy.maxHull <= 0.25)
    )

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#030712] select-none"
    >
      {/* 6 Distinct Space Biomes + Live Star Trek Warp Streaks */}
      <BattlefieldCanvas biome={biome} warpActive={warpActive} parallaxX={parallax.x} parallaxY={parallax.y} />

      {/* Widescreen Star Trek Cinematics Overlay (Warp 9 Flybys & LCARS Viewscreen Comms!) */}
      <CinematicOverlay banner={cinematic} onDismiss={dismissCinematic} />

      {eitherLowHull && (
        <div
          aria-hidden="true"
          className="animate-red-alert pointer-events-none fixed inset-0 z-10 shadow-[inset_0_0_95px_rgba(220,38,38,0.65)]"
        />
      )}

      {/* SCREEN 1: HANGAR */}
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
          story={story}
          playerFleet={[...playerFleet.filter((s) => !s.parentUid), ...playerReserves]}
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

      {/* SCREEN 3: UP-REZZED 2.5D ISOMETRIC FLEET COMBAT ARENA */}
      {(screen === 'combat' || screen === 'upgrade' || screen === 'summary') &&
        activePlayerShip &&
        lockedEnemy && (
          <div
            className={`relative z-20 flex h-dvh w-full flex-col overflow-hidden ${
              screenShake === 'heavy'
                ? 'shake-heavy'
                : screenShake === 'light'
                  ? 'shake-light'
                  : ''
            }`}
          >
            {/* TOP HUD */}
            <header className="relative z-30 grid grid-cols-2 sm:flex shrink-0 items-start justify-between gap-1 sm:gap-2 px-2 pt-1.5 sm:px-4 sm:pt-3">
              {/* Mobile-only compact utility bar (Return to Hangar, Turn/Biome, Mute) */}
              <div className="glass-panel col-span-2 flex sm:hidden items-center justify-between rounded-lg px-2 py-1">
                <button
                  type="button"
                  title="Return to Hangar"
                  onClick={() => {
                    sessionRef.current += 1
                    clearScheduledTimers()
                    soundEngine.playUiClick(640)
                    setScreen('select')
                  }}
                  className="font-mono-tech flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>HANGAR</span>
                </button>
                <span className="font-display text-[10px] font-extrabold tracking-widest text-cyan-200">
                  {mode === 'campaign' ? `SEC ${String(campaignMap.sector).padStart(2, '0')} • ` : ''}
                  T{String(turn).padStart(2, '0')} • {BIOME_LABELS[biome].name}
                </span>
                <button
                  type="button"
                  title={muted ? 'Unmute Audio' : 'Mute Audio'}
                  onClick={handleToggleMute}
                  className="cursor-pointer rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
              </div>

              {/* Left: Currently Controlled Player Ship HUD */}
              <div className="flex min-w-0 flex-col gap-1 sm:w-[335px]">
                <ShipHud
                  ship={activePlayerShip}
                  align="left"
                  isActiveTurn={phase === 'player_input' && !activePlayerShip.hasActed}
                  upgrades={activePlayerShip.isFlagship ? upgrades : []}
                />
              </div>

              {/* Center Sector / Turn / Biome Pill (Desktop) */}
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
                      : phase === 'enemy_thinking' || phase === 'enemy_animating'
                        ? 'text-rose-400'
                        : 'text-amber-300'
                  }`}
                >
                  {phase === 'player_input'
                    ? `HELM: ${activePlayerShip.name}`
                    : phase === 'player_animating'
                      ? 'ENGAGING TARGET'
                      : phase === 'enemy_thinking' || phase === 'enemy_animating'
                        ? 'HOSTILE ARMADA'
                        : 'COMBAT ENDED'}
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
                <span className="font-mono-tech text-[8px] font-bold tracking-wider text-slate-400">
                  ORDER: YOUR FLEET → HOSTILE #1..{Math.max(1, enemyFleet.filter((e) => e.hull > 0).length)}
                </span>
              </div>

              {/* Right: Locked Enemy Ship HUD (with clickable subsystem targeting!) + Desktop Target Chips + Incoming Reinforcement Alert */}
              <div className="flex min-w-0 flex-col items-end gap-1 sm:w-[345px]">
                <ShipHud
                  ship={lockedEnemy}
                  align="right"
                  isActiveTurn={phase === 'enemy_thinking' || phase === 'enemy_animating'}
                  selectedTargetSubsystem={targetSubsystem}
                  onClickSubsystem={(sub) => {
                    soundEngine.playUiClick(940)
                    setTargetSubsystem((cur) => (cur === sub ? 'hull' : sub))
                  }}
                />
                {incomingReinforcement && (
                  <div className="font-mono-tech animate-pulse flex items-center gap-1.5 rounded-lg border border-amber-400/75 bg-amber-950/90 px-2 py-0.5 text-[9px] font-bold text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.3)]">
                    <AlertOctagon className="h-3 w-3 shrink-0 text-amber-400" />
                    <span>
                      WARP IN ({incomingReinforcement.turnsRemaining}t):{' '}
                      <strong className="text-white">{incomingReinforcement.className}</strong> — Kill Flagship/CORE to Cancel!
                    </span>
                  </div>
                )}
                {enemyFleet.filter((e) => e.hull > 0).length > 1 && (
                  <div className="hidden sm:flex flex-wrap justify-end gap-1">
                    {enemyFleet
                      .filter((e) => e.hull > 0)
                      .map((en, idx) => {
                        const isLocked = en.uid === lockedEnemy.uid
                        return (
                          <button
                            key={en.uid}
                            type="button"
                            onClick={() => handleSelectEnemy(en.uid)}
                            className={`font-mono-tech flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-bold transition ${
                              isLocked
                                ? 'border-rose-400 bg-rose-950/90 text-rose-100 ring-1 ring-rose-400/50'
                                : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-rose-400/60'
                            }`}
                          >
                            <span className="rounded bg-rose-500/30 px-1 text-[8px] text-rose-200">#{idx + 1}</span>
                            <Crosshair className="h-2.5 w-2.5 text-rose-400" />
                            <span className="max-w-[92px] truncate">{en.name}</span>
                            <span className="text-amber-300">{Math.round((en.hull / en.maxHull) * 100)}%</span>
                          </button>
                        )
                      })}
                  </div>
                )}
              </div>

              {/* Mobile-only compact single-row horizontal enemy target selector */}
              {enemyFleet.filter((e) => e.hull > 0).length > 1 && (
                <div className="col-span-2 flex sm:hidden items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {enemyFleet
                    .filter((e) => e.hull > 0)
                    .map((en, idx) => {
                      const isLocked = en.uid === lockedEnemy.uid
                      return (
                        <button
                          key={en.uid}
                          type="button"
                          onClick={() => handleSelectEnemy(en.uid)}
                          className={`font-mono-tech flex shrink-0 cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-bold transition ${
                            isLocked
                              ? 'border-rose-400 bg-rose-950/90 text-rose-100'
                              : 'border-slate-700 bg-slate-900/80 text-slate-300'
                          }`}
                        >
                          <span className="text-rose-300">#{idx + 1}</span>
                          <Crosshair className="h-2.5 w-2.5 text-rose-400" />
                          <span className="whitespace-nowrap">{en.name}</span>
                          <span className="text-amber-300">{Math.round((en.hull / en.maxHull) * 100)}%</span>
                        </button>
                      )
                    })}
                </div>
              )}
            </header>

            {/* CENTER 2.5D ISOMETRIC FLEET STAGE */}
            <main ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
              <CombatEffectsCanvas
                activeVfx={activeVfx}
                explosions={explosions}
                livePlayerUids={playerFleet.filter((p) => p.hull > 0).map((p) => p.uid)}
                liveEnemyUids={enemyFleet.filter((e) => e.hull > 0).map((e) => e.uid)}
                getShipCenter={getShipCenter}
              />

              {/* Subtle Tactical Formation Geometry Lines & Active Formation Callout */}
              {(() => {
                const pSlots = FORMATION_SLOTS[playerFormation]
                const eSlots = FORMATION_SLOTS[enemyFormation]
                const liveP = playerFleet.filter((p) => p.hull > 0)
                const liveE = enemyFleet.filter((e) => e.hull > 0)
                const pDef = FLEET_FORMATIONS[playerFormation]
                const eDef = FLEET_FORMATIONS[enemyFormation]
                return (
                  <>
                    <svg
                      className="pointer-events-none absolute inset-0 z-10 h-full w-full opacity-45"
                      aria-hidden="true"
                    >
                      {liveP.length > 1 &&
                        liveP.slice(1).map((p) => {
                          const anchor = pSlots[liveP[0].slotIndex % pSlots.length]
                          const cur = pSlots[p.slotIndex % pSlots.length]
                          return (
                            <line
                              key={`pf-${p.uid}`}
                              x1={`${anchor.xPct + 7}%`}
                              y1={`${100 - (anchor.yPct + 11)}%`}
                              x2={`${cur.xPct + 6}%`}
                              y2={`${100 - (cur.yPct + 10)}%`}
                              stroke={pDef.accentColor}
                              strokeWidth="1.5"
                              strokeDasharray="6 6"
                            />
                          )
                        })}
                      {liveE.length > 1 &&
                        liveE.slice(1).map((e) => {
                          const anchor = eSlots[liveE[0].slotIndex % eSlots.length]
                          const cur = eSlots[e.slotIndex % eSlots.length]
                          return (
                            <line
                              key={`ef-${e.uid}`}
                              x1={`${100 - (anchor.xPct + 7)}%`}
                              y1={`${anchor.yPct + 11}%`}
                              x2={`${100 - (cur.xPct + 6)}%`}
                              y2={`${cur.yPct + 10}%`}
                              stroke={eDef.accentColor}
                              strokeWidth="1.3"
                              strokeDasharray="5 6"
                              opacity="0.7"
                            />
                          )
                        })}
                    </svg>

                    {/* Active Fleet Formation Tactical Badges */}
                    <div className="pointer-events-none absolute bottom-1.5 left-3 z-20 hidden sm:flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/80 px-2.5 py-0.5 font-mono-tech text-[9px] font-bold">
                      <span style={{ color: pDef.accentColor }}>FORMATION: {pDef.name.toUpperCase()}</span>
                      <span className="text-slate-400">• {pDef.bonuses}</span>
                    </div>
                    <div className="pointer-events-none absolute top-1.5 right-3 z-20 hidden sm:flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-slate-950/80 px-2.5 py-0.5 font-mono-tech text-[9px] font-bold text-rose-300">
                      <span>HOSTILE: {eDef.name.toUpperCase()}</span>
                    </div>
                  </>
                )
              })()}

              {/* ENEMY ARMADA (Up to 6 Ships — Dynamic Tactical Formation in Top-Right Quadrant) */}
              {(() => {
                const liveEnemyList = enemyFleet.filter((e) => e.hull > 0)
                const liveEnemies = liveEnemyList.length
                const enemyCrowdScale = liveEnemies >= 4 ? 0.72 : liveEnemies >= 2 ? 0.86 : 1.0
                const enSlots = FORMATION_SLOTS[enemyFormation]
                return enemyFleet.map((en) => {
                  if (
                    en.hull <= 0 &&
                    shipAnimMap[en.uid] !== 'destroyed' &&
                    shipAnimMap[en.uid] !== 'panic_flee'
                  ) {
                    return null
                  }
                  const slot = enSlots[en.slotIndex % enSlots.length]
                  const isLocked = en.uid === lockedEnemy.uid
                  const intentPlan = enemyIntents[en.uid]
                  const intent = intentPlan?.move
                  const orderIndex = liveEnemyList.findIndex((x) => x.uid === en.uid) + 1
                  const roleScale =
                    en.unitRole === 'corvette'
                      ? 0.72
                      : en.unitRole === 'fighter' || en.unitRole === 'bomber'
                        ? 0.68
                        : 1.0
                  const effScale = slot.scale * enemyCrowdScale * roleScale
                  const sizePx = Math.round(255 * effScale)
                  const badSubs = (['weapons', 'shields', 'engines', 'reactor'] as const).filter(
                    (k) => en.subsystems[k] < 50
                  )

                  return (
                    <div
                      key={en.uid}
                      ref={(el) => {
                        if (el) shipDomRefs.current.set(en.uid, el)
                        else shipDomRefs.current.delete(en.uid)
                      }}
                      onClick={() => en.hull > 0 && handleSelectEnemy(en.uid)}
                      style={{
                        right: `${slot.xPct}%`,
                        top: `${slot.yPct}%`,
                        width: `clamp(${Math.round(sizePx * 0.42)}px, ${Math.round(20 * effScale)}vw, ${sizePx}px)`,
                        zIndex: isLocked ? 22 : 12 + (en.slotIndex % 6),
                      }}
                      className={`absolute aspect-[420/280] transition-all duration-700 ease-out ${
                        en.hull > 0 ? 'cursor-pointer hover:brightness-110' : 'pointer-events-none'
                      }`}
                    >
                      {/* Telegraphed Enemy Intent Badge — shows Firing Order #1..N + Weapon + Target Subsystem! */}
                      {intent && en.hull > 0 && phase === 'player_input' && (
                        <div
                          className={`font-mono-tech pointer-events-none absolute -top-3.5 left-1/2 z-30 -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[8px] font-bold shadow-lg ${
                            isLocked ? 'flex' : 'hidden sm:flex'
                          } ${
                            intent.damageType === 'kinetic'
                              ? 'border-rose-400/65 bg-rose-950/90 text-rose-200'
                              : intent.damageType === 'energy'
                                ? 'border-amber-400/65 bg-amber-950/90 text-amber-200'
                                : 'border-cyan-400/55 bg-slate-900/90 text-cyan-200'
                          }`}
                        >
                          {orderIndex > 0 && (
                            <span className="rounded bg-black/50 px-1 text-[7px] font-extrabold text-white">
                              #{orderIndex}
                            </span>
                          )}
                          {intent.damageType === 'kinetic' ? (
                            <Flame className="h-2.5 w-2.5 text-rose-400" />
                          ) : intent.damageType === 'energy' ? (
                            <Zap className="h-2.5 w-2.5 text-amber-400" />
                          ) : (
                            <Shield className="h-2.5 w-2.5 text-cyan-400" />
                          )}
                          <span>
                            {intent.intentTag ?? intent.name.toUpperCase()}
                            {intentPlan.targetSubsystem !== 'hull'
                              ? ` → ${SUBSYSTEM_META[intentPlan.targetSubsystem].short}`
                              : ''}
                          </span>
                        </div>
                      )}

                      <div
                        className={`relative h-full w-full ${
                          shipAnimMap[en.uid] === 'destroyed' || shipAnimMap[en.uid] === 'panic_flee'
                            ? ''
                            : 'animate-ship-bob-enemy'
                        }`}
                      >
                        <div
                          className={`relative h-full w-full ${getAnimClass(en.uid, 'enemy')} ${
                            hasStatus(en, 'cloakAmbush') ? 'animate-cloaked' : ''
                          }`}
                        >
                          {isLocked && en.hull > 0 && (
                            <svg
                              viewBox="0 0 220 220"
                              className="animate-reticle-spin pointer-events-none absolute inset-[-8%] h-[116%] w-[116%] opacity-80"
                              aria-hidden="true"
                            >
                              <circle cx="110" cy="110" r="88" fill="none" stroke="#ef4444" strokeWidth="1.8" strokeDasharray="16 12" />
                            </svg>
                          )}
                          <StarshipSvg
                            classId={en.classId}
                            facing="down-left"
                            hullRatio={en.hull / en.maxHull}
                            subsystems={en.subsystems}
                            overcharged={hasStatus(en, 'weaponOvercharge')}
                            reinforced={hasStatus(en, 'reinforcedHull')}
                          />
                          <ShieldBubble
                            shieldRatio={en.maxShields > 0 ? en.shields / en.maxShields : 0}
                            side="enemy"
                            faction={en.faction}
                            hitTrigger={shieldFlashMap[en.uid] ?? 0}
                            hardened={hasStatus(en, 'shieldHardening')}
                          />
                        </div>
                      </div>

                      {/* Compact HP/Shield Bar + Damaged Subsystem Pips Under Each Enemy Unit */}
                      {en.hull > 0 && (
                        <div
                          className={`pointer-events-none absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 w-[82px] sm:w-26 rounded bg-slate-950/92 px-1.5 py-0.5 border ${
                            isLocked ? 'border-rose-400' : 'border-slate-700/75'
                          }`}
                        >
                          <div className="font-mono-tech truncate text-center text-[7px] sm:text-[8px] font-bold text-slate-200">
                            {en.name}
                          </div>
                          <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                            <div className="h-full bg-cyan-400" style={{ width: `${(en.shields / en.maxShields) * 100}%` }} />
                          </div>
                          <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                            <div className="h-full bg-emerald-400" style={{ width: `${(en.hull / en.maxHull) * 100}%` }} />
                          </div>
                          {badSubs.length > 0 && (
                            <div className="mt-0.5 flex justify-center gap-0.5">
                              {badSubs.map((k) => (
                                <span
                                  key={k}
                                  className={`font-mono-tech rounded px-1 text-[6px] font-extrabold ${
                                    en.subsystems[k] <= 0
                                      ? 'bg-red-600 text-white'
                                      : 'bg-amber-500/80 text-slate-950'
                                  }`}
                                >
                                  {SUBSYSTEM_META[k].short}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Borg Adaptation Callout */}
                      {en.classId === 'borg_cube' &&
                        (hasStatus(en, 'adaptedEnergy') || hasStatus(en, 'adaptedKinetic')) &&
                        en.hull > 0 && (
                          <div className="font-mono-tech pointer-events-none absolute -bottom-8 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-400/75 bg-emerald-950/95 px-2 py-0.5 text-[8px] font-bold text-emerald-200">
                            <AlertOctagon className="h-2.5 w-2.5 text-emerald-400" />
                            {hasStatus(en, 'adaptedEnergy') ? 'ADAPTED: ENG → USE MISSILES!' : 'ADAPTED: KIN → USE PHASERS!'}
                          </div>
                        )}

                      <FloatingCombatText items={floatingTexts} shipUid={en.uid} />
                    </div>
                  )
                })
              })()}

              {/* PLAYER ACTIVE TASK FORCE (Dynamic Geometric Fleet Formation — Bottom-Left Quadrant) */}
              {(() => {
                const livePlayers = playerFleet.filter((p) => p.hull > 0).length
                const playerCrowdScale = livePlayers >= 4 ? 0.72 : livePlayers >= 2 ? 0.86 : 1.0
                const pSlots = FORMATION_SLOTS[playerFormation]
                return playerFleet.map((p) => {
                  if (
                    p.hull <= 0 &&
                    shipAnimMap[p.uid] !== 'destroyed' &&
                    shipAnimMap[p.uid] !== 'panic_flee'
                  ) {
                    return null
                  }
                  const slot = pSlots[p.slotIndex % pSlots.length]
                  const isSelected = p.uid === activePlayerShip.uid
                  const roleScale =
                    p.unitRole === 'corvette'
                      ? 0.72
                      : p.unitRole === 'fighter' || p.unitRole === 'bomber'
                        ? 0.68
                        : 1.0
                  const effScale = slot.scale * playerCrowdScale * roleScale
                  const sizePx = Math.round(268 * effScale)
                  const badSubs = (['weapons', 'shields', 'engines', 'reactor'] as const).filter(
                    (k) => p.subsystems[k] < 50
                  )

                  return (
                    <div
                      key={p.uid}
                      ref={(el) => {
                        if (el) shipDomRefs.current.set(p.uid, el)
                        else shipDomRefs.current.delete(p.uid)
                      }}
                      onClick={() => p.hull > 0 && handleSelectActivePlayerShip(p.uid)}
                      style={{
                        left: `${slot.xPct}%`,
                        bottom: `${slot.yPct}%`,
                        width: `clamp(${Math.round(sizePx * 0.42)}px, ${Math.round(21 * effScale)}vw, ${sizePx}px)`,
                        zIndex: isSelected ? 22 : 12 + (p.slotIndex % 6),
                      }}
                      className={`absolute aspect-[420/280] transition-all duration-700 ease-out ${
                        p.hull > 0 ? 'cursor-pointer hover:brightness-110' : 'pointer-events-none'
                      }`}
                    >
                      {/* Direct Helm Control Status Tag */}
                      {p.hull > 0 && phase === 'player_input' && (
                        <div
                          className={`font-mono-tech pointer-events-none absolute -top-3 left-1/2 z-30 -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[8px] font-bold ${
                            isSelected ? 'flex' : 'hidden sm:flex'
                          } ${
                            isSelected
                              ? 'border-cyan-300 bg-cyan-950/95 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.6)]'
                              : p.hasActed
                                ? 'border-slate-700 bg-slate-950/80 text-slate-500'
                                : 'border-cyan-500/60 bg-slate-900/90 text-cyan-300 animate-pulse'
                          }`}
                        >
                          {isSelected && <Sparkles className="h-2.5 w-2.5 text-cyan-300" />}
                          <span>{isSelected ? 'HELM ACTIVE' : p.hasActed ? 'ACTED' : 'READY'}</span>
                        </div>
                      )}

                      <div
                        className={`relative h-full w-full ${
                          shipAnimMap[p.uid] === 'destroyed' || shipAnimMap[p.uid] === 'panic_flee'
                            ? ''
                            : 'animate-ship-bob-player'
                        }`}
                      >
                        <div
                          className={`relative h-full w-full ${getAnimClass(p.uid, 'player')} ${
                            hasStatus(p, 'cloakAmbush') ? 'animate-cloaked' : ''
                          }`}
                        >
                          {isSelected && p.hull > 0 && (
                            <svg
                              viewBox="0 0 220 220"
                              className="pointer-events-none absolute inset-[-8%] h-[116%] w-[116%] opacity-75"
                              aria-hidden="true"
                            >
                              <circle cx="110" cy="110" r="90" fill="none" stroke="#22d3ee" strokeWidth="1.6" strokeDasharray="10 8" />
                            </svg>
                          )}
                          <StarshipSvg
                            classId={p.classId}
                            facing="up-right"
                            hullRatio={p.hull / p.maxHull}
                            subsystems={p.subsystems}
                            overcharged={hasStatus(p, 'weaponOvercharge') || p.stance === 'weapons'}
                            reinforced={hasStatus(p, 'reinforcedHull')}
                            corvetteDetached={p.corvetteDetached}
                          />
                          <ShieldBubble
                            shieldRatio={p.maxShields > 0 ? p.shields / p.maxShields : 0}
                            side="player"
                            faction={p.faction}
                            hitTrigger={shieldFlashMap[p.uid] ?? 0}
                            hardened={hasStatus(p, 'shieldHardening') || p.stance === 'shields'}
                          />
                        </div>
                      </div>

                      {/* Mini Bar + Damaged Subsystem Fault Pips */}
                      {p.hull > 0 && playerFleet.length > 1 && (
                        <div
                          className={`pointer-events-none absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 w-[82px] sm:w-26 rounded bg-slate-950/92 px-1.5 py-0.5 border ${
                            isSelected ? 'border-cyan-400' : 'border-slate-700/75'
                          }`}
                        >
                          <div className="font-mono-tech truncate text-center text-[7px] sm:text-[8px] font-bold text-cyan-100">
                            {p.name}
                          </div>
                          <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                            <div className="h-full bg-cyan-400" style={{ width: `${(p.shields / p.maxShields) * 100}%` }} />
                          </div>
                          <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                            <div className="h-full bg-emerald-400" style={{ width: `${(p.hull / p.maxHull) * 100}%` }} />
                          </div>
                          {badSubs.length > 0 && (
                            <div className="mt-0.5 flex justify-center gap-0.5">
                              {badSubs.map((k) => (
                                <span
                                  key={k}
                                  className={`font-mono-tech rounded px-1 text-[6px] font-extrabold ${
                                    p.subsystems[k] <= 0
                                      ? 'bg-red-600 text-white'
                                      : 'bg-amber-500/80 text-slate-950'
                                  }`}
                                >
                                  {SUBSYSTEM_META[k].short}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <FloatingCombatText items={floatingTexts} shipUid={p.uid} />
                    </div>
                  )
                })
              })()}
            </main>

            {/* BOTTOM COMMAND DECK (Per-Ship Control + 4 Formations + 5 Subsystem Targets + Damage Control + Reserves + Retreat!) */}
            <CommandDeck
              activeShip={activePlayerShip}
              lockedEnemy={lockedEnemy}
              playerFleet={playerFleet}
              playerReserves={playerReserves}
              moves={activeClassDef.moves}
              ultimate={activeClassDef.ultimate}
              upgrades={upgrades}
              formation={playerFormation}
              targetSubsystem={targetSubsystem}
              disabled={phase !== 'player_input' || screen !== 'combat'}
              canWarpInMore={
                !warpInUsedThisTurn &&
                playerReserves.length > 0 &&
                playerFleet.filter((s) => s.hull > 0 && !s.parentUid).length < 4
              }
              canRetreat={mode === 'campaign'}
              logs={logs}
              onSelectShip={handleSelectActivePlayerShip}
              onSelectMove={handlePlayerSelectMove}
              onChangeStance={handleChangeStance}
              onChangeFormation={handleChangeFormation}
              onSelectTargetSubsystem={(sub) => {
                soundEngine.playUiClick(920)
                setTargetSubsystem(sub)
              }}
              onDamageControl={handleDamageControl}
              onWarpInReserve={handleWarpInReserve}
              onRetreat={handleRetreat}
              onEndTurn={() => {
                if (phase !== 'player_input') return
                soundEngine.playUiClick(720)
                runEnemyArmadaTurn()
              }}
              onEmergencyRecharge={handleEmergencyRecharge}
            />
          </div>
        )}

      {/* STORY EVENT MODAL */}
      {screen === 'event' && activeEvent && (
        <StoryEventModal
          event={activeEvent}
          dilithium={dilithium}
          fleetCount={playerFleet.filter((s) => !s.parentUid).length + playerReserves.length}
          onResolveChoice={handleResolveStoryChoice}
        />
      )}

      {/* STARBASE SPACEDOCK MODAL */}
      {screen === 'starbase' && (
        <StarbaseModal
          stationName={activeNode?.name ?? 'Federation Starbase'}
          dilithium={dilithium}
          totalFleet={[...playerFleet.filter((s) => !s.parentUid), ...playerReserves]}
          ownedUpgrades={upgrades}
          shopUpgrades={starbaseShop}
          onRepairFleet={handleRepairAtStarbase}
          onRecruitShip={handleRecruitAtStarbase}
          onBuyUpgrade={handleBuyUpgradeAtStarbase}
          onDepart={() => {
            soundEngine.playWarpJump(false)
            showCinematic({ kind: 'warp_out', eyebrow: 'DEPARTING SPACEDOCK', title: 'ENGAGING WARP DRIVE', accent: 'cyan' }, 750, true)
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
              : 'Hostile Armada Neutralized • Field Repair Complete'
          }
          dilithiumEarned={lastRewardDilithium}
          choices={upgradeChoices}
          onPickUpgrade={handlePickPostCombatUpgrade}
        />
      )}

      {/* DEBRIEF SUMMARY MODAL */}
      {screen === 'summary' && playerFleet[0] && (
        <BattleSummaryModal
          stats={stats}
          career={career}
          upgrades={upgrades}
          flagship={playerFleet[0]}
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
