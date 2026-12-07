import { SHIP_CLASSES } from '../data/ships'
import type { MoveDefinition, ShipBattleState } from '../types/game'
import { canUseMove, getAffinities, hasStatus } from './combatEngine'

/**
 * Smart tactical AI with Telegraphed Intent support:
 * - Pre-selects its upcoming move so player sensors can telegraph it for counterplay
 * - Prioritizes Energy weapons when player shields >= 25%
 * - Switches to Torpedoes / Kinetic armor breakers when player shields < 25%
 * - Uses defensive buffs / Borg Regeneration / Battle Cloak strategically
 */
export function selectEnemyMove(
  enemy: ShipBattleState,
  player: ShipBattleState
): MoveDefinition | null {
  const def = SHIP_CLASSES[enemy.classId]
  const usableMoves = def.moves.filter((m) => canUseMove(enemy, m))
  if (usableMoves.length === 0) return null

  const playerShieldPct = player.maxShields > 0 ? player.shields / player.maxShields : 0
  const enemyHullPct = enemy.hull / enemy.maxHull
  const enemyShieldPct = enemy.maxShields > 0 ? enemy.shields / enemy.maxShields : 0
  const enemyArmorPct = enemy.maxArmor > 0 ? enemy.armor / enemy.maxArmor : 0

  let bestMove = usableMoves[0]
  let bestScore = -Infinity

  for (const move of usableMoves) {
    let score = 0
    const { shieldMult, armorMult, hullMult } = getAffinities(move)

    if (move.baseDamage > 0) {
      const overchargeMult = hasStatus(enemy, 'weaponOvercharge') ? 1.35 : 1.0
      const expectedDmg = move.baseDamage * overchargeMult

      if (playerShieldPct >= 0.25) {
        score += expectedDmg * shieldMult * 1.15
        if (move.damageType === 'energy') score += 32
        if (move.drainReactor && player.reactor >= 25) score += 26
        if (move.damageType === 'kinetic' && shieldMult < 0.8) score -= 28
      } else {
        const targetMult = player.armor > 0 ? armorMult : hullMult
        score += expectedDmg * targetMult * 1.25
        if (move.damageType === 'kinetic') score += 45
        if (move.targetStatuses?.some((s) => s.id === 'plasmaBurn') && !hasStatus(player, 'plasmaBurn')) {
          score += 22
        }
      }

      // Lethal finish bonus
      const roughTotalEffective = player.shields + player.armor * 0.7 + player.hull
      if (expectedDmg * (playerShieldPct < 0.25 ? hullMult : shieldMult) >= roughTotalEffective * 0.88) {
        score += 125
      }

      if (move.targetStatuses) {
        for (const st of move.targetStatuses) {
          if (!hasStatus(player, st.id)) score += 16
        }
      }

      if (move.shieldLeechRatio && enemyShieldPct < 0.7) {
        score += 20
      }
    }

    if (move.damageType === 'utility') {
      if (move.oneTimeUse && move.restoreHull) {
        if (enemyHullPct < 0.55) score += 145
        else if (enemyHullPct < 0.72 && enemyShieldPct < 0.2) score += 95
        else score -= 45
      } else if (move.restoreHull) {
        // Borg Collective Regeneration
        if (enemyHullPct < 0.7 || enemyShieldPct < 0.35) score += 92
        else score -= 35
      }

      if (move.restoreShields && !move.restoreHull) {
        const missingShields = enemy.maxShields - enemy.shields
        if (enemyShieldPct < 0.35 || enemyHullPct < 0.45) {
          score += Math.min(missingShields, move.restoreShields) * 0.9 + 34
        } else if (enemyShieldPct < 0.62) {
          score += 25
        } else {
          score -= 28
        }
      }

      if (move.restoreArmor) {
        if (enemyHullPct < 0.55 || (enemyArmorPct < 0.5 && enemyShieldPct < 0.35)) {
          score += 80
        } else if (enemyArmorPct < 0.65) {
          score += 32
        } else {
          score -= 22
        }
      }

      if (move.selfStatuses?.some((s) => s.id === 'evasive' || s.id === 'cloakAmbush')) {
        if (hasStatus(enemy, 'evasive') || hasStatus(enemy, 'cloakAmbush')) {
          score -= 55
        } else if (enemyHullPct < 0.52) {
          score += 78
        } else {
          score += 42
        }
      }

      if (move.selfStatuses?.some((s) => s.id === 'weaponOvercharge' || s.id === 'targetLock')) {
        const alreadyBuffed =
          hasStatus(enemy, 'weaponOvercharge') || hasStatus(enemy, 'targetLock')
        if (alreadyBuffed) score -= 50
        else if (enemy.reactor - move.powerCost >= 20) score += 55
        else score += 20
      }
    }

    if (enemy.reactor - move.powerCost < 15 && score < 110) {
      score -= 10
    }

    score += (Math.random() - 0.5) * 16

    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }

  return bestMove
}
