import { SHIP_CLASSES } from '../data/ships'
import type { EnemyIntentPlan, MoveDefinition, ShipBattleState, TargetSubsystem } from '../types/game'
import { canUseMove, getAffinities, hasStatus } from './combatEngine'

function pickEnemyTargetShip(enemy: ShipBattleState, playerFleet: ShipBattleState[]): ShipBattleState | null {
  const live = playerFleet.filter((p) => p.hull > 0)
  if (live.length === 0) return null
  if (live.length === 1) return live[0]

  // Coordinated focus-fire AI:
  // 1. Prioritize finishing off exposed / low-hull ships (hull < 45% or shields down)
  // 2. Anti-craft enemies hunt Player Fighters/Bombers if present
  // 3. Otherwise pressure the Player Flagship or heaviest threat!
  let best = live[0]
  let bestWeight = -Infinity
  for (const p of live) {
    let w = 0
    const hullPct = p.hull / p.maxHull
    const shdPct = p.maxShields > 0 ? p.shields / p.maxShields : 0

    if (p.isFlagship) w += 32
    if (shdPct <= 0.15) w += 28 // Focus fire ships with broken shields!
    if (hullPct <= 0.45) w += 36 // Go for the kill!
    if ((p.unitRole === 'fighter' || p.unitRole === 'bomber') && enemy.unitRole === 'fighter') {
      w += 42 // Dogfight enemy wings
    }
    if (p.unitRole === 'bomber') w += 22 // Respect heavy bomber threat
    if (hasStatus(p, 'weaponOvercharge')) w += 18
    w += (Math.random() - 0.5) * 20
    if (w > bestWeight) {
      bestWeight = w
      best = p
    }
  }
  return best
}

function pickEnemyTargetSubsystem(move: MoveDefinition, target: ShipBattleState): TargetSubsystem {
  if (move.baseDamage <= 0) return 'hull'
  // Fighters/Bombers usually hit Hull directly; Capital ships surgically target player subsystems!
  if (target.unitRole === 'fighter' || target.unitRole === 'bomber') return 'hull'

  const shdPct = target.maxShields > 0 ? target.shields / target.maxShields : 0
  const hullPct = target.hull / target.maxHull

  // If target is near death, finish the Hull!
  if (hullPct < 0.3) return 'hull'

  // Energy weapons hammer Shield Emitters when shields are high
  if (move.damageType === 'energy' && shdPct > 0.35 && target.subsystems.shields > 0) {
    return Math.random() < 0.65 ? 'shields' : 'weapons'
  }
  // Kinetic torpedoes cripple Weapons or Warp Core when shields are low!
  if (move.damageType === 'kinetic' && shdPct <= 0.35) {
    if (target.subsystems.weapons > 0 && Math.random() < 0.55) return 'weapons'
    if (target.subsystems.reactor > 0 && Math.random() < 0.5) return 'reactor'
    return 'hull'
  }
  // Against high-evasion raiders, target Engines to stop them dodging!
  if (target.baseEvasion >= 18 && target.subsystems.engines > 0 && Math.random() < 0.5) {
    return 'engines'
  }
  // Default: 55% subsystem targeting, 45% hull focus
  if (Math.random() < 0.55) {
    const candidates: TargetSubsystem[] = ['weapons', 'shields', 'engines', 'reactor'].filter(
      (s) => target.subsystems[s as keyof typeof target.subsystems] > 0
    ) as TargetSubsystem[]
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)]
    }
  }
  return 'hull'
}

export function selectEnemyMove(
  enemy: ShipBattleState,
  player: ShipBattleState,
  enemyFleet: ShipBattleState[] = []
): MoveDefinition | null {
  const def = SHIP_CLASSES[enemy.classId]
  const usableMoves = def.moves.filter((m) => canUseMove(enemy, m, [], enemyFleet))
  if (usableMoves.length === 0) return null

  const playerShieldPct = player.maxShields > 0 ? player.shields / player.maxShields : 0
  const enemyHullPct = enemy.hull / enemy.maxHull
  const enemyShieldPct = enemy.maxShields > 0 ? enemy.shields / enemy.maxShields : 0

  let bestMove = usableMoves[0]
  let bestScore = -Infinity

  for (const move of usableMoves) {
    let score = 0
    const { shieldMult, armorMult, hullMult } = getAffinities(move)

    // Prioritize relaunching Drone Swarm when Borg Drones were killed and cooldown expired!
    if (move.deployCraft) {
      score += 92
    }

    if (move.baseDamage > 0) {
      const overchargeMult = hasStatus(enemy, 'weaponOvercharge') ? 1.3 : 1.0
      const expectedDmg = move.baseDamage * overchargeMult

      if (playerShieldPct >= 0.25) {
        score += expectedDmg * shieldMult * 1.15
        if (move.damageType === 'energy') score += 32
        if (move.damageType === 'kinetic' && shieldMult < 0.8) score -= 22
      } else {
        const targetMult = player.armor > 0 ? armorMult : hullMult
        score += expectedDmg * targetMult * 1.28
        if (move.damageType === 'kinetic') score += 45
      }

      if (move.targetStatuses) {
        for (const st of move.targetStatuses) {
          if (!hasStatus(player, st.id)) score += 16
        }
      }
    }

    if (move.damageType === 'utility') {
      if (move.restoreShields && enemyShieldPct < 0.4 && enemy.subsystems.shields > 0) score += 62
      if (move.restoreArmor && enemyHullPct < 0.55) score += 60
      if (move.selfStatuses?.some((s) => s.id === 'cloakAmbush' || s.id === 'evasive')) {
        score += hasStatus(enemy, 'evasive') ? -45 : enemyHullPct < 0.55 ? 65 : 35
      }
      if (move.selfStatuses?.some((s) => s.id === 'weaponOvercharge')) {
        score += hasStatus(enemy, 'weaponOvercharge') ? -45 : 48
      }
    }

    score += (Math.random() - 0.5) * 14

    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }

  return bestMove
}

/** Full tactical Enemy AI planner: selects target ship, optimal weapon/ability, AND target subsystem! */
export function selectEnemyIntentPlan(
  enemy: ShipBattleState,
  playerFleet: ShipBattleState[],
  enemyFleet: ShipBattleState[]
): EnemyIntentPlan | null {
  const target = pickEnemyTargetShip(enemy, playerFleet)
  if (!target) return null
  const move = selectEnemyMove(enemy, target, enemyFleet)
  if (!move) return null
  const targetSubsystem = pickEnemyTargetSubsystem(move, target)
  return {
    move,
    targetUid: target.uid,
    targetSubsystem,
  }
}
