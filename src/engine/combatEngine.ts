import { SHIP_CLASSES, STATUS_METADATA } from '../data/ships'
import type {
  CombatResolution,
  MoveDefinition,
  ShipBattleState,
  ShipClassId,
  StatusEffect,
  StatusEffectId,
} from '../types/game'

export function createShipBattleState(
  classId: ShipClassId,
  side: 'player' | 'enemy'
): ShipBattleState {
  const def = SHIP_CLASSES[classId]
  return {
    side,
    classId,
    name: side === 'enemy' ? getEnemyShipName(classId) : def.name,
    registry: side === 'enemy' ? getEnemyRegistry(classId) : def.registry,
    className: def.className,
    shields: def.maxShields,
    maxShields: def.maxShields,
    armor: def.maxArmor,
    maxArmor: def.maxArmor,
    hull: def.maxHull,
    maxHull: def.maxHull,
    reactor: def.maxReactor,
    maxReactor: def.maxReactor,
    reactorRegen: def.reactorRegen,
    shieldRegenPercent: def.shieldRegenPercent,
    baseEvasion: def.baseEvasion,
    statuses: [],
    usedOneTimeMoves: [],
    saucerSeparated: false,
  }
}

function getEnemyShipName(classId: ShipClassId): string {
  const rivalNames: Record<ShipClassId, string> = {
    defiant: 'USS Defiant-X',
    sovereign: 'USS Sovereign',
    odyssey: 'USS Yorktown',
    intrepid: 'USS Voyager',
    akira: 'USS Akira',
    prometheus: 'USS Cerberus',
  }
  return rivalNames[classId]
}

function getEnemyRegistry(classId: ShipClassId): string {
  const registries: Record<ShipClassId, string> = {
    defiant: 'NX-74205',
    sovereign: 'NCC-73811',
    odyssey: 'NCC-98300',
    intrepid: 'NCC-74656-B',
    akira: 'NCC-62497',
    prometheus: 'NX-74913',
  }
  return registries[classId]
}

export function hasStatus(ship: ShipBattleState, id: StatusEffectId): boolean {
  return ship.statuses.some((s) => s.id === id)
}

export function addOrRefreshStatus(
  statuses: StatusEffect[],
  id: StatusEffectId,
  turns: number
): StatusEffect[] {
  const meta = STATUS_METADATA[id]
  const existing = statuses.find((s) => s.id === id)
  if (existing) {
    return statuses.map((s) =>
      s.id === id ? { ...s, turnsRemaining: Math.max(s.turnsRemaining, turns) } : s
    )
  }
  return [
    ...statuses,
    {
      id,
      name: meta.name,
      shortLabel: meta.shortLabel,
      description: meta.description,
      turnsRemaining: turns,
      isBuff: meta.isBuff,
    },
  ]
}

export function getEffectiveEvasion(ship: ShipBattleState): number {
  let evasion = ship.baseEvasion
  if (hasStatus(ship, 'evasive')) evasion += 35
  if (hasStatus(ship, 'cloakAmbush')) evasion += 15
  return Math.min(72, evasion)
}

export function canUseMove(ship: ShipBattleState, move: MoveDefinition): boolean {
  if (ship.reactor < move.powerCost) return false
  if (move.oneTimeUse && ship.usedOneTimeMoves.includes(move.id)) return false
  return true
}

export function getAffinities(move: MoveDefinition): {
  shieldMult: number
  armorMult: number
  hullMult: number
} {
  if (move.damageType === 'energy') {
    return {
      shieldMult: move.shieldMultiplierOverride ?? 1.5,
      armorMult: move.armorMultiplierOverride ?? 0.75,
      hullMult: move.hullMultiplierOverride ?? 0.75,
    }
  }
  if (move.damageType === 'kinetic') {
    return {
      shieldMult: move.shieldMultiplierOverride ?? 0.5,
      armorMult: move.armorMultiplierOverride ?? 1.5,
      hullMult: move.hullMultiplierOverride ?? 1.25,
    }
  }
  return {
    shieldMult: move.shieldMultiplierOverride ?? 1.0,
    armorMult: move.armorMultiplierOverride ?? 0.75,
    hullMult: move.hullMultiplierOverride ?? 0.75,
  }
}

export function resolveMoveExecution(
  attackerIn: ShipBattleState,
  defenderIn: ShipBattleState,
  move: MoveDefinition
): {
  attacker: ShipBattleState
  defender: ShipBattleState
  resolution: CombatResolution
} {
  let attacker: ShipBattleState = {
    ...attackerIn,
    statuses: attackerIn.statuses.map((s) => ({ ...s })),
    usedOneTimeMoves: [...attackerIn.usedOneTimeMoves],
  }
  let defender: ShipBattleState = {
    ...defenderIn,
    statuses: defenderIn.statuses.map((s) => ({ ...s })),
    usedOneTimeMoves: [...defenderIn.usedOneTimeMoves],
  }

  // Spend Reactor Power & mark one-time moves
  attacker.reactor = Math.max(0, attacker.reactor - move.powerCost)
  if (move.oneTimeUse) {
    attacker.usedOneTimeMoves.push(move.id)
    if (move.id === 'emergency_saucer_sep') {
      attacker.saucerSeparated = true
    }
  }

  let shieldRestored = 0
  let armorRestored = 0
  let hullRestored = 0
  let reactorRestored = 0
  let reactorDrained = 0
  let cleansedDebuffs = false
  const appliedSelfStatuses: StatusEffectId[] = []
  const appliedTargetStatuses: StatusEffectId[] = []

  // Cleanse debuffs if applicable
  if (move.cleansesDebuffs) {
    const before = attacker.statuses.length
    attacker.statuses = attacker.statuses.filter((s) => s.isBuff)
    if (attacker.statuses.length < before) cleansedDebuffs = true
  }

  // Self instant restores
  if (move.restoreShields) {
    const before = attacker.shields
    attacker.shields = Math.min(attacker.maxShields, attacker.shields + move.restoreShields)
    shieldRestored += Math.round(attacker.shields - before)
  }
  if (move.restoreArmor) {
    const before = attacker.armor
    attacker.armor = Math.min(attacker.maxArmor, attacker.armor + move.restoreArmor)
    armorRestored += Math.round(attacker.armor - before)
  }
  if (move.restoreHull) {
    const before = attacker.hull
    attacker.hull = Math.min(attacker.maxHull, attacker.hull + move.restoreHull)
    hullRestored += Math.round(attacker.hull - before)
  }
  if (move.restoreReactor) {
    const before = attacker.reactor
    attacker.reactor = Math.min(attacker.maxReactor, attacker.reactor + move.restoreReactor)
    reactorRestored += Math.round(attacker.reactor - before)
  }

  // Self status applications
  if (move.selfStatuses) {
    for (const st of move.selfStatuses) {
      attacker.statuses = addOrRefreshStatus(attacker.statuses, st.id, st.turns)
      appliedSelfStatuses.push(st.id)
    }
  }

  // Pure utility move without offensive component
  if (move.baseDamage <= 0 && (!move.targetStatuses || move.targetStatuses.length === 0)) {
    const parts: string[] = []
    if (shieldRestored > 0) parts.push(`+${shieldRestored} Shields`)
    if (armorRestored > 0) parts.push(`+${armorRestored} Armor`)
    if (hullRestored > 0) parts.push(`+${hullRestored} Hull`)
    if (appliedSelfStatuses.length > 0) {
      parts.push(appliedSelfStatuses.map((id) => STATUS_METADATA[id].name).join(' & '))
    }
    const summaryLine = `${attacker.name} engaged ${move.name}${parts.length ? ` (${parts.join(', ')})` : ''}.`

    return {
      attacker,
      defender,
      resolution: {
        hit: true,
        isCrit: false,
        shieldDamage: 0,
        armorDamage: 0,
        hullDamage: 0,
        totalDamage: 0,
        shieldRestored,
        armorRestored,
        hullRestored,
        reactorRestored,
        reactorDrained: 0,
        appliedSelfStatuses,
        appliedTargetStatuses,
        cleansedDebuffs,
        heavyImpact: move.vfx === 'saucer_separation',
        summaryLine,
      },
    }
  }

  // Offensive Accuracy vs Evasion check
  const defenderEvasion = getEffectiveEvasion(defender)
  const accuracyBonus = hasStatus(attacker, 'targetLock') ? 20 : 0
  const hitChance = Math.max(35, Math.min(100, move.accuracy + accuracyBonus - defenderEvasion))
  const hit = Math.random() * 100 <= hitChance

  // Cloak Ambush is consumed when making an attack
  const hadCloakAmbush = hasStatus(attacker, 'cloakAmbush')
  if (hadCloakAmbush) {
    attacker.statuses = attacker.statuses.filter((s) => s.id !== 'cloakAmbush')
  }

  if (!hit) {
    return {
      attacker,
      defender,
      resolution: {
        hit: false,
        isCrit: false,
        shieldDamage: 0,
        armorDamage: 0,
        hullDamage: 0,
        totalDamage: 0,
        shieldRestored,
        armorRestored,
        hullRestored,
        reactorRestored,
        reactorDrained: 0,
        appliedSelfStatuses,
        appliedTargetStatuses,
        cleansedDebuffs,
        heavyImpact: false,
        summaryLine: `${attacker.name} fired ${move.name} — ${defender.name} evaded the salvo!`,
      },
    }
  }

  // Critical hit roll
  let critChance = move.critChance
  if (hasStatus(attacker, 'targetLock')) critChance += 25
  if (hadCloakAmbush) critChance += 25
  const isCrit = move.baseDamage > 0 && Math.random() * 100 <= Math.min(85, critChance)

  // Raw damage calculation with subtle +/- 6% variance
  const variance = 0.94 + Math.random() * 0.12
  let rawDamage = move.baseDamage * variance
  if (hasStatus(attacker, 'weaponOvercharge')) rawDamage *= 1.35
  if (isCrit) rawDamage *= 1.5

  const { shieldMult, armorMult, hullMult } = getAffinities(move)
  const shieldHardeningFactor = hasStatus(defender, 'shieldHardening') ? 0.75 : 1.0
  const sifFactor = hasStatus(defender, 'reinforcedHull') ? 0.75 : 1.0

  let shieldDamage = 0
  let armorDamage = 0
  let hullDamage = 0
  let remainingRaw = rawDamage

  // Step 1: Shields absorb incoming damage first
  if (defender.shields > 0 && remainingRaw > 0) {
    const effectiveVsShield = remainingRaw * shieldMult * shieldHardeningFactor
    if (effectiveVsShield <= defender.shields) {
      shieldDamage = Math.round(effectiveVsShield)
      defender.shields = Math.max(0, defender.shields - shieldDamage)
      remainingRaw = 0
    } else {
      shieldDamage = Math.round(defender.shields)
      const fractionConsumed = defender.shields / effectiveVsShield
      defender.shields = 0
      remainingRaw = remainingRaw * Math.max(0, 1 - fractionConsumed)
    }
  }

  // Step 2: Ablative Armor reduces incoming hull damage by flat + percentage until stripped
  if (defender.armor > 0 && remainingRaw > 0) {
    // Flat reduction (8) + 25% damage mitigation while armor holds
    const flatReduced = Math.max(4, remainingRaw - 8)
    const mitigated = flatReduced * 0.75 * sifFactor

    // Armor takes kinetic/energy wear
    const armorWear = Math.round(remainingRaw * armorMult * sifFactor * 0.8)
    const actualArmorLost = Math.min(defender.armor, armorWear)
    armorDamage = actualArmorLost
    defender.armor = Math.max(0, defender.armor - actualArmorLost)

    if (defender.armor > 0) {
      // Armor held: only 35% of mitigated hit bleeds through to hull
      hullDamage = Math.max(2, Math.round(mitigated * hullMult * 0.35))
      defender.hull = Math.max(0, defender.hull - hullDamage)
      remainingRaw = 0
    } else {
      // Armor shattered on this hit! Remaining energy hits exposed hull
      const armorFraction = armorWear > 0 ? actualArmorLost / armorWear : 1
      const bleedRaw = remainingRaw * Math.max(0.25, 1 - armorFraction * 0.65)
      hullDamage = Math.round(bleedRaw * hullMult * sifFactor)
      defender.hull = Math.max(0, defender.hull - hullDamage)
      remainingRaw = 0
    }
  } else if (remainingRaw > 0) {
    // Step 3: Exposed Hull
    hullDamage = Math.round(remainingRaw * hullMult * sifFactor)
    defender.hull = Math.max(0, defender.hull - hullDamage)
  }

  const totalDamage = shieldDamage + armorDamage + hullDamage

  // Shield leech (e.g. Prometheus Regenerative Phaser Matrix)
  if (move.shieldLeechRatio && totalDamage > 0) {
    const leech = Math.round(totalDamage * move.shieldLeechRatio)
    const before = attacker.shields
    attacker.shields = Math.min(attacker.maxShields, attacker.shields + leech)
    shieldRestored += Math.round(attacker.shields - before)
  }

  // Reactor siphon (e.g. Intrepid Tachyon Drain Beam)
  if (move.drainReactor && move.drainReactor > 0) {
    const drained = Math.min(defender.reactor, move.drainReactor)
    defender.reactor = Math.max(0, defender.reactor - drained)
    reactorDrained = drained
    if (drained > 0) {
      const before = attacker.reactor
      attacker.reactor = Math.min(attacker.maxReactor, attacker.reactor + drained)
      reactorRestored += Math.round(attacker.reactor - before)
    }
  }

  // Apply debuffs to target on hit
  if (move.targetStatuses) {
    for (const st of move.targetStatuses) {
      defender.statuses = addOrRefreshStatus(defender.statuses, st.id, st.turns)
      appliedTargetStatuses.push(st.id)
    }
  }

  // Build concise tactical summary
  const hitParts: string[] = []
  if (shieldDamage > 0) hitParts.push(`${shieldDamage} Shld`)
  if (armorDamage > 0) hitParts.push(`${armorDamage} Arm`)
  if (hullDamage > 0) hitParts.push(`${hullDamage} Hull`)
  const critTag = isCrit ? 'CRITICAL! ' : ''
  const summaryLine = `${critTag}${attacker.name}'s ${move.name} hit ${defender.name} (${hitParts.join(' • ') || 'disrupted'}).`

  return {
    attacker,
    defender,
    resolution: {
      hit: true,
      isCrit,
      shieldDamage,
      armorDamage,
      hullDamage,
      totalDamage,
      shieldRestored,
      armorRestored,
      hullRestored,
      reactorRestored,
      reactorDrained,
      appliedSelfStatuses,
      appliedTargetStatuses,
      cleansedDebuffs,
      heavyImpact: Boolean(isCrit || move.heavyImpact || hullDamage >= 60),
      summaryLine,
    },
  }
}

/** End-of-turn shield regen, reactor regen, Plasma Burn DoT, and status tick-down */
export function processEndOfTurn(shipIn: ShipBattleState): {
  ship: ShipBattleState
  shieldRegen: number
  reactorRegen: number
  burnDamage: number
} {
  const ship: ShipBattleState = {
    ...shipIn,
    statuses: shipIn.statuses.map((s) => ({ ...s })),
  }

  if (ship.hull <= 0) {
    return { ship, shieldRegen: 0, reactorRegen: 0, burnDamage: 0 }
  }

  // Plasma Burn DoT
  let burnDamage = 0
  if (hasStatus(ship, 'plasmaBurn')) {
    burnDamage = 24
    if (ship.armor > 0) {
      const toArmor = Math.min(ship.armor, 14)
      ship.armor -= toArmor
      ship.hull = Math.max(0, ship.hull - (burnDamage - toArmor))
    } else {
      ship.hull = Math.max(0, ship.hull - burnDamage)
    }
  }

  if (ship.hull <= 0) {
    return { ship, shieldRegen: 0, reactorRegen: 0, burnDamage }
  }

  // Shield regeneration (small percentage at end of each turn)
  const hardenedBonus = hasStatus(ship, 'shieldHardening') ? 0.03 : 0
  const rawShieldRegen = Math.round(ship.maxShields * (ship.shieldRegenPercent + hardenedBonus))
  const shieldsBefore = ship.shields
  ship.shields = Math.min(ship.maxShields, ship.shields + rawShieldRegen)
  const shieldRegen = Math.round(ship.shields - shieldsBefore)

  // Reactor power regeneration (reduced by Subsystem Breach, boosted by Auxiliary Surge)
  let regen = ship.reactorRegen
  if (hasStatus(ship, 'subsystemBreach')) regen = Math.max(10, regen - 10)
  if (hasStatus(ship, 'reactorSurge')) regen += 20
  const reactorBefore = ship.reactor
  ship.reactor = Math.min(ship.maxReactor, ship.reactor + regen)
  const reactorRegen = Math.round(ship.reactor - reactorBefore)

  // Tick down statuses
  ship.statuses = ship.statuses
    .map((s) => ({ ...s, turnsRemaining: s.turnsRemaining - 1 }))
    .filter((s) => s.turnsRemaining > 0)

  return { ship, shieldRegen, reactorRegen, burnDamage }
}
