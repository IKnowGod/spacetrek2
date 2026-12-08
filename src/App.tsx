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
  BIOME_LABELS,
  drawUpgradeChoices,
  generateCampaignMap,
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
  fieldRepairFleet,
  hasStatus,
  processEndOfTurn,
  resolveMoveExecution,
} from './engine/combatEngine'
import { selectEnemyMove } from './engine/enemyAi'
import type {
  ActiveVfxEvent,
  AttackVfxType,
  BattleLogEntry,
  BattleStats,
  CampaignMap,
  CampaignNode,
  CareerRecord,
  CinematicBanner,
  ExplosionEvent2D,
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

type ShipAnimState = 'idle' | 'hit' | 'lunge' | 'evade' | 'destroyed'

// Non-overlapping staggered 2.5D isometric formation coordinates supporting up to 6 ships per side!
const PLAYER_SLOTS: Array<{ left: string; bottom: string; scale: number }> = [
  { left: '16%', bottom: '28%', scale: 1.0 }, // 0: Flagship (Center-Mid)
  { left: '3%', bottom: '56%', scale: 0.8 }, // 1: Port Capital (Upper-Left)
  { left: '33%', bottom: '6%', scale: 0.8 }, // 2: Starboard Capital (Lower-Right)
  { left: '3%', bottom: '6%', scale: 0.76 }, // 3: Reserve Capital Reinforcement (Bottom-Left)
  { left: '35%', bottom: '49%', scale: 0.7 }, // 4: Detached Corvette / Forward Wing (Upper-Right)
  { left: '18%', bottom: '69%', scale: 0.68 }, // 5: Secondary Fighter/Bomber Wing (Top-Center)
]

const ENEMY_SLOTS: Array<{ right: string; top: string; scale: number }> = [
  { right: '18%', top: '26%', scale: 1.0 }, // 0: Enemy Flagship / Boss (Center-Mid)
  { right: '35%', top: '7%', scale: 0.8 }, // 1: Upper-Left Escort
  { right: '4%', top: '54%', scale: 0.8 }, // 2: Lower-Right Escort
  { right: '4%', top: '7%', scale: 0.76 }, // 3: Upper-Right Flank
  { right: '36%', top: '52%', scale: 0.7 }, // 4: Forward Fighter/Drone Wing (Lower-Left)
  { right: '19%', top: '67%', scale: 0.68 }, // 5: Outer Wing / 6th Ship (Bottom-Center)
]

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

  // Campaign, Economy, Reserves & Cinematics
  const [campaignMap, setCampaignMap] = useState<CampaignMap>(() => generateCampaignMap(1))
  const [activeNode, setActiveNode] = useState<CampaignNode | null>(null)
  const [activeEvent, setActiveEvent] = useState<StoryEventDefinition | null>(null)
  const [starbaseShop, setStarbaseShop] = useState<UpgradeDefinition[]>([])
  const [dilithium, setDilithium] = useState(145)
  const [lastRewardDilithium, setLastRewardDilithium] = useState(0)
  const [biome, setBiome] = useState<SpaceBiomeId>('frontier')
  const [anomaly, setAnomaly] = useState<SectorAnomaly>(SECTOR_ANOMALIES.clear_space)
  const [upgrades, setUpgrades] = useState<UpgradeId[]>([])
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeDefinition[]>([])
  const [pendingBossAdvance, setPendingBossAdvance] = useState(false)

  // Cinematic & Warp Transition State
  const [warpActive, setWarpActive] = useState(false)
  const [cinematic, setCinematic] = useState<CinematicBanner | null>(null)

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
  const [enemyIntents, setEnemyIntents] = useState<Record<string, MoveDefinition | null>>({})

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

  // DOM measurement refs for pixel-exact beam/missile origins & targets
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

  const showCinematic = useCallback(
    (banner: Omit<CinematicBanner, 'id'>, durationMs = 1300, withWarpStreaks = false) => {
      const full: CinematicBanner = { ...banner, id: `${Date.now()}-${Math.random()}` }
      setCinematic(full)
      if (withWarpStreaks) setWarpActive(true)
      window.setTimeout(() => {
        setCinematic((cur) => (cur?.id === full.id ? null : cur))
        if (withWarpStreaks) setWarpActive(false)
      }, durationMs)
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
      }, 1400)
    },
    [schedule]
  )

  const triggerShake = useCallback(
    (intensity: 'light' | 'heavy') => {
      setScreenShake('none')
      requestAnimationFrame(() => setScreenShake(intensity))
      schedule(() => setScreenShake('none'), intensity === 'heavy' ? 540 : 340)
    },
    [schedule]
  )

  const triggerExplosion = useCallback(
    (shipUid: string, intensity: ExplosionEvent2D['intensity'], color = '#f97316') => {
      const ex: ExplosionEvent2D = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        shipUid,
        intensity,
        color,
        startedAt: performance.now(),
      }
      setExplosions((prev) => [...prev.slice(-18), ex])
    },
    []
  )

  const triggerShipAnim = useCallback(
    (shipUid: string, anim: ShipAnimState, durationMs = 520) => {
      setShipAnimMap((prev) => ({ ...prev, [shipUid]: 'idle' }))
      requestAnimationFrame(() => setShipAnimMap((prev) => ({ ...prev, [shipUid]: anim })))
      if (anim !== 'destroyed') {
        schedule(() => {
          setShipAnimMap((prev) => (prev[shipUid] === anim ? { ...prev, [shipUid]: 'idle' } : prev))
        }, durationMs)
      }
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
        intents[e.uid] = e.hull > 0 && target ? selectEnemyMove(e, target, enemies) : null
      }
      enemyIntentsRef.current = intents
      setEnemyIntents(intents)
    },
    []
  )

  // ================= LAUNCH BATTLE WITH WARP-IN CINEMATIC =================
  const launchCombatEncounter = useCallback(
    (params: {
      allOwnedShips: ShipBattleState[]
      enemyClasses: ShipClassId[]
      enemyScale: number
      combatBiome: SpaceBiomeId
      combatAnomaly: SectorAnomaly
      title: string
      rewardDilithium: number
    }) => {
      sessionRef.current += 1
      clearScheduledTimers()

      // First 3 owned capital ships deploy immediately; remaining ships wait in WARP RESERVES!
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
          ? 0.78
          : params.enemyClasses.length >= 3
            ? 0.86
            : params.enemyClasses.length === 2
              ? 0.92
              : 1.0

      const freshEnemyFleet = params.enemyClasses.map((cls, idx) => {
        const ship = createShipBattleState(
          cls,
          'enemy',
          idx,
          params.enemyScale * multiAdjust,
          [],
          usedEnemyNames,
          idx === 0
        )
        usedEnemyNames.push(ship.name)
        return ship
      })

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
      setShipAnimMap({})
      computeEnemyIntents(freshEnemyFleet, activeStart)

      const isBoss = freshEnemyFleet.some((e) => e.isBoss)
      soundEngine.playWarpJump(true)
      showCinematic(
        {
          kind: isBoss ? 'boss_intro' : 'warp_in',
          eyebrow: isBoss ? 'RED ALERT — SECTOR CLIMAX' : `${BIOME_LABELS[params.combatBiome].name}`,
          title: isBoss ? 'BORG ARMADA DETECTED' : params.title,
          subtitle: `${activeStart.length} Active Ships${reserveStart.length > 0 ? ` (+${reserveStart.length} Warp Reserves)` : ''} vs ${freshEnemyFleet.length} Hostiles`,
          accent: isBoss ? 'emerald' : 'cyan',
        },
        1350,
        true
      )

      setLogs([
        {
          id: `init-${Date.now()}`,
          turn: 1,
          text: `${params.title}: Control each Federation ship directly! Click any ship to switch helm, or click Warp In to summon Reserve ships.`,
          tone: isBoss ? 'alert' : 'system',
        },
      ])
      setScreen('combat')
    },
    [clearScheduledTimers, computeEnemyIntents, showCinematic]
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

    if (mode === 'campaign') {
      // Campaign starts with Flagship + 1 Escort + 1 Ship in Warp Reserve (3 ships total so player can test Direct Control & Warp-In right away!)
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
      showCinematic(
        {
          kind: 'warp_out',
          eyebrow: 'STARFLEET COMMAND ORDERS',
          title: 'TASK FORCE LAUNCHED',
          subtitle: 'Plot your warp course through Sector 1 to intercept the Borg Armada.',
          accent: 'cyan',
        },
        1150,
        true
      )
      setScreen('map')
    } else {
      // Instant 1v1 / 3v3 / 5v5 Armada Skirmish (5v5 gives you 3 active + 2 Warp Reserves vs 5 Hostiles!)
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

      launchCombatEncounter({
        allOwnedShips: owned,
        enemyClasses,
        enemyScale: 1.0,
        combatBiome: skirmishBiome,
        combatAnomaly: SECTOR_ANOMALIES.clear_space,
        title: `${skirmishSize}v${skirmishSize} Armada Skirmish`,
        rewardDilithium: 0,
      })
    }
  }, [launchCombatEncounter, mode, opponentChoice, selectedShipId, showCinematic, skirmishBiome, skirmishSize])

  // ================= WARP-IN RESERVE SHIP MID-BATTLE! =================
  const handleWarpInReserve = useCallback(
    (reserveUid: string) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      const resShip = playerReservesRef.current.find((r) => r.uid === reserveUid)
      if (!resShip) return

      const liveCapital = playerFleetRef.current.filter((s) => s.hull > 0 && !s.parentUid)
      if (liveCapital.length >= 4) return

      // Find an open capital slot (0..3)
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
      activePlayerUidRef.current = arriving.uid
      setActivePlayerUid(arriving.uid)

      soundEngine.playWarpJump(true)
      showCinematic(
        {
          kind: 'reinforcement',
          eyebrow: 'TACTICAL REINFORCEMENTS',
          title: `${arriving.name} WARPING IN!`,
          subtitle: `${arriving.className} on station — weapons armed and ready!`,
          accent: 'cyan',
        },
        1050,
        true
      )
      schedule(() => triggerExplosion(arriving.uid, 'warp_in', '#38bdf8'), 80)
      pushLog(`REINFORCEMENTS: ${arriving.name} (${arriving.className}) dropped out of warp!`, 'crit')
    },
    [phase, pushLog, schedule, screen, showCinematic, triggerExplosion]
  )

  // ================= STAR-CHART NAVIGATION =================
  const handleSelectMapNode = useCallback(
    (node: CampaignNode) => {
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

      setStats((prev) => {
        const next = { ...prev, nodesCleared: prev.nodesCleared + 1 }
        statsRef.current = next
        return next
      })

      if (node.type === 'starbase') {
        showCinematic(
          { kind: 'warp_in', eyebrow: 'DOCKING CLEARANCE GRANTED', title: node.name, accent: 'emerald' },
          900,
          true
        )
        setStarbaseShop(drawUpgradeChoices(upgradesRef.current, 3))
        setScreen('starbase')
        return
      }

      if (node.type === 'event') {
        showCinematic(
          { kind: 'warp_in', eyebrow: 'SUBSPACE SIGNAL INTERCEPTED', title: node.name, accent: 'cyan' },
          850,
          true
        )
        setActiveEvent(getStoryEventById(node.eventId))
        setScreen('event')
        return
      }

      const fullTaskForce = [...playerFleetRef.current.filter((s) => !s.parentUid), ...playerReservesRef.current]
      launchCombatEncounter({
        allOwnedShips: fullTaskForce,
        enemyClasses: node.enemyRoster ?? ['klingon_bop'],
        enemyScale: node.enemyScale ?? 1.0,
        combatBiome: node.biome,
        combatAnomaly: SECTOR_ANOMALIES[node.anomaly],
        title: node.name,
        rewardDilithium: node.rewardDilithium ?? 105,
      })
    },
    [launchCombatEncounter, showCinematic]
  )

  // ================= STORY EVENT RESOLUTION =================
  const handleResolveStoryChoice = useCallback(
    (choice: StoryChoice) => {
      soundEngine.playUpgradeInstall()
      let nextDilithium = dilithium + (choice.dilithiumDelta ?? 0)
      let combined = [...playerFleetRef.current.filter((s) => !s.parentUid), ...playerReservesRef.current]

      if (choice.hullDeltaPct) {
        combined = combined.map((s) => ({
          ...s,
          hull: Math.max(
            Math.round(s.maxHull * 0.15),
            Math.min(s.maxHull, Math.round(s.hull + s.maxHull * choice.hullDeltaPct!))
          ),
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

  // ================= STARBASE SHOP =================
  const handleRepairAtStarbase = useCallback(
    (cost: number) => {
      if (dilithium < cost) return
      soundEngine.playUpgradeInstall()
      setDilithium((d) => d - cost)
      const heal = (arr: ShipBattleState[]) =>
        arr.map((s) => ({ ...s, shields: s.maxShields, armor: s.maxArmor, hull: s.maxHull }))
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
        0.28
      )
      const repairedReserves = fieldRepairFleet(playerReservesRef.current, 0.35)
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
        showCinematic(
          {
            kind: 'warp_out',
            eyebrow: `SECTOR ${nextSec - 1} SECURED`,
            title: `WARPING TO SECTOR ${nextSec}`,
            subtitle: 'Deep Space armada scaling engaged!',
            accent: 'cyan',
          },
          1200,
          true
        )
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
    (attackerUid: string, primaryTargetUid: string, move: MoveDefinition, onDone: () => void) => {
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

      // Corvette Detach Cinematic!
      if (move.deployCraft?.isCorvetteSplit) {
        showCinematic(
          {
            kind: 'corvette_detach',
            eyebrow: 'TACTICAL SEPARATION',
            title: `${SHIP_CLASSES[move.deployCraft.craftId].name} DETACHED!`,
            subtitle: 'Now directly controllable on the battlefield!',
            accent: 'amber',
          },
          950,
          false
        )
      }

      const splashTargets =
        move.aoeSplashRatio && move.baseDamage > 0
          ? defenderFleet.filter((s) => s.hull > 0 && s.uid !== primaryDefender.uid)
          : []
      const allTargetUids = [primaryDefender.uid, ...splashTargets.map((s) => s.uid)]

      const primaryOutcome = resolveMoveExecution(attackerShip, primaryDefender, move, {
        playerUpgrades: upgradesRef.current,
        anomaly: anomalyRef.current.id,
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
      } else if (move.damageType === 'kinetic') {
        soundEngine.playTorpedoLaunch(move.vfx)
      } else {
        soundEngine.playBuff(move.vfx)
      }

      // Impact Frame!
      schedule(() => {
        let killsThisHit = 0
        let totalDmgThisHit = 0
        let critsThisHit = 0
        let breaksThisHit = 0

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

        // Handle Deployable Persistent Fighters / Bombers / Corvette Splits!
        if (move.deployCraft) {
          const targetSideFleet = isPlayerAttacker ? nextPFleet : nextEFleet
          const usedSlots = new Set(targetSideFleet.filter((s) => s.hull > 0).map((s) => s.slotIndex))
          // Prefer forward craft slots 4 & 5 first!
          const preferredSlots = [4, 5, 3, 2, 1]
          const slot = preferredSlots.find((sl) => !usedSlots.has(sl)) ?? 4
          const deployed = createDeployedCraftState(move.deployCraft.craftId, runningAttacker, slot)

          if (isPlayerAttacker) {
            nextPFleet = [...nextPFleet.filter((s) => s.hull > 0 || s.isFlagship), deployed]
          } else {
            nextEFleet = [...nextEFleet.filter((s) => s.hull > 0 || s.isFlagship), deployed]
          }
          schedule(
            () => triggerExplosion(deployed.uid, move.deployCraft?.isCorvetteSplit ? 'detach' : 'warp_in', '#38bdf8'),
            70
          )
        }

        // CRITICAL RULE #1: When ANY Fighter, Bomber, Corvette, or Drone is killed (hull <= 0),
        // set relaunch cooldown on its parent carrier & permanently REMOVE the destroyed craft after explosion!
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

        for (const [defUid, { ship: defAfter, res }] of defenderUpdates.entries()) {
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
                triggerShipAnim(defUid, 'hit', 460)
                triggerExplosion(
                  defUid,
                  res.isCrit || res.heavyImpact ? 'heavy' : 'hit',
                  move.vfx === 'borg_cutting_beam' || move.vfx === 'gravimetric_torpedo'
                    ? '#4ade80'
                    : move.damageType === 'energy'
                      ? '#38bdf8'
                      : '#f97316'
                )
              } else if (res.shieldDamage > 0) {
                triggerShipAnim(defUid, 'hit', 360)
              }

              if (res.isCrit || res.heavyImpact || res.shieldBreakTriggered) triggerShake('heavy')
              else if (res.hullDamage > 0) triggerShake('light')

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

              if (defAfter.hull <= 0) {
                killsThisHit += 1
                triggerShipAnim(defUid, 'destroyed', 1000)
                triggerExplosion(defUid, 'destroy', defAfter.faction === 'borg' ? '#4ade80' : '#f97316')
                triggerShake('heavy')
                soundEngine.playShipDestroyed()

                if (defAfter.side === 'player') {
                  nextPFleet = setParentCooldownIfCraftDied(nextPFleet, defAfter)
                } else {
                  nextEFleet = setParentCooldownIfCraftDied(nextEFleet, defAfter)
                }

                const isWing = defAfter.unitRole === 'fighter' || defAfter.unitRole === 'bomber'
                pushLog(
                  isWing
                    ? `${defAfter.name} SHOT DOWN COMPLETELY! Must be relaunched by carrier.`
                    : `${defAfter.name} destroyed in warp-core detonation!`,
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
              spawnFloating(boss.uid, 'FLANKS EXPOSED!', 'break', '+20% DAMAGE TAKEN', -28)
              pushLog(`Enemy escort screen eliminated — ${boss.name} takes +20% Flanked damage!`, 'crit')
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
          pRes.isCrit || pRes.shieldBreakTriggered ? 'crit' : isPlayerAttacker ? 'player' : 'enemy'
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

        // Auto-retarget next living enemy if current locked target died
        const curLocked = nextEFleet.find((e) => e.uid === lockedEnemyRef.current && e.hull > 0)
        if (!curLocked) {
          const nextLive = nextEFleet.find((e) => e.hull > 0)
          lockedEnemyRef.current = nextLive?.uid ?? null
          setLockedEnemyUid(nextLive?.uid ?? null)
        }
      }, timing.impactMs)

      schedule(() => {
        setActiveVfx(null)
        // Permanently prune dead fighters/bombers/corvettes/ships from the active battlefield after explosion!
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
      }, timing.totalMs + 140)
    },
    [finishCombat, flashShield, pushLog, schedule, showCinematic, spawnFloating, triggerExplosion, triggerShake, triggerShipAnim]
  )

  // ================= END OF TURN TICK =================
  const concludeRound = useCallback(() => {
    const opts = { playerUpgrades: upgradesRef.current, anomaly: anomalyRef.current.id }

    const nextP = playerFleetRef.current
      .filter((s) => s.hull > 0 || s.isFlagship)
      .map((s) => {
        if (s.hull <= 0) return s
        const r = processEndOfTurn(s, opts)
        if (r.hullNaniteHeal > 0) spawnFloating(s.uid, `+${r.hullNaniteHeal}`, 'heal', 'NANITE', -20)
        if (r.burnDamage > 0) spawnFloating(s.uid, `-${r.burnDamage}`, 'debuff', 'BURN')
        return r.ship
      })

    const nextE = enemyFleetRef.current
      .filter((s) => s.hull > 0 || s.isFlagship)
      .map((s) => {
        if (s.hull <= 0) return s
        const r = processEndOfTurn(s, opts)
        if (r.burnDamage > 0) {
          spawnFloating(s.uid, `-${r.burnDamage}`, 'debuff', 'BURN')
          if (r.ship.hull <= 0) {
            triggerShipAnim(s.uid, 'destroyed', 900)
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
    if (!nextP.some((p) => p.hull > 0)) {
      finishCombat('enemy')
      return
    }

    // Select first ready player ship for the new turn
    const firstReady = nextP.find((p) => p.hull > 0)
    if (firstReady) {
      activePlayerUidRef.current = firstReady.uid
      setActivePlayerUid(firstReady.uid)
    }

    computeEnemyIntents(nextE, nextP)
    const nextTurn = turnRef.current + 1
    turnRef.current = nextTurn
    setTurn(nextTurn)
    setStats((prev) => ({ ...prev, turns: prev.turns + 1 }))
    setPhase('player_input')
  }, [computeEnemyIntents, finishCombat, spawnFloating, triggerExplosion, triggerShipAnim])

  // ================= ENEMY ARMADA TURN =================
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

      // Enemies actively target Fighters/Bombers/Corvettes/Escorts as well as Flagship!
      const nonFlagship = livePlayers.filter((p) => !p.isFlagship)
      const targetPlayer =
        nonFlagship.length > 0 && Math.random() < 0.45
          ? nonFlagship[Math.floor(Math.random() * nonFlagship.length)]
          : livePlayers[0]

      const planned = enemyIntentsRef.current[enemyUid]
      const chosen =
        planned && canUseMove(enemyShip, planned, [], enemyFleetRef.current)
          ? planned
          : selectEnemyMove(enemyShip, targetPlayer, enemyFleetRef.current)

      if (!chosen) {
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
      executeSingleShipAction(enemyUid, targetPlayer.uid, chosen, () => {
        schedule(() => stepEnemy(idx + 1), 130)
      })
    }

    schedule(() => stepEnemy(0), 300)
  }, [concludeRound, executeSingleShipAction, finishCombat, schedule, spawnFloating])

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
      executeSingleShipAction(activeShip.uid, targetEnemy.uid, move, () => {
        advanceAfterPlayerShipActed()
      })
    },
    [advanceAfterPlayerShipActed, executeSingleShipAction, phase, screen]
  )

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

  // Keyboard bindings: 1-4 moves, 5/Space Ultimate, Q/W/E Stance, A/D switch controlled ship, Tab switch enemy target, M Mute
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
  }, [handleChangeStance, handlePlayerSelectMove, handleSelectActivePlayerShip, handleSelectEnemy, handleToggleMute, phase, screen])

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

      {/* Widescreen Star Trek Cinematics Overlay */}
      <CinematicOverlay banner={cinematic} />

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
              </div>

              {/* Right: Locked Enemy Ship HUD + Desktop Target Chips */}
              <div className="flex min-w-0 flex-col items-end gap-1 sm:w-[335px]">
                <ShipHud
                  ship={lockedEnemy}
                  align="right"
                  isActiveTurn={phase === 'enemy_thinking' || phase === 'enemy_animating'}
                />
                {enemyFleet.filter((e) => e.hull > 0).length > 1 && (
                  <div className="hidden sm:flex flex-wrap justify-end gap-1">
                    {enemyFleet
                      .filter((e) => e.hull > 0)
                      .map((en) => {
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
                    .map((en) => {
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
                getShipCenter={getShipCenter}
              />

              {/* ENEMY ARMADA (Up to 6 Ships — Top-Right Isometric Quadrant) */}
              {(() => {
                const liveEnemies = enemyFleet.filter((e) => e.hull > 0).length
                const enemyCrowdScale = liveEnemies >= 4 ? 0.72 : liveEnemies >= 2 ? 0.86 : 1.0
                return enemyFleet.map((en) => {
                  if (en.hull <= 0 && shipAnimMap[en.uid] !== 'destroyed') return null
                  const slot = ENEMY_SLOTS[en.slotIndex % ENEMY_SLOTS.length]
                  const isLocked = en.uid === lockedEnemy.uid
                  const intent = enemyIntents[en.uid]
                  const effScale = slot.scale * enemyCrowdScale
                  const sizePx = Math.round(255 * effScale)

                  return (
                    <div
                      key={en.uid}
                      ref={(el) => {
                        if (el) shipDomRefs.current.set(en.uid, el)
                        else shipDomRefs.current.delete(en.uid)
                      }}
                      onClick={() => en.hull > 0 && handleSelectEnemy(en.uid)}
                      style={{
                        right: slot.right,
                        top: slot.top,
                        width: `clamp(${Math.round(sizePx * 0.42)}px, ${Math.round(20 * effScale)}vw, ${sizePx}px)`,
                        zIndex: isLocked ? 22 : 12 + (en.slotIndex % 6),
                      }}
                      className={`absolute aspect-[420/280] transition-all duration-300 ${
                        en.hull > 0 ? 'cursor-pointer hover:brightness-110' : 'pointer-events-none'
                      }`}
                    >
                      {/* Telegraphed Enemy Intent Badge (always shown on desktop; on mobile shown for locked target) */}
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

                      <div className={`relative h-full w-full ${shipAnimMap[en.uid] === 'destroyed' ? '' : 'animate-ship-bob-enemy'}`}>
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

                      {/* Compact HP/Shield Bar Under Each Enemy Unit */}
                      {en.hull > 0 && (
                        <div
                          className={`pointer-events-none absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 w-[78px] sm:w-24 rounded bg-slate-950/90 px-1.5 py-0.5 border ${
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

              {/* PLAYER ACTIVE TASK FORCE (Up to 6 Controllable Ships, Corvettes & Squadrons — Bottom-Left Quadrant) */}
              {(() => {
                const livePlayers = playerFleet.filter((p) => p.hull > 0).length
                const playerCrowdScale = livePlayers >= 4 ? 0.72 : livePlayers >= 2 ? 0.86 : 1.0
                return playerFleet.map((p) => {
                  if (p.hull <= 0 && shipAnimMap[p.uid] !== 'destroyed') return null
                  const slot = PLAYER_SLOTS[p.slotIndex % PLAYER_SLOTS.length]
                  const isSelected = p.uid === activePlayerShip.uid
                  const effScale = slot.scale * playerCrowdScale
                  const sizePx = Math.round(268 * effScale)

                  return (
                    <div
                      key={p.uid}
                      ref={(el) => {
                        if (el) shipDomRefs.current.set(p.uid, el)
                        else shipDomRefs.current.delete(p.uid)
                      }}
                      onClick={() => p.hull > 0 && handleSelectActivePlayerShip(p.uid)}
                      style={{
                        left: slot.left,
                        bottom: slot.bottom,
                        width: `clamp(${Math.round(sizePx * 0.42)}px, ${Math.round(21 * effScale)}vw, ${sizePx}px)`,
                        zIndex: isSelected ? 22 : 12 + (p.slotIndex % 6),
                      }}
                      className={`absolute aspect-[420/280] transition-all duration-300 ${
                        p.hull > 0 ? 'cursor-pointer hover:brightness-110' : 'pointer-events-none'
                      }`}
                    >
                      {/* Direct Helm Control Status Tag (always shown on desktop; on mobile shown for active helm) */}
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

                      <div className={`relative h-full w-full ${shipAnimMap[p.uid] === 'destroyed' ? '' : 'animate-ship-bob-player'}`}>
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

                      {/* Mini Bar for each Federation ship */}
                      {p.hull > 0 && playerFleet.length > 1 && (
                        <div
                          className={`pointer-events-none absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 w-[78px] sm:w-24 rounded bg-slate-950/90 px-1.5 py-0.5 border ${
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
                        </div>
                      )}

                      <FloatingCombatText items={floatingTexts} shipUid={p.uid} />
                    </div>
                  )
                })
              })()}
            </main>

            {/* BOTTOM COMMAND DECK (Direct Per-Ship Helm Control + Reserve Warp-In!) */}
            <CommandDeck
              activeShip={activePlayerShip}
              playerFleet={playerFleet}
              playerReserves={playerReserves}
              moves={activeClassDef.moves}
              ultimate={activeClassDef.ultimate}
              upgrades={upgrades}
              disabled={phase !== 'player_input' || screen !== 'combat'}
              logs={logs}
              onSelectShip={handleSelectActivePlayerShip}
              onSelectMove={handlePlayerSelectMove}
              onChangeStance={handleChangeStance}
              onWarpInReserve={handleWarpInReserve}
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
