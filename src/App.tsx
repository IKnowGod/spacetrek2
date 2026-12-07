import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react'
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
import { SHIP_CLASSES, SHIP_CLASS_LIST, STATUS_METADATA } from './data/ships'
import {
  canUseMove,
  createShipBattleState,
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
  FloatingTextItem,
  GameScreen,
  MoveDefinition,
  ShipBattleState,
  ShipClassId,
  TurnPhase,
} from './types/game'

type ShipAnimState = 'idle' | 'hit' | 'lunge' | 'evade' | 'destroyed'

function pickRandomOpponent(excludeId?: ShipClassId): ShipClassId {
  const pool = SHIP_CLASS_LIST.filter((s) => s.id !== excludeId)
  const chosen = pool[Math.floor(Math.random() * pool.length)]
  return chosen ? chosen.id : 'sovereign'
}

function getVfxTiming(vfx: AttackVfxType): { impactMs: number; totalMs: number } {
  switch (vfx) {
    case 'tricobalt_torpedo':
    case 'transphasic_torpedo':
    case 'plasma_torpedo':
      return { impactMs: 620, totalMs: 1080 }
    case 'photon_torpedo':
    case 'quantum_torpedo':
    case 'micro_torpedo_swarm':
      return { impactMs: 520, totalMs: 1020 }
    case 'fighter_strike':
      return { impactMs: 460, totalMs: 1080 }
    case 'multi_vector_assault':
      return { impactMs: 560, totalMs: 1080 }
    case 'pulse_phaser':
      return { impactMs: 360, totalMs: 920 }
    case 'phaser_array':
    case 'wide_phaser':
    case 'precision_lance':
    case 'dual_phaser':
    case 'regen_phaser':
    case 'tachyon_drain':
      return { impactMs: 340, totalMs: 920 }
    case 'sensor_lock':
      return { impactMs: 320, totalMs: 780 }
    default:
      // Buffs & defensive activations
      return { impactMs: 240, totalMs: 720 }
  }
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('select')
  const [selectedShipId, setSelectedShipId] = useState<ShipClassId>('sovereign')
  const [opponentChoice, setOpponentChoice] = useState<ShipClassId | 'random'>('random')
  const [muted, setMuted] = useState(false)

  const [player, setPlayer] = useState<ShipBattleState>(() =>
    createShipBattleState('sovereign', 'player')
  )
  const [enemy, setEnemy] = useState<ShipBattleState>(() =>
    createShipBattleState('defiant', 'enemy')
  )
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
    turns: 1,
    playerDamageDealt: 0,
    playerDamageTaken: 0,
    playerCrits: 0,
    playerHighestHit: 0,
    winner: null,
  })

  // Refs for fresh state inside async turn sequences & DOM coordinate measurement
  const stageRef = useRef<HTMLDivElement | null>(null)
  const playerShipRef = useRef<HTMLDivElement | null>(null)
  const enemyShipRef = useRef<HTMLDivElement | null>(null)

  const playerRef = useRef(player)
  const enemyRef = useRef(enemy)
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
      }, 1400)
    },
    [schedule]
  )

  const triggerShake = useCallback(
    (intensity: 'light' | 'heavy') => {
      setScreenShake('none')
      requestAnimationFrame(() => {
        setScreenShake(intensity)
      })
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

  const startBattle = useCallback(
    (shipId: ShipClassId, oppChoice: ShipClassId | 'random') => {
      sessionRef.current += 1
      clearScheduledTimers()
      soundEngine.playUiClick(1040)

      const resolvedOpponent = oppChoice === 'random' ? pickRandomOpponent(shipId) : oppChoice
      const nextPlayer = createShipBattleState(shipId, 'player')
      const nextEnemy = createShipBattleState(resolvedOpponent, 'enemy')

      playerRef.current = nextPlayer
      enemyRef.current = nextEnemy
      turnRef.current = 1
      lowHullAlertedRef.current = { player: false, enemy: false }

      setPlayer(nextPlayer)
      setEnemy(nextEnemy)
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
      setStats({
        turns: 1,
        playerDamageDealt: 0,
        playerDamageTaken: 0,
        playerCrits: 0,
        playerHighestHit: 0,
        winner: null,
      })
      setLogs([
        {
          id: `init-${Date.now()}`,
          turn: 1,
          text: `Red Alert! ${nextPlayer.name} (${nextPlayer.className}) engaging hostile ${nextEnemy.name} (${nextEnemy.className}).`,
          tone: 'system',
        },
      ])
      setScreen('combat')
    },
    [clearScheduledTimers]
  )

  const finishBattle = useCallback(
    (winner: 'player' | 'enemy') => {
      const loser = winner === 'player' ? 'enemy' : 'player'
      setPhase('game_over')
      setDestroyTarget(loser)
      triggerShipAnim(loser, 'destroyed', 1400)
      triggerShake('heavy')
      soundEngine.playShipDestroyed()

      pushLog(
        winner === 'player'
          ? `${enemyRef.current.name} warp core breached — hostile vessel destroyed!`
          : `${playerRef.current.name} hull integrity failed — abandon ship!`,
        'alert'
      )

      setStats((prev) => ({ ...prev, turns: turnRef.current, winner }))

      schedule(() => {
        if (winner === 'player') {
          soundEngine.playVictory()
        } else {
          soundEngine.playDefeat()
        }
        setScreen('summary')
      }, 1350)
    },
    [pushLog, schedule, triggerShake, triggerShipAnim]
  )

  const checkLowHullAlert = useCallback(
    (ship: ShipBattleState) => {
      if (ship.hull <= 0) return
      const ratio = ship.hull / ship.maxHull
      if (ratio <= 0.25 && !lowHullAlertedRef.current[ship.side]) {
        lowHullAlertedRef.current[ship.side] = true
        soundEngine.playLowHullAlert()
        pushLog(
          `WARNING: ${ship.name} hull integrity below 25%!`,
          'alert'
        )
      }
    },
    [pushLog]
  )

  const concludeRound = useCallback(() => {
    const pRes = processEndOfTurn(playerRef.current)
    const eRes = processEndOfTurn(enemyRef.current)

    playerRef.current = pRes.ship
    enemyRef.current = eRes.ship
    setPlayer(pRes.ship)
    setEnemy(eRes.ship)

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

    if (eRes.ship.hull <= 0) {
      finishBattle('player')
      return
    }
    if (pRes.ship.hull <= 0) {
      finishBattle('enemy')
      return
    }

    const nextTurn = turnRef.current + 1
    turnRef.current = nextTurn
    setTurn(nextTurn)
    setStats((prev) => ({ ...prev, turns: nextTurn }))
    setPhase('player_input')
  }, [checkLowHullAlert, finishBattle, pushLog, spawnFloating])

  const executeAction = useCallback(
    (attackerSide: 'player' | 'enemy', move: MoveDefinition, onComplete: () => void) => {
      const targetSide: 'player' | 'enemy' = attackerSide === 'player' ? 'enemy' : 'player'
      const currentAttacker = attackerSide === 'player' ? playerRef.current : enemyRef.current
      const currentDefender = targetSide === 'player' ? playerRef.current : enemyRef.current

      // Compute full combat outcome upfront so VFX knows hit/crit/shield-hit state
      const { attacker: nextAttacker, defender: nextDefender, resolution } = resolveMoveExecution(
        currentAttacker,
        currentDefender,
        move
      )

      const timing = getVfxTiming(move.vfx)

      // Launch VFX + attacker animation + launch sound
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

      // Play weapon / ability launch SFX
      if (move.damageType === 'energy') {
        soundEngine.playPhaser(move.vfx)
      } else if (move.damageType === 'kinetic') {
        soundEngine.playTorpedoLaunch(move.vfx)
      } else {
        soundEngine.playBuff(move.vfx)
      }

      // Apply impact effects at exact visual collision timestamp
      schedule(() => {
        if (attackerSide === 'player') {
          playerRef.current = nextAttacker
          enemyRef.current = nextDefender
          setPlayer(nextAttacker)
          setEnemy(nextDefender)
          if (resolution.totalDamage > 0) {
            setStats((prev) => ({
              ...prev,
              playerDamageDealt: prev.playerDamageDealt + resolution.totalDamage,
              playerCrits: prev.playerCrits + (resolution.isCrit ? 1 : 0),
              playerHighestHit: Math.max(prev.playerHighestHit, resolution.totalDamage),
            }))
          }
        } else {
          enemyRef.current = nextAttacker
          playerRef.current = nextDefender
          setEnemy(nextAttacker)
          setPlayer(nextDefender)
          if (resolution.totalDamage > 0) {
            setStats((prev) => ({
              ...prev,
              playerDamageTaken: prev.playerDamageTaken + resolution.totalDamage,
            }))
          }
        }

        // Handle impact visuals, audio & floating combat numbers
        if (move.baseDamage > 0 || (move.targetStatuses && move.targetStatuses.length > 0)) {
          if (!resolution.hit) {
            soundEngine.playMiss()
            triggerShipAnim(targetSide, 'evade', 520)
            spawnFloating(targetSide, 'EVADED', 'miss', 'MISS')
          } else {
            if (resolution.shieldDamage > 0) {
              soundEngine.playShieldImpact()
              if (targetSide === 'player') setPlayerShieldHit((c) => c + 1)
              else setEnemyShieldHit((c) => c + 1)
            }
            if (resolution.armorDamage > 0 || resolution.hullDamage > 0) {
              soundEngine.playHullImpact(resolution.isCrit, resolution.heavyImpact)
              triggerShipAnim(targetSide, 'hit', 480)
            } else if (resolution.shieldDamage > 0) {
              triggerShipAnim(targetSide, 'hit', 360)
            }

            if (resolution.isCrit || resolution.heavyImpact) {
              triggerShake('heavy')
            } else if (resolution.hullDamage > 0) {
              triggerShake('light')
            }

            // Spawn clear staggered floating combat text numbers
            let yStack = -16
            if (resolution.isCrit) {
              spawnFloating(targetSide, 'CRITICAL HIT!', 'crit', undefined, yStack - 18)
            }
            if (resolution.shieldDamage > 0) {
              spawnFloating(
                targetSide,
                `-${resolution.shieldDamage}`,
                'shield',
                'SHIELD ABSORBED',
                yStack
              )
              yStack += 24
            }
            if (resolution.armorDamage > 0) {
              spawnFloating(
                targetSide,
                `-${resolution.armorDamage}`,
                'armor',
                'ARMOR DEFLECTED',
                yStack
              )
              yStack += 24
            }
            if (resolution.hullDamage > 0) {
              spawnFloating(
                targetSide,
                `-${resolution.hullDamage}`,
                'hull',
                'HULL DAMAGE',
                yStack
              )
              yStack += 24
            }
            if (resolution.reactorDrained > 0) {
              spawnFloating(
                targetSide,
                `-${resolution.reactorDrained}⚡`,
                'debuff',
                'REACTOR DRAINED',
                yStack
              )
              yStack += 22
            }
            if (resolution.appliedTargetStatuses.length > 0) {
              const label = STATUS_METADATA[resolution.appliedTargetStatuses[0]].shortLabel
              spawnFloating(targetSide, label, 'debuff', undefined, yStack)
            }

            checkLowHullAlert(nextDefender)
          }
        }

        // Self heals & buff floating callouts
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
          spawnFloating(attackerSide, `+${resolution.hullRestored}`, 'heal', 'HULL REPAIRED', selfY)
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
          resolution.isCrit ? 'crit' : attackerSide === 'player' ? 'player' : 'enemy'
        )
      }, timing.impactMs)

      // End of action window -> check win/loss or advance turn
      schedule(() => {
        setActiveVfx(null)
        if (nextDefender.hull <= 0) {
          finishBattle(attackerSide)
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
      const chosen = selectEnemyMove(enemyRef.current, playerRef.current)
      if (!chosen) {
        // Enemy emergency reactor divert
        const boosted: ShipBattleState = {
          ...enemyRef.current,
          reactor: Math.min(enemyRef.current.maxReactor, enemyRef.current.reactor + 30),
        }
        enemyRef.current = boosted
        setEnemy(boosted)
        soundEngine.playBuff('countermeasures')
        spawnFloating('enemy', '+30⚡', 'status', 'AUXILIARY POWER')
        pushLog(`${boosted.name} diverted auxiliary power (+30 Reactor).`, 'enemy')
        schedule(() => concludeRound(), 550)
        return
      }
      setPhase('enemy_animating')
      executeAction('enemy', chosen, () => {
        concludeRound()
      })
    }, 460)
  }, [concludeRound, executeAction, pushLog, schedule, spawnFloating])

  const handlePlayerSelectMove = useCallback(
    (move: MoveDefinition) => {
      if (phase !== 'player_input' || screen !== 'combat') return
      if (!canUseMove(playerRef.current, move)) return

      soundEngine.playUiClick(820)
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
    schedule(() => runEnemyTurn(), 520)
  }, [phase, pushLog, runEnemyTurn, schedule, screen, spawnFloating])

  // Keyboard shortcuts: 1-4 for tactical moves, M for mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute()
        return
      }
      if (screen !== 'combat' || phase !== 'player_input') return
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < 4) {
        const move = SHIP_CLASSES[playerRef.current.classId].moves[idx]
        if (move && canUseMove(playerRef.current, move)) {
          handlePlayerSelectMove(move)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handlePlayerSelectMove, handleToggleMute, phase, screen])

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const nx = (e.clientX / window.innerWidth - 0.5) * -14
    const ny = (e.clientY / window.innerHeight - 0.5) * -10
    setParallax({ x: nx, y: ny })
  }

  const playerMoves = SHIP_CLASSES[player.classId].moves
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
      {/* 2.5D Isometric Starfield Arena Background */}
      <BattlefieldCanvas parallaxX={parallax.x} parallaxY={parallax.y} />

      {/* Low Hull Red-Alert Perimeter Vignette */}
      {eitherLowHull && (
        <div
          aria-hidden="true"
          className="animate-red-alert pointer-events-none fixed inset-0 z-10 shadow-[inset_0_0_95px_rgba(220,38,38,0.65)]"
        />
      )}

      {/* SCREEN 1: TITLE & SHIP SELECTION */}
      {screen === 'select' && (
        <ShipSelectOverlay
          selectedShipId={selectedShipId}
          opponentChoice={opponentChoice}
          muted={muted}
          onSelectShip={(id) => {
            soundEngine.playUiClick(760)
            setSelectedShipId(id)
          }}
          onSelectOpponent={setOpponentChoice}
          onToggleMute={handleToggleMute}
          onStartBattle={() => startBattle(selectedShipId, opponentChoice)}
        />
      )}

      {/* SCREEN 2 & 3: ACTIVE COMBAT + DEBRIEF MODAL */}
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
            <ShipHud ship={player} align="left" isActiveTurn={phase === 'player_input'} />

            {/* Center Compact Turn & Controls Pill */}
            <div className="glass-panel hidden sm:flex shrink-0 flex-col items-center gap-1 rounded-xl px-3.5 py-1.5">
              <div className="flex items-center gap-2">
                <button
                  id="btn-back-hangar"
                  type="button"
                  title="Return to Starship Selection"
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
                <span className="font-display text-xs font-extrabold tracking-[0.18em] text-slate-100">
                  TURN {String(turn).padStart(2, '0')}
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
                      : 'COMBAT ENDED'}
              </span>
            </div>

            <ShipHud
              ship={enemy}
              align="right"
              isActiveTurn={phase === 'enemy_thinking' || phase === 'enemy_animating'}
            />
          </header>

          {/* Mobile-only compact turn & audio bar */}
          <div className="relative z-30 mt-1 flex sm:hidden shrink-0 items-center justify-center gap-2 px-2">
            <div className="glass-panel-subtle flex items-center gap-2.5 rounded-full px-3 py-0.5">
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
                T{String(turn).padStart(2, '0')}
              </span>
              <span
                className={`font-mono-tech text-[9px] font-bold tracking-wider uppercase ${
                  phase === 'player_input' ? 'text-cyan-300' : 'text-rose-300'
                }`}
              >
                {phase === 'player_input' ? 'YOUR TURN' : 'ENGAGING'}
              </span>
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
            {/* 60fps Foreground Combat VFX Canvas */}
            <CombatEffectsCanvas
              activeVfx={activeVfx}
              destroyTarget={destroyTarget}
              getShipCenter={getShipCenter}
            />

            {/* ENEMY STARSHIP — Top-Right Isometric Quadrant (Facing Down-Left) */}
            <div
              ref={enemyShipRef}
              className="absolute right-[5%] top-[6%] sm:right-[13%] sm:top-[7%] md:right-[16%] md:top-[8%] z-10 w-[44vw] max-w-[310px] min-w-[165px] aspect-[340/240]"
            >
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
                  {/* Target Lock spinning red reticle when player locked on */}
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
                    hitTrigger={enemyShieldHit}
                    hardened={hasStatus(enemy, 'shieldHardening')}
                  />
                </div>
              </div>
              <FloatingCombatText items={floatingTexts} side="enemy" />
            </div>

            {/* PLAYER STARSHIP — Bottom-Left Isometric Quadrant (Facing Up-Right) */}
            <div
              ref={playerShipRef}
              className="absolute bottom-[5%] left-[5%] sm:bottom-[7%] sm:left-[12%] md:bottom-[8%] md:left-[15%] z-10 w-[48vw] max-w-[340px] min-w-[175px] aspect-[340/240]"
            >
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
                  {/* Target Lock warning reticle when enemy locked onto player */}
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
                    overcharged={hasStatus(player, 'weaponOvercharge')}
                    reinforced={hasStatus(player, 'reinforcedHull')}
                    saucerSeparated={player.saucerSeparated}
                  />
                  <ShieldBubble
                    shieldRatio={player.maxShields > 0 ? player.shields / player.maxShields : 0}
                    side="player"
                    hitTrigger={playerShieldHit}
                    hardened={hasStatus(player, 'shieldHardening')}
                  />
                </div>
              </div>
              <FloatingCombatText items={floatingTexts} side="player" />
            </div>
          </main>

          {/* BOTTOM COMMAND DECK */}
          <CommandDeck
            player={player}
            moves={playerMoves}
            disabled={phase !== 'player_input' || screen !== 'combat'}
            logs={logs}
            onSelectMove={handlePlayerSelectMove}
            onEmergencyRecharge={handleEmergencyRecharge}
          />
        </div>
      )}

      {/* VICTORY / DEFEAT MODAL */}
      {screen === 'summary' && (
        <BattleSummaryModal
          stats={stats}
          player={player}
          enemy={enemy}
          onPlayAgain={() => startBattle(selectedShipId, opponentChoice)}
          onChangeShip={() => {
            soundEngine.playUiClick(760)
            setScreen('select')
          }}
        />
      )}
    </div>
  )
}
