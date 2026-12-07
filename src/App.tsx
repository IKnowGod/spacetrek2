import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertOctagon, ArrowLeft, Flame, Shield, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react'
import { soundEngine } from './audio/soundEngine'
import { BattleSummaryModal } from './components/BattleSummaryModal'
import { BattlefieldCanvas } from './components/BattlefieldCanvas'
import { CombatEffectsCanvas } from './components/CombatEffectsCanvas'
import { CommandDeck } from './components/CommandDeck'
import { FloatingCombatText } from './components/FloatingCombatText'
import { ShieldBubble } from './components/ShieldBubble'
import { ShipHud } from './components/ShipHud'
import { ShipSelectOverlay } from './components/ShipSelectOverlay'
import { StarshipSvg } from './components/StarshipSvg'
import { UpgradeDraftModal } from './components/UpgradeDraftModal'
import {
  drawUpgradeChoices,
  generateSectorEncounter,
  loadCareerRecord,
  saveCareerRecord,
  SECTOR_ANOMALIES,
} from './data/roguelite'
import type { SectorEncounter } from './data/roguelite'
import { ALL_OPPONENT_LIST, SHIP_CLASSES, STATUS_METADATA } from './data/ships'
import {
  canUseMove,
  createShipBattleState,
  hasStatus,
  prepareShipForNextSector,
  processEndOfTurn,
  resolveMoveExecution,
} from './engine/combatEngine'
import { selectEnemyMove } from './engine/enemyAi'
import type {
  ActiveVfxEvent,
  AttackVfxType,
  BattleLogEntry,
  BattleStats,
  CareerRecord,
  FloatingTextItem,
  GameMode,
  GameScreen,
  MoveDefinition,
  PlayerShipClassId,
  PowerStance,
  SectorAnomaly,
  ShipBattleState,
  ShipClassId,
  TurnPhase,
  UpgradeDefinition,
  UpgradeId,
} from './types/game'

type ShipAnimState = 'idle' | 'hit' | 'lunge' | 'evade' | 'destroyed'

function pickRandomSkirmishOpponent(excludeId: PlayerShipClassId): ShipClassId {
  const pool = ALL_OPPONENT_LIST.filter((s) => s.id !== excludeId)
  const chosen = pool[Math.floor(Math.random() * pool.length)]
  return chosen ? chosen.id : 'klingon_bop'
}

function getVfxTiming(vfx: AttackVfxType): { impactMs: number; totalMs: number } {
  switch (vfx) {
    case 'ult_alpha_overload':
    case 'ult_picard_maneuver':
    case 'ult_omega_barrage':
    case 'ult_temporal_rift':
    case 'ult_wing_scramble':
    case 'ult_trivector_warp':
      return { impactMs: 620, totalMs: 1220 }
    case 'tricobalt_torpedo':
    case 'transphasic_torpedo':
    case 'plasma_torpedo':
      return { impactMs: 600, totalMs: 1060 }
    case 'photon_torpedo':
    case 'quantum_torpedo':
    case 'micro_torpedo_swarm':
      return { impactMs: 500, totalMs: 1000 }
    case 'fighter_strike':
      return { impactMs: 460, totalMs: 1060 }
    case 'multi_vector_assault':
      return { impactMs: 560, totalMs: 1060 }
    case 'pulse_phaser':
    case 'disruptor_bolts':
      return { impactMs: 360, totalMs: 900 }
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
      return { impactMs: 340, totalMs: 920 }
    case 'sensor_lock':
      return { impactMs: 320, totalMs: 760 }
    default:
      return { impactMs: 240, totalMs: 700 }
  }
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('select')
  const [mode, setMode] = useState<GameMode>('gauntlet')
  const [selectedShipId, setSelectedShipId] = useState<PlayerShipClassId>('sovereign')
  const [opponentChoice, setOpponentChoice] = useState<ShipClassId | 'random'>('random')
  const [muted, setMuted] = useState(false)
  const [career, setCareer] = useState<CareerRecord>(() => loadCareerRecord())

  const [sector, setSector] = useState(1)
  const [anomaly, setAnomaly] = useState<SectorAnomaly>(SECTOR_ANOMALIES.clear_space)
  const [upgrades, setUpgrades] = useState<UpgradeId[]>([])
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeDefinition[]>([])
  const [nextEncounter, setNextEncounter] = useState<SectorEncounter | null>(null)

  const [player, setPlayer] = useState<ShipBattleState>(() =>
    createShipBattleState('sovereign', 'player')
  )
  const [enemy, setEnemy] = useState<ShipBattleState>(() =>
    createShipBattleState('klingon_bop', 'enemy')
  )
  const [enemyIntent, setEnemyIntent] = useState<MoveDefinition | null>(null)

  const [turn, setTurn] = useState(1)
  const [phase, setPhase] = useState<TurnPhase>('player_input')
  const [logs, setLogs] = useState<BattleLogEntry[]>([])
  const [floatingTexts, setFloatingTexts] = useState<FloatingTextItem[]>([])
  const [activeVfx, setActiveVfx] = useState<ActiveVfxEvent | null>(null)
  const [destroyTarget, setDestroyTarget] = useState<'player' | 'enemy' | null>(null)

  const [playerAnim, setPlayerAnim] = useState<ShipAnimState>('idle')
  const [enemyAnim, setEnemyAnim] = useState<ShipAnimState>('idle')
  const [playerShieldHit, setPlayerShieldHit] = useState(0)
  const [enemyShieldHit, setEnemyShieldHit] = useState(0)
  const [screenShake, setScreenShake] = useState<'none' | 'light' | 'heavy'>('none')
  const [parallax, setParallax] = useState({ x: 0, y: 0 })

  const [stats, setStats] = useState<BattleStats>({
    mode: 'gauntlet',
    sector: 1,
    shipsDefeated: 0,
    turns: 1,
    playerDamageDealt: 0,
    playerDamageTaken: 0,
    playerCrits: 0,
    playerHighestHit: 0,
    shieldBreaks: 0,
    ultimatesFired: 0,
    score: 0,
    winner: null,
  })

  // Refs for fresh state inside async combat choreography
  const stageRef = useRef<HTMLDivElement | null>(null)
  const playerShipRef = useRef<HTMLDivElement | null>(null)
  const enemyShipRef = useRef<HTMLDivElement | null>(null)

  const playerRef = useRef(player)
  const enemyRef = useRef(enemy)
  const enemyIntentRef = useRef<MoveDefinition | null>(enemyIntent)
  const upgradesRef = useRef<UpgradeId[]>(upgrades)
  const anomalyRef = useRef<SectorAnomaly>(anomaly)
  const modeRef = useRef<GameMode>(mode)
  const sectorRef = useRef<number>(sector)
  const statsRef = useRef<BattleStats>(stats)
  const turnRef = useRef(turn)
  const sessionRef = useRef(0)
  const timersRef = useRef<number[]>([])
  const lowHullAlertedRef = useRef({ player: false, enemy: false })

  useEffect(() => {
    playerRef.current = player
  }, [player])
  useEffect(() => {
    enemyRef.current = enemy
  }, [enemy])
  useEffect(() => {
    enemyIntentRef.current = enemyIntent
  }, [enemyIntent])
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
    sectorRef.current = sector
  }, [sector])
  useEffect(() => {
    statsRef.current = stats
  }, [stats])
  useEffect(() => {
    turnRef.current = turn
  }, [turn])

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
  }, [])

  const schedule = useCallback((fn: () => void, ms: number) => {
    const expectedSession = sessionRef.current
    const id = window.setTimeout(() => {
      if (sessionRef.current !== expectedSession) return
      fn()
    }, ms)
    timersRef.current.push(id)
    return id
  }, [])

  useEffect(() => {
    return () => clearScheduledTimers()
  }, [clearScheduledTimers])

  const getShipCenter = useCallback((side: 'player' | 'enemy') => {
    const stage = stageRef.current
    const el = side === 'player' ? playerShipRef.current : enemyShipRef.current
    if (!stage || !el) {
      return side === 'player' ? { x: 240, y: 380 } : { x: 720, y: 180 }
    }
    const stageRect = stage.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    return {
      x: rect.left - stageRect.left + rect.width * 0.5,
      y: rect.top - stageRect.top + rect.height * 0.48,
    }
  }, [])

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
      side: 'player' | 'enemy',
      text: string,
      tone: FloatingTextItem['tone'],
      subtext?: string,
      offsetY = 0
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const offsetX = Math.round((Math.random() - 0.5) * 44)
      setFloatingTexts((prev) => [...prev, { id, side, text, subtext, tone, offsetX, offsetY }])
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
      schedule(() => setScreenShake('none'), intensity === 'heavy' ? 540 : 340)
    },
    [schedule]
  )

  const triggerShipAnim = useCallback(
    (side: 'player' | 'enemy', anim: ShipAnimState, durationMs = 540) => {
      const setter = side === 'player' ? setPlayerAnim : setEnemyAnim
      setter('idle')
      requestAnimationFrame(() => setter(anim))
      if (anim !== 'destroyed') {
        schedule(() => {
          setter((cur) => (cur === anim ? 'idle' : cur))
        }, durationMs)
      }
    },
    [schedule]
  )

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute()
    setMuted(nextMuted)
    if (!nextMuted) soundEngine.playUiClick(920)
  }, [])

  const handleChangeStance = useCallback(
    (stance: PowerStance) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      if (playerRef.current.stance === stance) return
      soundEngine.playPowerShift(stance)
      const updated: ShipBattleState = { ...playerRef.current, stance }
      playerRef.current = updated
      setPlayer(updated)
    },
    [phase, screen]
  )

  const recordCareerOutcome = useCallback(
    (wonFight: boolean, defeatedBoss: boolean, finalScore: number, reachedSector: number) => {
      setCareer((prev) => {
        const nextStreak = wonFight ? prev.currentStreak + 1 : 0
        const updated: CareerRecord = {
          totalWins: prev.totalWins + (wonFight ? 1 : 0),
          bossesDefeated: prev.bossesDefeated + (defeatedBoss ? 1 : 0),
          bestSector: Math.max(prev.bestSector, reachedSector),
          bestScore: Math.max(prev.bestScore, finalScore),
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          totalRuns: prev.totalRuns + (wonFight ? 0 : 1),
        }
        saveCareerRecord(updated)
        return updated
      })
    },
    []
  )

  const launchSectorBattle = useCallback(
    (
      nextPlayer: ShipBattleState,
      encounter: SectorEncounter,
      currentUpgrades: UpgradeId[],
      resetRunStats: boolean,
      runMode: GameMode
    ) => {
      sessionRef.current += 1
      clearScheduledTimers()

      const nextEnemy = createShipBattleState(
        encounter.enemyClassId,
        'enemy',
        encounter.scaleFactor
      )
      const firstIntent = selectEnemyMove(nextEnemy, nextPlayer)

      playerRef.current = nextPlayer
      enemyRef.current = nextEnemy
      enemyIntentRef.current = firstIntent
      anomalyRef.current = encounter.anomaly
      sectorRef.current = encounter.sector
      turnRef.current = 1
      lowHullAlertedRef.current = { player: false, enemy: false }

      setPlayer(nextPlayer)
      setEnemy(nextEnemy)
      setEnemyIntent(firstIntent)
      setAnomaly(encounter.anomaly)
      setSector(encounter.sector)
      setTurn(1)
      setPhase('player_input')
      setActiveVfx(null)
      setDestroyTarget(null)
      setFloatingTexts([])
      setPlayerAnim('idle')
      setEnemyAnim('idle')
      setPlayerShieldHit(0)
      setEnemyShieldHit(0)
      setScreenShake('none')

      if (resetRunStats) {
        const freshStats: BattleStats = {
          mode: runMode,
          sector: encounter.sector,
          shipsDefeated: 0,
          turns: 1,
          playerDamageDealt: 0,
          playerDamageTaken: 0,
          playerCrits: 0,
          playerHighestHit: 0,
          shieldBreaks: 0,
          ultimatesFired: 0,
          score: 0,
          winner: null,
        }
        statsRef.current = freshStats
        setStats(freshStats)
      } else {
        setStats((prev) => {
          const updated = { ...prev, sector: encounter.sector }
          statsRef.current = updated
          return updated
        })
      }

      const anomalyNote =
        encounter.anomaly.id !== 'clear_space'
          ? ` Anomaly: ${encounter.anomaly.name} (${encounter.anomaly.shortRule}).`
          : ''
      setLogs([
        {
          id: `init-${Date.now()}`,
          turn: 1,
          text: `${nextEnemy.isBoss ? 'RED ALERT — BORG BOSS! ' : ''}${encounter.sectorName}: ${nextPlayer.name} vs ${nextEnemy.name}.${anomalyNote}`,
          tone: nextEnemy.isBoss ? 'alert' : 'system',
        },
      ])
      setUpgrades(currentUpgrades)
      upgradesRef.current = currentUpgrades
      setScreen('combat')
    },
    [clearScheduledTimers]
  )

  const startNewRun = useCallback(
    (shipId: PlayerShipClassId, runMode: GameMode, oppChoice: ShipClassId | 'random') => {
      soundEngine.playUiClick(1040)
      modeRef.current = runMode
      setMode(runMode)

      const freshPlayer = createShipBattleState(shipId, 'player', 1, [])

      if (runMode === 'gauntlet') {
        const enc1 = generateSectorEncounter(1)
        launchSectorBattle(freshPlayer, enc1, [], true, 'gauntlet')
      } else {
        const oppId = oppChoice === 'random' ? pickRandomSkirmishOpponent(shipId) : oppChoice
        const skirmishEncounter: SectorEncounter = {
          sector: 1,
          enemyClassId: oppId,
          anomaly: SECTOR_ANOMALIES.clear_space,
          scaleFactor: 1,
          sectorName: 'Tactical Skirmish Arena',
        }
        launchSectorBattle(freshPlayer, skirmishEncounter, [], true, 'skirmish')
      }
    },
    [launchSectorBattle]
  )

  const handlePickUpgrade = useCallback(
    (upgradeId: UpgradeId) => {
      if (!nextEncounter) return
      soundEngine.playUpgradeInstall()
      const updatedUpgrades = [...upgradesRef.current, upgradeId]
      const refittedPlayer = prepareShipForNextSector(
        playerRef.current,
        upgradeId,
        updatedUpgrades
      )
      setNextEncounter(null)
      setUpgradeChoices([])
      launchSectorBattle(refittedPlayer, nextEncounter, updatedUpgrades, false, 'gauntlet')
    },
    [launchSectorBattle, nextEncounter]
  )

  const finishBattle = useCallback(
    (winner: 'player' | 'enemy') => {
      const loser = winner === 'player' ? 'enemy' : 'player'
      setPhase('game_over')
      setEnemyIntent(null)
      setDestroyTarget(loser)
      triggerShipAnim(loser, 'destroyed', 1400)
      triggerShake('heavy')
      soundEngine.playShipDestroyed()

      const wasBoss = Boolean(enemyRef.current.isBoss)
      const currentSector = sectorRef.current
      const currentMode = modeRef.current

      pushLog(
        winner === 'player'
          ? `${enemyRef.current.name} warp core breached — hostile vessel destroyed!`
          : `${playerRef.current.name} hull integrity failed — abandon ship!`,
        'alert'
      )

      const bonusPoints =
        winner === 'player'
          ? (wasBoss ? 1200 : 450) + currentSector * 150 + statsRef.current.shieldBreaks * 60
          : 0
      const updatedStats: BattleStats = {
        ...statsRef.current,
        shipsDefeated: statsRef.current.shipsDefeated + (winner === 'player' ? 1 : 0),
        score: statsRef.current.score + bonusPoints + Math.round(statsRef.current.playerDamageDealt * 0.2),
        winner,
      }
      statsRef.current = updatedStats
      setStats(updatedStats)

      recordCareerOutcome(winner === 'player', winner === 'player' && wasBoss, updatedStats.score, currentSector)

      schedule(() => {
        if (winner === 'player') {
          soundEngine.playVictory()
          if (currentMode === 'gauntlet') {
            // Open Roguelite Tech Upgrade Draft for the next Sector!
            const upcoming = generateSectorEncounter(currentSector + 1)
            setNextEncounter(upcoming)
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
    [pushLog, recordCareerOutcome, schedule, triggerShake, triggerShipAnim]
  )

  const checkLowHullAlert = useCallback(
    (ship: ShipBattleState) => {
      if (ship.hull <= 0) return
      const ratio = ship.hull / ship.maxHull
      if (ratio <= 0.25 && !lowHullAlertedRef.current[ship.side]) {
        lowHullAlertedRef.current[ship.side] = true
        soundEngine.playLowHullAlert()
        pushLog(`WARNING: ${ship.name} hull integrity below 25%!`, 'alert')
      }
    },
    [pushLog]
  )

  const concludeRound = useCallback(() => {
    const opts = { playerUpgrades: upgradesRef.current, anomaly: anomalyRef.current.id }
    const pRes = processEndOfTurn(playerRef.current, opts)
    const eRes = processEndOfTurn(enemyRef.current, opts)

    playerRef.current = pRes.ship
    enemyRef.current = eRes.ship
    setPlayer(pRes.ship)
    setEnemy(eRes.ship)

    if (pRes.hullNaniteHeal > 0) {
      spawnFloating('player', `+${pRes.hullNaniteHeal}`, 'heal', 'NANITE REPAIR', -26)
    }
    if (pRes.burnDamage > 0) {
      spawnFloating('player', `-${pRes.burnDamage} BURN`, 'debuff', 'PLASMA FIRE')
      pushLog(`${pRes.ship.name} suffered ${pRes.burnDamage} Plasma Burn damage.`, 'alert')
      checkLowHullAlert(pRes.ship)
    }
    if (eRes.burnDamage > 0) {
      spawnFloating('enemy', `-${eRes.burnDamage} BURN`, 'debuff', 'PLASMA FIRE')
      pushLog(`${eRes.ship.name} suffered ${eRes.burnDamage} Plasma Burn damage.`, 'player')
      setStats((prev) => ({
        ...prev,
        playerDamageDealt: prev.playerDamageDealt + eRes.burnDamage,
      }))
      checkLowHullAlert(eRes.ship)
    }
    if (pRes.ionDrain > 0 || eRes.ionDrain > 0) {
      pushLog(`Ion Storm arcs drained 18 Shields from both vessels.`, 'system')
    }

    if (eRes.ship.hull <= 0) {
      finishBattle('player')
      return
    }
    if (pRes.ship.hull <= 0) {
      finishBattle('enemy')
      return
    }

    // Pre-calculate Enemy's Telegraphed Intent for the upcoming turn!
    const nextIntent = selectEnemyMove(eRes.ship, pRes.ship)
    enemyIntentRef.current = nextIntent
    setEnemyIntent(nextIntent)

    const nextTurn = turnRef.current + 1
    turnRef.current = nextTurn
    setTurn(nextTurn)
    setStats((prev) => ({ ...prev, turns: prev.turns + 1 }))
    setPhase('player_input')
  }, [checkLowHullAlert, finishBattle, pushLog, spawnFloating])

  const executeAction = useCallback(
    (attackerSide: 'player' | 'enemy', move: MoveDefinition, onComplete: () => void) => {
      const targetSide: 'player' | 'enemy' = attackerSide === 'player' ? 'enemy' : 'player'
      const currentAttacker = attackerSide === 'player' ? playerRef.current : enemyRef.current
      const currentDefender = targetSide === 'player' ? playerRef.current : enemyRef.current

      const { attacker: nextAttacker, defender: nextDefender, resolution } = resolveMoveExecution(
        currentAttacker,
        currentDefender,
        move,
        {
          playerUpgrades: upgradesRef.current,
          anomaly: anomalyRef.current.id,
        }
      )

      const timing = getVfxTiming(move.vfx)

      setActiveVfx({
        id: `${Date.now()}-${Math.random()}`,
        vfx: move.vfx,
        attacker: attackerSide,
        target: targetSide,
        hit: resolution.hit,
        isCrit: resolution.isCrit,
        shieldHit: resolution.shieldDamage > 0,
        hullHit: resolution.hullDamage > 0 || resolution.armorDamage > 0,
        startedAt: performance.now(),
        durationMs: timing.totalMs,
      })

      if (move.vfx === 'cloak_roll') {
        triggerShipAnim(attackerSide, 'evade', 560)
      } else if (move.baseDamage > 0) {
        triggerShipAnim(attackerSide, 'lunge', 440)
      }

      // Play audio SFX
      if (move.isUltimate) {
        soundEngine.playUltimate()
        if (move.damageType === 'energy') soundEngine.playPhaser(move.vfx)
        else soundEngine.playTorpedoLaunch(move.vfx, 0.12)
      } else if (move.damageType === 'energy') {
        soundEngine.playPhaser(move.vfx)
      } else if (move.damageType === 'kinetic') {
        soundEngine.playTorpedoLaunch(move.vfx)
      } else {
        soundEngine.playBuff(move.vfx)
      }

      // Apply resolved impact effects
      schedule(() => {
        if (attackerSide === 'player') {
          playerRef.current = nextAttacker
          enemyRef.current = nextDefender
          setPlayer(nextAttacker)
          setEnemy(nextDefender)
          setStats((prev) => {
            const updated: BattleStats = {
              ...prev,
              playerDamageDealt: prev.playerDamageDealt + resolution.totalDamage,
              playerCrits: prev.playerCrits + (resolution.isCrit ? 1 : 0),
              playerHighestHit: Math.max(prev.playerHighestHit, resolution.totalDamage),
              shieldBreaks: prev.shieldBreaks + (resolution.shieldBreakTriggered ? 1 : 0),
              ultimatesFired: prev.ultimatesFired + (move.isUltimate ? 1 : 0),
            }
            statsRef.current = updated
            return updated
          })
        } else {
          enemyRef.current = nextAttacker
          playerRef.current = nextDefender
          setEnemy(nextAttacker)
          setPlayer(nextDefender)
          if (resolution.totalDamage > 0 || resolution.reflectedDamage > 0) {
            setStats((prev) => {
              const updated: BattleStats = {
                ...prev,
                playerDamageTaken: prev.playerDamageTaken + resolution.totalDamage,
                playerDamageDealt: prev.playerDamageDealt + resolution.reflectedDamage,
              }
              statsRef.current = updated
              return updated
            })
          }
        }

        if (move.baseDamage > 0 || (move.targetStatuses && move.targetStatuses.length > 0)) {
          if (!resolution.hit) {
            soundEngine.playMiss()
            triggerShipAnim(targetSide, 'evade', 520)
            spawnFloating(
              targetSide,
              'EVADED',
              'miss',
              targetSide === 'player' && upgradesRef.current.includes('impulse_overhaul')
                ? '+20⚡ +25% ULT'
                : 'MISS'
            )
          } else {
            if (resolution.shieldBreakTriggered) {
              soundEngine.playShieldBreak()
            } else if (resolution.shieldDamage > 0) {
              soundEngine.playShieldImpact()
            }

            if (resolution.shieldDamage > 0) {
              if (targetSide === 'player') setPlayerShieldHit((c) => c + 1)
              else setEnemyShieldHit((c) => c + 1)
            }
            if (resolution.armorDamage > 0 || resolution.hullDamage > 0) {
              soundEngine.playHullImpact(resolution.isCrit, resolution.heavyImpact)
              triggerShipAnim(targetSide, 'hit', 480)
            } else if (resolution.shieldDamage > 0) {
              triggerShipAnim(targetSide, 'hit', 360)
            }

            if (resolution.isCrit || resolution.heavyImpact || resolution.shieldBreakTriggered) {
              triggerShake('heavy')
            } else if (resolution.hullDamage > 0) {
              triggerShake('light')
            }

            let yStack = -20
            if (resolution.shieldBreakTriggered) {
              spawnFloating(
                targetSide,
                'SHIELD BREAK!',
                'break',
                resolution.shieldBreakBonusDmg > 0
                  ? `STAGGERED • +${resolution.shieldBreakBonusDmg} SHOCKWAVE`
                  : 'STAGGERED -35% DMG',
                yStack - 22
              )
            }
            if (resolution.isCrit) {
              spawnFloating(targetSide, 'CRITICAL HIT!', 'crit', undefined, yStack)
              yStack += 24
            }
            if (resolution.shieldDamage > 0) {
              spawnFloating(targetSide, `-${resolution.shieldDamage}`, 'shield', 'SHIELDS', yStack)
              yStack += 22
            }
            if (resolution.armorDamage > 0) {
              spawnFloating(targetSide, `-${resolution.armorDamage}`, 'armor', 'ARMOR', yStack)
              yStack += 22
            }
            if (resolution.hullDamage > 0) {
              spawnFloating(targetSide, `-${resolution.hullDamage}`, 'hull', 'HULL DAMAGE', yStack)
              yStack += 22
            }
            if (resolution.reactorDrained > 0) {
              spawnFloating(targetSide, `-${resolution.reactorDrained}⚡`, 'debuff', 'SIPHONED', yStack)
              yStack += 20
            }
            if (resolution.reflectedDamage > 0) {
              spawnFloating(
                attackerSide,
                `-${resolution.reflectedDamage}`,
                'shield',
                'SHIELD REFLECT',
                -18
              )
            }

            checkLowHullAlert(nextDefender)
            if (resolution.reflectedDamage > 0) checkLowHullAlert(nextAttacker)
          }
        }

        let selfY = -12
        if (resolution.shieldRestored > 0) {
          spawnFloating(attackerSide, `+${resolution.shieldRestored}`, 'shield', 'SHIELDS', selfY)
          selfY += 22
        }
        if (resolution.armorRestored > 0) {
          spawnFloating(attackerSide, `+${resolution.armorRestored}`, 'armor', 'ARMOR', selfY)
          selfY += 22
        }
        if (resolution.hullRestored > 0) {
          spawnFloating(attackerSide, `+${resolution.hullRestored}`, 'heal', 'HULL', selfY)
          selfY += 22
        }
        if (resolution.reactorRestored > 0) {
          spawnFloating(attackerSide, `+${resolution.reactorRestored}⚡`, 'status', 'REACTOR', selfY)
          selfY += 22
        }
        if (resolution.appliedSelfStatuses.length > 0) {
          const label = STATUS_METADATA[resolution.appliedSelfStatuses[0]].shortLabel
          spawnFloating(attackerSide, label, 'status', undefined, selfY)
        }

        pushLog(
          resolution.summaryLine,
          resolution.isCrit || resolution.shieldBreakTriggered
            ? 'crit'
            : attackerSide === 'player'
              ? 'player'
              : 'enemy'
        )
      }, timing.impactMs)

      schedule(() => {
        setActiveVfx(null)
        if (nextDefender.hull <= 0) {
          finishBattle(attackerSide)
          return
        }
        if (nextAttacker.hull <= 0) {
          finishBattle(targetSide)
          return
        }
        onComplete()
      }, timing.totalMs + 90)
    },
    [checkLowHullAlert, finishBattle, pushLog, schedule, spawnFloating, triggerShake, triggerShipAnim]
  )

  const runEnemyTurn = useCallback(() => {
    setPhase('enemy_thinking')
    schedule(() => {
      // Execute the telegraphed intent if still affordable (e.g. player didn't siphon their reactor!), else pick fallback
      const telegraphed = enemyIntentRef.current
      const chosen =
        telegraphed && canUseMove(enemyRef.current, telegraphed)
          ? telegraphed
          : selectEnemyMove(enemyRef.current, playerRef.current)

      if (!chosen) {
        const boosted: ShipBattleState = {
          ...enemyRef.current,
          reactor: Math.min(enemyRef.current.maxReactor, enemyRef.current.reactor + 30),
        }
        enemyRef.current = boosted
        setEnemy(boosted)
        soundEngine.playBuff('countermeasures')
        spawnFloating('enemy', '+30⚡', 'status', 'AUXILIARY POWER')
        pushLog(`${boosted.name} diverted auxiliary power (+30 Reactor).`, 'enemy')
        schedule(() => concludeRound(), 520)
        return
      }
      setPhase('enemy_animating')
      executeAction('enemy', chosen, () => {
        concludeRound()
      })
    }, 420)
  }, [concludeRound, executeAction, pushLog, schedule, spawnFloating])

  const handlePlayerSelectMove = useCallback(
    (move: MoveDefinition) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      if (!canUseMove(playerRef.current, move, upgradesRef.current)) return

      soundEngine.playUiClick(move.isUltimate ? 1120 : 820)
      setPhase('player_animating')
      executeAction('player', move, () => {
        runEnemyTurn()
      })
    },
    [executeAction, phase, runEnemyTurn, screen]
  )

  const handleEmergencyRecharge = useCallback(() => {
    if (phase !== 'player_input' || screen !== 'combat') return
    soundEngine.playBuff('countermeasures')
    const boosted: ShipBattleState = {
      ...playerRef.current,
      reactor: Math.min(playerRef.current.maxReactor, playerRef.current.reactor + 30),
    }
    playerRef.current = boosted
    setPlayer(boosted)
    spawnFloating('player', '+30⚡', 'status', 'AUXILIARY POWER')
    pushLog(`${boosted.name} diverted auxiliary power (+30 Reactor).`, 'player')
    setPhase('player_animating')
    schedule(() => runEnemyTurn(), 480)
  }, [phase, pushLog, runEnemyTurn, schedule, screen, spawnFloating])

  // Keyboard shortcuts: 1-4 moves, 5/Space Ultimate, Q/W/E Power Allocation, M Mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      const key = e.key.toLowerCase()
      if (key === 'm') {
        handleToggleMute()
        return
      }
      if (screen !== 'combat' || phase !== 'player_input') return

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
        const ult = SHIP_CLASSES[playerRef.current.classId].ultimate
        if (ult && canUseMove(playerRef.current, ult, upgradesRef.current)) {
          e.preventDefault()
          handlePlayerSelectMove(ult)
        }
        return
      }
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < 4) {
        const move = SHIP_CLASSES[playerRef.current.classId].moves[idx]
        if (move && canUseMove(playerRef.current, move, upgradesRef.current)) {
          handlePlayerSelectMove(move)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleChangeStance, handlePlayerSelectMove, handleToggleMute, phase, screen])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const nx = (e.clientX / window.innerWidth - 0.5) * -14
    const ny = (e.clientY / window.innerHeight - 0.5) * -10
    setParallax({ x: nx, y: ny })
  }

  const playerClassDef = SHIP_CLASSES[player.classId]
  const eitherLowHull =
    screen === 'combat' &&
    ((player.hull > 0 && player.hull / player.maxHull <= 0.25) ||
      (enemy.hull > 0 && enemy.hull / enemy.maxHull <= 0.25))

  const getAnimClass = (anim: ShipAnimState, side: 'player' | 'enemy') => {
    if (anim === 'destroyed') return 'animate-ship-destroyed'
    if (anim === 'hit') return side === 'player' ? 'animate-hit-player' : 'animate-hit-enemy'
    if (anim === 'lunge') return side === 'player' ? 'animate-lunge-player' : 'animate-lunge-enemy'
    if (anim === 'evade') return 'animate-evade'
    return ''
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[#030712] select-none"
    >
      <BattlefieldCanvas parallaxX={parallax.x} parallaxY={parallax.y} />

      {eitherLowHull && (
        <div
          aria-hidden="true"
          className="animate-red-alert pointer-events-none fixed inset-0 z-10 shadow-[inset_0_0_95px_rgba(220,38,38,0.65)]"
        />
      )}

      {/* SCREEN 1: TITLE & HANGAR */}
      {screen === 'select' && (
        <ShipSelectOverlay
          selectedShipId={selectedShipId}
          mode={mode}
          opponentChoice={opponentChoice}
          career={career}
          muted={muted}
          onSelectShip={(id) => {
            soundEngine.playUiClick(760)
            setSelectedShipId(id)
          }}
          onSelectMode={(nextMode) => {
            soundEngine.playUiClick(840)
            setMode(nextMode)
          }}
          onSelectOpponent={setOpponentChoice}
          onToggleMute={handleToggleMute}
          onStartBattle={() => startNewRun(selectedShipId, mode, opponentChoice)}
        />
      )}

      {/* SCREEN 2, 3, 4: ACTIVE COMBAT + UPGRADE DRAFT / DEBRIEF */}
      {screen !== 'select' && (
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
          <header className="relative z-30 grid grid-cols-2 sm:flex shrink-0 items-start justify-between gap-1.5 sm:gap-2 px-2 pt-2 sm:px-4 sm:pt-3">
            <ShipHud
              ship={player}
              align="left"
              isActiveTurn={phase === 'player_input'}
              upgrades={upgrades}
            />

            {/* Center Tactical Sector / Turn / Anomaly Pill */}
            <div className="glass-panel hidden sm:flex shrink-0 flex-col items-center gap-1 rounded-xl px-3.5 py-1.5">
              <div className="flex items-center gap-2">
                <button
                  id="btn-back-hangar"
                  type="button"
                  title="Return to Starship Hangar"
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
                  {mode === 'gauntlet' ? `SEC ${String(sector).padStart(2, '0')} • ` : ''}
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
                  ? 'YOUR COMMAND'
                  : phase === 'player_animating'
                    ? 'ENGAGING TARGET'
                    : phase === 'enemy_thinking' || phase === 'enemy_animating'
                      ? 'HOSTILE ACTION'
                      : 'SECTOR CLEARED'}
              </span>
              {anomaly.id !== 'clear_space' && (
                <span
                  title={anomaly.description}
                  className={`font-mono-tech rounded border px-2 py-0.5 text-[9px] font-bold ${anomaly.accentClass}`}
                >
                  {anomaly.name}: {anomaly.shortRule}
                </span>
              )}
            </div>

            <ShipHud
              ship={enemy}
              align="right"
              isActiveTurn={phase === 'enemy_thinking' || phase === 'enemy_animating'}
            />
          </header>

          {/* Mobile compact turn / sector / anomaly bar */}
          <div className="relative z-30 mt-1 flex sm:hidden shrink-0 items-center justify-center gap-1.5 px-2">
            <div className="glass-panel-subtle flex items-center gap-2 rounded-full px-3 py-0.5">
              <button
                type="button"
                aria-label="Back to hangar"
                onClick={() => {
                  sessionRef.current += 1
                  clearScheduledTimers()
                  setScreen('select')
                }}
                className="text-slate-400 active:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-display text-[10px] font-bold tracking-widest text-slate-200">
                {mode === 'gauntlet' ? `S${sector} • ` : ''}T{String(turn).padStart(2, '0')}
              </span>
              {anomaly.id !== 'clear_space' && (
                <span className="font-mono-tech text-[9px] font-bold text-amber-300">
                  {anomaly.name}
                </span>
              )}
              <button
                type="button"
                aria-label={muted ? 'Unmute' : 'Mute'}
                onClick={handleToggleMute}
                className="text-slate-400 active:text-cyan-300"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* CENTER ISOMETRIC COMBAT STAGE */}
          <main ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
            <CombatEffectsCanvas
              activeVfx={activeVfx}
              destroyTarget={destroyTarget}
              getShipCenter={getShipCenter}
            />

            {/* ENEMY STARSHIP — Top-Right Isometric Quadrant */}
            <div
              ref={enemyShipRef}
              className="absolute right-[5%] top-[9%] sm:right-[13%] sm:top-[10%] md:right-[16%] md:top-[10%] z-10 w-[44vw] max-w-[310px] min-w-[165px] aspect-[340/240]"
            >
              {/* TELEGRAPHED ENEMY INTENT BADGE (Read & Counter!) */}
              {enemyIntent && enemy.hull > 0 && phase === 'player_input' && (
                <div
                  title={`Enemy Sensors Detected: ${enemyIntent.name} — ${enemyIntent.tooltip}`}
                  className={`font-mono-tech absolute -top-7 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[9px] sm:text-[10px] font-bold tracking-wider shadow-lg ${
                    enemyIntent.damageType === 'kinetic'
                      ? 'border-rose-400/60 bg-rose-950/90 text-rose-200'
                      : enemyIntent.damageType === 'energy'
                        ? 'border-amber-400/60 bg-amber-950/90 text-amber-200'
                        : 'border-cyan-400/50 bg-slate-900/90 text-cyan-200'
                  }`}
                >
                  {enemyIntent.damageType === 'kinetic' ? (
                    <Flame className="h-3 w-3 text-rose-400" />
                  ) : enemyIntent.damageType === 'energy' ? (
                    <Zap className="h-3 w-3 text-amber-400" />
                  ) : (
                    <Shield className="h-3 w-3 text-cyan-400" />
                  )}
                  <span>
                    NEXT: {enemyIntent.intentTag ?? enemyIntent.name.toUpperCase()}
                    {enemyIntent.heavyImpact ? ' ⚠' : ''}
                  </span>
                </div>
              )}

              {/* Borg Adaptation Warning Pill */}
              {enemy.classId === 'borg_cube' &&
                (hasStatus(enemy, 'adaptedEnergy') || hasStatus(enemy, 'adaptedKinetic')) &&
                enemy.hull > 0 && (
                  <div className="font-mono-tech absolute -bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-400/60 bg-emerald-950/90 px-2.5 py-0.5 text-[9px] font-bold text-emerald-200">
                    <AlertOctagon className="h-3 w-3 text-emerald-400" />
                    {hasStatus(enemy, 'adaptedEnergy')
                      ? 'ADAPTED TO ENERGY — USE TORPEDOES!'
                      : 'ADAPTED TO KINETIC — USE PHASERS!'}
                  </div>
                )}

              <div
                className={`relative h-full w-full ${
                  enemyAnim === 'destroyed' ? '' : 'animate-ship-bob-enemy'
                }`}
              >
                <div
                  className={`relative h-full w-full ${getAnimClass(enemyAnim, 'enemy')} ${
                    hasStatus(enemy, 'cloakAmbush') ? 'animate-cloaked' : ''
                  }`}
                >
                  {hasStatus(player, 'targetLock') && enemy.hull > 0 && (
                    <svg
                      viewBox="0 0 220 220"
                      className="animate-reticle-spin pointer-events-none absolute inset-[-10%] h-[120%] w-[120%] opacity-65"
                      aria-hidden="true"
                    >
                      <circle
                        cx="110"
                        cy="110"
                        r="86"
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="1.5"
                        strokeDasharray="16 12"
                      />
                      <line x1="110" y1="14" x2="110" y2="30" stroke="#ef4444" strokeWidth="2" />
                      <line x1="110" y1="190" x2="110" y2="206" stroke="#ef4444" strokeWidth="2" />
                      <line x1="14" y1="110" x2="30" y2="110" stroke="#ef4444" strokeWidth="2" />
                      <line x1="190" y1="110" x2="206" y2="110" stroke="#ef4444" strokeWidth="2" />
                    </svg>
                  )}

                  <StarshipSvg
                    classId={enemy.classId}
                    facing="down-left"
                    hullRatio={enemy.hull / enemy.maxHull}
                    overcharged={hasStatus(enemy, 'weaponOvercharge')}
                    reinforced={hasStatus(enemy, 'reinforcedHull')}
                    saucerSeparated={enemy.saucerSeparated}
                  />
                  <ShieldBubble
                    shieldRatio={enemy.maxShields > 0 ? enemy.shields / enemy.maxShields : 0}
                    side="enemy"
                    faction={enemy.faction}
                    hitTrigger={enemyShieldHit}
                    hardened={hasStatus(enemy, 'shieldHardening')}
                  />
                </div>
              </div>
              <FloatingCombatText items={floatingTexts} side="enemy" />
            </div>

            {/* PLAYER STARSHIP — Bottom-Left Isometric Quadrant */}
            <div
              ref={playerShipRef}
              className="absolute bottom-[4%] left-[5%] sm:bottom-[6%] sm:left-[12%] md:bottom-[7%] md:left-[15%] z-10 w-[48vw] max-w-[335px] min-w-[175px] aspect-[340/240]"
            >
              {/* Active Overdrive Ready Glow Tag */}
              {player.overdrive >= 100 && player.hull > 0 && (
                <div className="font-mono-tech absolute -top-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-yellow-300/70 bg-amber-950/90 px-2.5 py-0.5 text-[9px] font-extrabold text-yellow-200 animate-pulse">
                  <Sparkles className="h-3 w-3 text-yellow-300" />
                  OVERDRIVE 100% READY
                </div>
              )}

              <div
                className={`relative h-full w-full ${
                  playerAnim === 'destroyed' ? '' : 'animate-ship-bob-player'
                }`}
              >
                <div
                  className={`relative h-full w-full ${getAnimClass(playerAnim, 'player')} ${
                    hasStatus(player, 'cloakAmbush') ? 'animate-cloaked' : ''
                  }`}
                >
                  {hasStatus(enemy, 'targetLock') && player.hull > 0 && (
                    <svg
                      viewBox="0 0 220 220"
                      className="animate-reticle-spin pointer-events-none absolute inset-[-10%] h-[120%] w-[120%] opacity-50"
                      aria-hidden="true"
                    >
                      <circle
                        cx="110"
                        cy="110"
                        r="88"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="1.4"
                        strokeDasharray="12 12"
                      />
                    </svg>
                  )}

                  <StarshipSvg
                    classId={player.classId}
                    facing="up-right"
                    hullRatio={player.hull / player.maxHull}
                    overcharged={hasStatus(player, 'weaponOvercharge') || player.stance === 'weapons'}
                    reinforced={hasStatus(player, 'reinforcedHull')}
                    saucerSeparated={player.saucerSeparated}
                  />
                  <ShieldBubble
                    shieldRatio={player.maxShields > 0 ? player.shields / player.maxShields : 0}
                    side="player"
                    faction={player.faction}
                    hitTrigger={playerShieldHit}
                    hardened={hasStatus(player, 'shieldHardening') || player.stance === 'shields'}
                  />
                </div>
              </div>
              <FloatingCombatText items={floatingTexts} side="player" />
            </div>
          </main>

          {/* BOTTOM COMMAND DECK */}
          <CommandDeck
            player={player}
            moves={playerClassDef.moves}
            ultimate={playerClassDef.ultimate}
            upgrades={upgrades}
            disabled={phase !== 'player_input' || screen !== 'combat'}
            logs={logs}
            onSelectMove={handlePlayerSelectMove}
            onChangeStance={handleChangeStance}
            onEmergencyRecharge={handleEmergencyRecharge}
          />
        </div>
      )}

      {/* ROGUELITE UPGRADE DRAFT MODAL BETWEEN SECTORS */}
      {screen === 'upgrade' && nextEncounter && (
        <UpgradeDraftModal
          clearedSector={sector}
          player={player}
          choices={upgradeChoices}
          nextEncounter={nextEncounter}
          onPickUpgrade={handlePickUpgrade}
        />
      )}

      {/* VICTORY / RUN ENDED DEBRIEF MODAL */}
      {screen === 'summary' && (
        <BattleSummaryModal
          stats={stats}
          career={career}
          upgrades={upgrades}
          player={player}
          enemy={enemy}
          onPlayAgain={() => startNewRun(selectedShipId, mode, opponentChoice)}
          onChangeShip={() => {
            soundEngine.playUiClick(760)
            setScreen('select')
          }}
        />
      )}
    </div>
  )
}
