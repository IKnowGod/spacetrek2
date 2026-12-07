import { SHIP_CLASSES } from '../data/ships'
import type { MoveDefinition, ShipBattleState } from '../types/game'
import { canUseMove, getAffinities, hasStatus } from './combatEngine'

/**
 * Smart tactical AI:
 * - Prioritizes Phaser / Energy weapons when player shields >= 25%
 * - Switches decisively to Photon/Quantum/Tricobalt Torpedoes when player shields < 25%
 * - Uses defensive buffs / saucer separation / shield reroutes when own hull or shields are low
 * - Evaluates lethal finishing opportunities & avoids redundant buffs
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

    // Estimate expected offensive impact
    if (move.baseDamage > 0) {
      const overchargeMult = hasStatus(enemy, 'weaponOvercharge') ? 1.35 : 1.0
      const expectedDmg = move.baseDamage * overchargeMult

      if (playerShieldPct >= 0.25) {
        // Player shields are high -> favor Energy / Shield-stripping / Phase-bypass weapons
        score += expectedDmg * shieldMult * 1.15
        if (move.damageType === 'energy') score += 32
        if (move.drainReactor && player.reactor >= 25) score += 26
        // Penalize standard kinetic torpedoes into thick shields
        if (move.damageType === 'kinetic' && shieldMult < 0.8) score -= 28
      } else {
        // Player shields below 25% -> switch to Torpedoes & Kinetic armor/hull breakers!
        const targetMult = player.armor > 0 ? armorMult : hullMult
        score += expectedDmg * targetMult * 1.25
        if (move.damageType === 'kinetic') score += 45
        if (move.targetStatuses?.some((s) => s.id === 'plasmaBurn') && !hasStatus(player, 'plasmaBurn')) {
          score += 20
        }
      }

      // Lethal finish bonus
      const roughTotalEffective = player.shields + player.armor * 0.7 + player.hull
      if (expectedDmg * (playerShieldPct < 0.25 ? hullMult : shieldMult) >= roughTotalEffective * 0.9) {
        score += 120
      }

      // Bonus for debuffs not yet on player
      if (move.targetStatuses) {
        for (const st of move.targetStatuses) {
          if (!hasStatus(player, st.id)) score += 16
        }
      }

      // Shield leech value when own shields are damaged
      if (move.shieldLeechRatio && enemyShieldPct < 0.7) {
        score += 18
      }
    }

    // Defensive / Utility evaluation
    if (move.damageType === 'utility') {
      // Emergency Saucer Separation when hurt
      if (move.oneTimeUse && move.restoreHull) {
        if (enemyHullPct < 0.55) {
          score += 145
        } else if (enemyHullPct < 0.72 && enemyShieldPct < 0.2) {
          score += 95
        } else {
          score -= 40 // Save it for an emergency!
        }
      }

      // Shield restores when shields are low
      if (move.restoreShields) {
        const missingShields = enemy.maxShields - enemy.shields
        if (enemyShieldPct < 0.35 || enemyHullPct < 0.45) {
          score += Math.min(missingShields, move.restoreShields) * 0.95 + 32
        } else if (enemyShieldPct < 0.65) {
          score += 28
        } else {
          score -= 25
        }
      }

      // Armor / Structural Integrity Field when hull or armor is pressured
      if (move.restoreArmor) {
        if (enemyHullPct < 0.55 || (enemyArmorPct < 0.5 && enemyShieldPct < 0.35)) {
          score += 82
        } else if (enemyArmorPct < 0.65) {
          score += 35
        } else {
          score -= 20
        }
      }

      // Evasive / Cloak buffs when hull low or setting up burst
      if (move.selfStatuses?.some((s) => s.id === 'evasive')) {
        if (hasStatus(enemy, 'evasive')) {
          score -= 50
        } else if (enemyHullPct < 0.5) {
          score += 78
        } else {
          score += 42
        }
      }

      // Weapon Overcharge / Target Lock when healthy and having enough reactor to follow up
      if (move.selfStatuses?.some((s) => s.id === 'weaponOvercharge' || s.id === 'targetLock')) {
        const alreadyBuffed =
          hasStatus(enemy, 'weaponOvercharge') || hasStatus(enemy, 'targetLock')
        if (alreadyBuffed) {
          score -= 45
        } else if (enemy.reactor - move.powerCost >= 20) {
          score += 56
        } else {
          score += 22
        }
      }
    }

    // Slight reactor conservation penalty if spending leaves < 15 power and move isn't lethal
    if (enemy.reactor - move.powerCost < 15 && score < 110) {
      score -= 10
    }

    // Controlled tactical unpredictability (+/- 8)
    score += (Math.random() - 0.5) * 16

    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }

  return bestMove
}
