import { SHIP_CLASSES } from '../data/ships'
import type { MoveDefinition, ShipBattleState } from '../types/game'
import { canUseMove, getAffinities, hasStatus } from './combatEngine'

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
      score += 88
    }

    if (move.baseDamage > 0) {
      const overchargeMult = hasStatus(enemy, 'weaponOvercharge') ? 1.35 : 1.0
      const expectedDmg = move.baseDamage * overchargeMult

      if (playerShieldPct >= 0.25) {
        score += expectedDmg * shieldMult * 1.15
        if (move.damageType === 'energy') score += 30
        if (move.damageType === 'kinetic' && shieldMult < 0.8) score -= 24
      } else {
        const targetMult = player.armor > 0 ? armorMult : hullMult
        score += expectedDmg * targetMult * 1.25
        if (move.damageType === 'kinetic') score += 42
      }

      if (move.targetStatuses) {
        for (const st of move.targetStatuses) {
          if (!hasStatus(player, st.id)) score += 14
        }
      }
    }

    if (move.damageType === 'utility') {
      if (move.restoreShields && enemyShieldPct < 0.4) score += 62
      if (move.restoreArmor && enemyHullPct < 0.55) score += 60
      if (move.selfStatuses?.some((s) => s.id === 'cloakAmbush' || s.id === 'evasive')) {
        score += hasStatus(enemy, 'evasive') ? -45 : enemyHullPct < 0.55 ? 65 : 35
      }
      if (move.selfStatuses?.some((s) => s.id === 'weaponOvercharge')) {
        score += hasStatus(enemy, 'weaponOvercharge') ? -45 : 45
      }
    }

    score += (Math.random() - 0.5) * 18

    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }

  return bestMove
}
