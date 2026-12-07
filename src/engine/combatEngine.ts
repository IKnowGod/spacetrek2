import { ESCORT_TEMPLATES, SHIP_CLASSES, STATUS_METADATA } from '../data/ships'
import type {
  AnomalyId,
  CombatResolution,
  EscortRoleId,
  MoveDefinition,
  ShipBattleState,
  ShipClassId,
  StatusEffect,
  StatusEffectId,
  UpgradeId,
} from '../types/game'

export function createShipBattleState(
  classId: ShipClassId,
  side: 'player' | 'enemy',
  slotIndex = 0,
  scaleFactor = 1,
  playerUpgrades: UpgradeId[] = []
): ShipBattleState {
  const def = SHIP_CLASSES[classId]
  const scale = side === 'enemy' ? scaleFactor : 1

  let maxShields = Math.round(def.maxShields * scale)
  let maxArmor = Math.round(def.maxArmor * scale)
  let maxHull = Math.round(def.maxHull * scale)
  let reactorRegen = def.reactorRegen
  let baseEvasion = def.baseEvasion
  let startingOverdrive = 0

  if (side === 'player' && slotIndex === 0) {
    if (playerUpgrades.includes('polarized_plating')) maxArmor += 60
    if (playerUpgrades.includes('reinforced_bulkheads')) maxHull += 85
    if (playerUpgrades.includes('aux_warp_core')) {
      reactorRegen += 12
      startingOverdrive = 30
    }
    if (playerUpgrades.includes('impulse_overhaul')) baseEvasion += 14
  }

  const suffix = slotIndex > 0 ? `-${slotIndex + 1}` : ''

  return {
    uid: `${side}-${slotIndex}-${classId}-${Math.random().toString(36).slice(2, 6)}`,
    side,
    slotIndex,
    isFlagship: slotIndex === 0,
    classId,
    faction: def.faction,
    isBoss: def.isBoss,
    name: `${side === 'enemy' && def.playable ? getRivalFederationName(classId) : def.name}${suffix}`,
    registry: side === 'enemy' && def.playable ? getRivalFederationRegistry(classId) : def.registry,
    className: def.className,
    shields: maxShields,
    maxShields,
    armor: maxArmor,
    maxArmor,
    hull: maxHull,
    maxHull,
    reactor: def.maxReactor,
    maxReactor: def.maxReactor,
    reactorRegen,
    shieldRegenPercent: def.shieldRegenPercent,
    baseEvasion,
    overdriveRate: def.overdriveRate ?? 1.0,
    overdrive: startingOverdrive,
    stance: 'weapons',
    statuses: [],
    usedOneTimeMoves: [],
    saucerSeparated: false,
    firstAttackDone: false,
  }
}

const ALT_ESCORT_NAMES: Record<EscortRoleId, string[]> = {
  saber_phaser: ['USS Yeager', 'USS Monitor', 'USS Saber'],
  defiant_raider: ['USS Sao Paulo', 'USS Valiant-II', 'USS Chimera'],
  intrepid_medic: ['USS Equinox', 'USS Bellerophon', 'USS Nova'],
  akira_carrier: ['USS Rabin', 'USS Spector', 'USS Lexington'],
}

export function createEscortWingmanState(
  roleId: EscortRoleId,
  slotIndex: number,
  existingNames: string[] = []
): ShipBattleState {
  const tmpl = ESCORT_TEMPLATES[roleId]
  const pool = ALT_ESCORT_NAMES[roleId]
  const uniqueName = pool.find((n) => !existingNames.includes(n)) ?? `${tmpl.name}-${slotIndex + 1}`
  return {
    uid: `player-escort-${slotIndex}-${roleId}-${Math.random().toString(36).slice(2, 6)}`,
    side: 'player',
    slotIndex,
    isFlagship: false,
    escortRole: roleId,
    classId: tmpl.shipClassId,
    faction: 'federation',
    name: uniqueName,
    registry: `ESC-${slotIndex + 1}`,
    className: tmpl.roleLabel,
    shields: tmpl.maxShields,
    maxShields: tmpl.maxShields,
    armor: tmpl.maxArmor,
    maxArmor: tmpl.maxArmor,
    hull: tmpl.maxHull,
    maxHull: tmpl.maxHull,
    reactor: 100,
    maxReactor: 100,
    reactorRegen: 25,
    shieldRegenPercent: 0.08,
    baseEvasion: 15,
    overdriveRate: 1,
    overdrive: 0,
    stance: 'weapons',
    statuses: [],
    usedOneTimeMoves: [],
    saucerSeparated: false,
    firstAttackDone: false,
  }
}

export function applyUpgradeToFlagship(
  prevShip: ShipBattleState,
  newUpgrade: UpgradeId,
  allUpgrades: UpgradeId[]
): ShipBattleState {
  const ship: ShipBattleState = {
    ...prevShip,
    statuses: [],
    usedOneTimeMoves: [],
    saucerSeparated: false,
    firstAttackDone: false,
    reactor: prevShip.maxReactor,
    overdrive: Math.max(prevShip.overdrive, allUpgrades.includes('aux_warp_core') ? 30 : 15),
  }

  if (newUpgrade === 'polarized_plating') {
    ship.maxArmor += 60
    ship.armor = Math.min(ship.maxArmor, ship.armor + 60)
  } else if (newUpgrade === 'reinforced_bulkheads') {
    ship.maxHull += 85
    ship.hull = Math.min(ship.maxHull, ship.hull + 95)
  } else if (newUpgrade === 'aux_warp_core') {
    ship.reactorRegen += 12
    ship.overdrive = Math.min(100, Math.max(ship.overdrive, 30))
  } else if (newUpgrade === 'impulse_overhaul') {
    ship.baseEvasion += 14
  }

  return ship
}

export function fieldRepairFleet(fleet: ShipBattleState[], hullRestorePct = 0.25): ShipBattleState[] {
  return fleet
    .filter((s) => s.isFlagship || s.hull > 0)
    .map((s) => ({
      ...s,
      statuses: [],
      usedOneTimeMoves: [],
      saucerSeparated: false,
      firstAttackDone: false,
      reactor: s.maxReactor,
      shields: s.maxShields,
      armor: Math.min(s.maxArmor, Math.round(s.armor + s.maxArmor * 0.65)),
      hull: Math.max(1, Math.min(s.maxHull, Math.round(s.hull + s.maxHull * hullRestorePct))),
    }))
}

function getRivalFederationName(classId: ShipClassId): string {
  const rivalNames: Partial<Record<ShipClassId, string>> = {
    defiant: 'USS Defiant-X',
    sovereign: 'USS Sovereign',
    odyssey: 'USS Yorktown',
    intrepid: 'USS Voyager',
    akira: 'USS Akira',
    prometheus: 'USS Cerberus',
  }
  return rivalNames[classId] ?? SHIP_CLASSES[classId].name
}

function getRivalFederationRegistry(classId: ShipClassId): string {
  const registries: Partial<Record<ShipClassId, string>> = {
    defiant: 'NX-74205',
    sovereign: 'NCC-73811',
    odyssey: 'NCC-98300',
    intrepid: 'NCC-74656-B',
    akira: 'NCC-62497',
    prometheus: 'NX-74913',
  }
  return registries[classId] ?? SHIP_CLASSES[classId].registry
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

export function getEffectiveMoveCost(
  ship: ShipBattleState,
  move: MoveDefinition,
  upgrades: UpgradeId[] = []
): number {
  if (move.isUltimate) return 0
  let cost = move.powerCost
  if (ship.side === 'player' && move.damageType === 'kinetic' && upgrades.includes('autoloading_bays')) {
    cost = Math.max(10, cost - 10)
  }
  return cost
}

export function getEffectiveEvasion(ship: ShipBattleState, anomaly: AnomalyId = 'clear_space'): number {
  let evasion = ship.baseEvasion
  if (ship.side === 'player' && ship.isFlagship) {
    if (ship.stance === 'weapons') evasion -= 10
    if (ship.stance === 'impulse') evasion += 18
  }
  if (hasStatus(ship, 'evasive')) evasion += 35
  if (hasStatus(ship, 'cloakAmbush')) evasion += 20
  if (anomaly === 'mutara_nebula' || anomaly === 'asteroid_field') evasion += 8
  return Math.max(0, Math.min(76, evasion))
}

export function canUseMove(
  ship: ShipBattleState,
  move: MoveDefinition,
  upgrades: UpgradeId[] = []
): boolean {
  if (move.isUltimate) return ship.overdrive >= 100
  const cost = getEffectiveMoveCost(ship, move, upgrades)
  if (ship.reactor < cost) return false
  if (move.oneTimeUse && ship.usedOneTimeMoves.includes(move.id)) return false
  return true
}

export function getAffinities(
  move: MoveDefinition,
  attackerIsPlayer = false,
  playerUpgrades: UpgradeId[] = []
): {
  shieldMult: number
  armorMult: number
  hullMult: number
} {
  let shieldMult =
    move.damageType === 'energy'
      ? (move.shieldMultiplierOverride ?? 1.5)
      : move.damageType === 'kinetic'
        ? (move.shieldMultiplierOverride ?? 0.5)
        : (move.shieldMultiplierOverride ?? 1.0)

  const armorMult =
    move.damageType === 'energy'
      ? (move.armorMultiplierOverride ?? 0.75)
      : move.damageType === 'kinetic'
        ? (move.armorMultiplierOverride ?? 1.5)
        : (move.armorMultiplierOverride ?? 0.75)

  const hullMult =
    move.damageType === 'energy'
      ? (move.hullMultiplierOverride ?? 0.75)
      : move.damageType === 'kinetic'
        ? (move.hullMultiplierOverride ?? 1.25)
        : (move.hullMultiplierOverride ?? 0.75)

  if (attackerIsPlayer && move.damageType === 'kinetic' && playerUpgrades.includes('phase_modulators')) {
    shieldMult = Math.min(1.35, shieldMult + 0.4)
  }

  return { shieldMult, armorMult, hullMult }
}

export function resolveMoveExecution(
  attackerIn: ShipBattleState,
  defenderIn: ShipBattleState,
  move: MoveDefinition,
  options?: {
    playerUpgrades?: UpgradeId[]
    anomaly?: AnomalyId
    damageScale?: number // e.g. 0.5 for AoE splash hits
    skipResourceSpend?: boolean
  }
): {
  attacker: ShipBattleState
  defender: ShipBattleState
  resolution: CombatResolution
} {
  const playerUpgrades = options?.playerUpgrades ?? []
  const anomaly = options?.anomaly ?? 'clear_space'
  const damageScale = options?.damageScale ?? 1.0
  const attackerIsPlayer = attackerIn.side === 'player'
  const defenderIsPlayer = defenderIn.side === 'player'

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

  if (!options?.skipResourceSpend) {
    if (move.isUltimate) {
      attacker.overdrive = 0
    } else {
      const cost = getEffectiveMoveCost(attacker, move, attackerIsPlayer ? playerUpgrades : [])
      attacker.reactor = Math.max(0, attacker.reactor - cost)
    }

    if (move.oneTimeUse) {
      attacker.usedOneTimeMoves.push(move.id)
      if (move.id === 'emergency_saucer_sep') {
        attacker.saucerSeparated = true
      }
    }
  }

  let shieldRestored = 0
  let armorRestored = 0
  let hullRestored = 0
  let reactorRestored = 0
  let reactorDrained = 0
  let cleansedDebuffs = false
  let overdriveGainedAttacker = 0
  let overdriveGainedDefender = 0
  const appliedSelfStatuses: StatusEffectId[] = []
  const appliedTargetStatuses: StatusEffectId[] = []

  if (!options?.skipResourceSpend) {
    if (move.cleansesDebuffs) {
      const before = attacker.statuses.length
      attacker.statuses = attacker.statuses.filter((s) => s.isBuff)
      if (attacker.statuses.length < before) cleansedDebuffs = true
    }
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
    if (move.selfStatuses) {
      for (const st of move.selfStatuses) {
        attacker.statuses = addOrRefreshStatus(attacker.statuses, st.id, st.turns)
        appliedSelfStatuses.push(st.id)
      }
    }
  }

  if (move.baseDamage <= 0 && (!move.targetStatuses || move.targetStatuses.length === 0)) {
    if (attackerIsPlayer && attacker.isFlagship && !move.isUltimate) {
      overdriveGainedAttacker = Math.round((anomaly === 'tachyon_rift' ? 22 : 15) * attacker.overdriveRate)
      attacker.overdrive = Math.min(100, attacker.overdrive + overdriveGainedAttacker)
    }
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
        shieldBreakTriggered: false,
        shieldBreakBonusDmg: 0,
        reflectedDamage: 0,
        shieldRestored,
        armorRestored,
        hullRestored,
        reactorRestored,
        reactorDrained: 0,
        overdriveGainedAttacker,
        overdriveGainedDefender: 0,
        appliedSelfStatuses,
        appliedTargetStatuses,
        cleansedDebuffs,
        heavyImpact: move.vfx === 'saucer_separation',
        summaryLine,
      },
    }
  }

  const defenderEvasion = getEffectiveEvasion(defender, anomaly)
  let accuracyBonus = hasStatus(attacker, 'targetLock') ? 22 : 0
  if (attackerIsPlayer && playerUpgrades.includes('targeting_subroutines')) accuracyBonus += 12
  if (anomaly === 'mutara_nebula') accuracyBonus -= 10
  const hitChance = move.isUltimate
    ? 100
    : Math.max(35, Math.min(100, move.accuracy + accuracyBonus - defenderEvasion))
  const hit = Math.random() * 100 <= hitChance

  const hadCloakAmbush = hasStatus(attacker, 'cloakAmbush')
  if (hadCloakAmbush && !options?.skipResourceSpend) {
    attacker.statuses = attacker.statuses.filter((s) => s.id !== 'cloakAmbush')
  }

  const wasStaggered = hasStatus(attacker, 'staggered')
  if (wasStaggered && !options?.skipResourceSpend) {
    attacker.statuses = attacker.statuses.filter((s) => s.id !== 'staggered')
  }

  if (!hit) {
    if (defenderIsPlayer && defender.isFlagship && playerUpgrades.includes('impulse_overhaul')) {
      defender.reactor = Math.min(defender.maxReactor, defender.reactor + 20)
      defender.overdrive = Math.min(100, defender.overdrive + 25)
      overdriveGainedDefender = 25
    } else if (defenderIsPlayer && defender.isFlagship) {
      defender.overdrive = Math.min(100, defender.overdrive + 14)
      overdriveGainedDefender = 14
    }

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
        shieldBreakTriggered: false,
        shieldBreakBonusDmg: 0,
        reflectedDamage: 0,
        shieldRestored,
        armorRestored,
        hullRestored,
        reactorRestored,
        reactorDrained: 0,
        overdriveGainedAttacker: 0,
        overdriveGainedDefender,
        appliedSelfStatuses,
        appliedTargetStatuses,
        cleansedDebuffs,
        heavyImpact: false,
        summaryLine: `${attacker.name} fired ${move.name} — ${defender.name} evaded!`,
      },
    }
  }

  const isAlphaProtocol =
    attackerIsPlayer &&
    attacker.isFlagship &&
    !attacker.firstAttackDone &&
    !options?.skipResourceSpend &&
    playerUpgrades.includes('tactical_alpha')
  if (!options?.skipResourceSpend) attacker.firstAttackDone = true

  let critChance = move.critChance
  if (attackerIsPlayer && attacker.isFlagship && attacker.stance === 'weapons') critChance += 10
  if (attackerIsPlayer && playerUpgrades.includes('targeting_subroutines')) critChance += 18
  if (anomaly === 'asteroid_field' && move.damageType === 'kinetic') critChance += 20
  if (hasStatus(attacker, 'targetLock')) critChance += 25
  if (hadCloakAmbush) critChance += 35
  const isCrit =
    move.baseDamage > 0 &&
    Boolean(move.guaranteedCrit || isAlphaProtocol || Math.random() * 100 <= Math.min(90, critChance))

  const variance = 0.94 + Math.random() * 0.12
  let rawDamage = move.baseDamage * damageScale * variance

  if (attackerIsPlayer && attacker.isFlagship) {
    if (attacker.stance === 'weapons') rawDamage *= 1.25
    else rawDamage *= 0.9
    if (move.damageType === 'kinetic' && playerUpgrades.includes('autoloading_bays')) {
      rawDamage *= 1.2
    }
    if (isAlphaProtocol) rawDamage *= 1.45
  }

  if (anomaly === 'ion_storm' && move.damageType === 'energy') rawDamage *= 1.25
  if (hasStatus(attacker, 'weaponOvercharge')) rawDamage *= 1.35
  if (wasStaggered) rawDamage *= 0.6
  if (hasStatus(defender, 'flanked')) rawDamage *= 1.2
  if (isCrit) rawDamage *= 1.5

  // Borg Adaptation (30% mitigation; bypassed by Ultimates or switching damage type!)
  if (!move.isUltimate) {
    if (move.damageType === 'energy' && hasStatus(defender, 'adaptedEnergy')) {
      rawDamage *= 0.7
    } else if (move.damageType === 'kinetic' && hasStatus(defender, 'adaptedKinetic')) {
      rawDamage *= 0.7
    }
  }

  const { shieldMult, armorMult, hullMult } = getAffinities(
    move,
    attackerIsPlayer,
    attackerIsPlayer ? playerUpgrades : []
  )

  let shieldDefenseFactor = hasStatus(defender, 'shieldHardening') ? 0.75 : 1.0
  if (defenderIsPlayer && defender.isFlagship && defender.stance === 'shields') {
    shieldDefenseFactor *= 0.75
  }

  let hullDefenseFactor = hasStatus(defender, 'reinforcedHull') ? 0.75 : 1.0
  if (defenderIsPlayer && playerUpgrades.includes('polarized_plating')) hullDefenseFactor *= 0.85

  const hadShieldsBefore = defender.shields > 0
  let shieldDamage = 0
  let armorDamage = 0
  let hullDamage = 0
  let remainingRaw = rawDamage

  if (defender.shields > 0 && remainingRaw > 0) {
    const effectiveVsShield = remainingRaw * shieldMult * shieldDefenseFactor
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

  if (defender.armor > 0 && remainingRaw > 0) {
    const flatReduced = Math.max(4, remainingRaw - 8)
    const mitigated = flatReduced * 0.75 * hullDefenseFactor

    const armorWear = Math.round(remainingRaw * armorMult * hullDefenseFactor * 0.8)
    const actualArmorLost = Math.min(defender.armor, armorWear)
    armorDamage = actualArmorLost
    defender.armor = Math.max(0, defender.armor - actualArmorLost)

    if (defender.armor > 0) {
      hullDamage = Math.max(2, Math.round(mitigated * hullMult * 0.35))
      defender.hull = Math.max(0, defender.hull - hullDamage)
      remainingRaw = 0
    } else {
      const armorFraction = armorWear > 0 ? actualArmorLost / armorWear : 1
      const bleedRaw = remainingRaw * Math.max(0.25, 1 - armorFraction * 0.65)
      hullDamage = Math.round(bleedRaw * hullMult * hullDefenseFactor)
      defender.hull = Math.max(0, defender.hull - hullDamage)
      remainingRaw = 0
    }
  } else if (remainingRaw > 0) {
    hullDamage = Math.round(remainingRaw * hullMult * hullDefenseFactor)
    defender.hull = Math.max(0, defender.hull - hullDamage)
  }

  let shieldBreakTriggered = false
  let shieldBreakBonusDmg = 0
  if (hadShieldsBefore && defender.shields <= 0 && defender.hull > 0) {
    shieldBreakTriggered = true
    defender.statuses = addOrRefreshStatus(defender.statuses, 'staggered', 1)
    appliedTargetStatuses.push('staggered')

    if (!options?.skipResourceSpend) {
      const beforeR = attacker.reactor
      attacker.reactor = Math.min(attacker.maxReactor, attacker.reactor + 25)
      reactorRestored += Math.round(attacker.reactor - beforeR)
      if (attackerIsPlayer && attacker.isFlagship && !move.isUltimate) {
        overdriveGainedAttacker += Math.round(25 * attacker.overdriveRate)
      }
    }

    if (attackerIsPlayer && playerUpgrades.includes('quantum_harmonics')) {
      shieldBreakBonusDmg = 65
      if (defender.armor > 0) {
        const armHit = Math.min(defender.armor, 35)
        defender.armor -= armHit
        armorDamage += armHit
        const rem = shieldBreakBonusDmg - armHit
        defender.hull = Math.max(0, defender.hull - rem)
        hullDamage += rem
      } else {
        defender.hull = Math.max(0, defender.hull - shieldBreakBonusDmg)
        hullDamage += shieldBreakBonusDmg
      }
    }
  }

  const totalDamage = shieldDamage + armorDamage + hullDamage

  let reflectedDamage = 0
  if (defenderIsPlayer && shieldDamage > 0 && playerUpgrades.includes('feedback_shields')) {
    reflectedDamage = Math.max(6, Math.round(shieldDamage * 0.3))
    if (attacker.shields > 0) {
      const toS = Math.min(attacker.shields, reflectedDamage)
      attacker.shields -= toS
      const rem = reflectedDamage - toS
      if (rem > 0) attacker.hull = Math.max(0, attacker.hull - rem)
    } else {
      attacker.hull = Math.max(0, attacker.hull - reflectedDamage)
    }
  }

  let leechRatio = move.shieldLeechRatio ?? 0
  if (attackerIsPlayer && move.damageType === 'energy' && playerUpgrades.includes('vampiric_deflector')) {
    leechRatio += 0.18
  }
  if (leechRatio > 0 && totalDamage > 0) {
    const leech = Math.round(totalDamage * leechRatio)
    const before = attacker.shields
    attacker.shields = Math.min(attacker.maxShields, attacker.shields + leech)
    shieldRestored += Math.round(attacker.shields - before)
  }

  if (attackerIsPlayer && attacker.isFlagship && isCrit && playerUpgrades.includes('overclocked_capacitors')) {
    const beforeR = attacker.reactor
    attacker.reactor = Math.min(attacker.maxReactor, attacker.reactor + 15)
    reactorRestored += Math.round(attacker.reactor - beforeR)
    if (!move.isUltimate) overdriveGainedAttacker += 20
  }

  if (move.drainReactor && move.drainReactor > 0 && !options?.skipResourceSpend) {
    const drained = Math.min(defender.reactor, move.drainReactor)
    defender.reactor = Math.max(0, defender.reactor - drained)
    reactorDrained = drained
    if (drained > 0) {
      const before = attacker.reactor
      attacker.reactor = Math.min(attacker.maxReactor, attacker.reactor + drained)
      reactorRestored += Math.round(attacker.reactor - before)
    }
  }

  if (move.targetStatuses) {
    for (const st of move.targetStatuses) {
      defender.statuses = addOrRefreshStatus(defender.statuses, st.id, st.turns)
      if (!appliedTargetStatuses.includes(st.id)) appliedTargetStatuses.push(st.id)
    }
  }

  if (attackerIsPlayer && move.baseDamage > 0) {
    if (move.damageType === 'energy' && playerUpgrades.includes('subspace_coils')) {
      defender.statuses = addOrRefreshStatus(defender.statuses, 'subsystemBreach', 2)
      if (!appliedTargetStatuses.includes('subsystemBreach')) {
        appliedTargetStatuses.push('subsystemBreach')
      }
    }
    if (playerUpgrades.includes('plasma_catalyst') && Math.random() < 0.45) {
      defender.statuses = addOrRefreshStatus(defender.statuses, 'plasmaBurn', 2)
      if (!appliedTargetStatuses.includes('plasmaBurn')) {
        appliedTargetStatuses.push('plasmaBurn')
      }
    }
  }

  if (defender.classId === 'borg_cube' && defender.hull > 0 && move.baseDamage > 0) {
    if (move.damageType === 'energy') {
      defender.statuses = defender.statuses.filter((s) => s.id !== 'adaptedKinetic')
      defender.statuses = addOrRefreshStatus(defender.statuses, 'adaptedEnergy', 2)
    } else if (move.damageType === 'kinetic') {
      defender.statuses = defender.statuses.filter((s) => s.id !== 'adaptedEnergy')
      defender.statuses = addOrRefreshStatus(defender.statuses, 'adaptedKinetic', 2)
    }
  }

  const riftMult = anomaly === 'tachyon_rift' ? 1.3 : 1.0
  if (attackerIsPlayer && attacker.isFlagship && !move.isUltimate && !options?.skipResourceSpend) {
    overdriveGainedAttacker += Math.round((16 + Math.min(20, totalDamage * 0.14)) * riftMult * attacker.overdriveRate)
    attacker.overdrive = Math.min(100, attacker.overdrive + overdriveGainedAttacker)
  }
  if (defenderIsPlayer && defender.isFlagship && totalDamage > 0) {
    overdriveGainedDefender += Math.round((12 + Math.min(18, totalDamage * 0.12)) * riftMult * defender.overdriveRate)
    defender.overdrive = Math.min(100, defender.overdrive + overdriveGainedDefender)
  }

  const hitParts: string[] = []
  if (shieldDamage > 0) hitParts.push(`${shieldDamage} Shld`)
  if (armorDamage > 0) hitParts.push(`${armorDamage} Arm`)
  if (hullDamage > 0) hitParts.push(`${hullDamage} Hull`)
  const critTag = isCrit ? 'CRITICAL! ' : ''
  const breakTag = shieldBreakTriggered ? ' [SHIELD BREAK!]' : ''
  const summaryLine = `${critTag}${attacker.name}'s ${move.name} hit ${defender.name} (${hitParts.join(' • ') || 'disrupted'}).${breakTag}`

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
      shieldBreakTriggered,
      shieldBreakBonusDmg,
      reflectedDamage,
      shieldRestored,
      armorRestored,
      hullRestored,
      reactorRestored,
      reactorDrained,
      overdriveGainedAttacker,
      overdriveGainedDefender,
      appliedSelfStatuses,
      appliedTargetStatuses,
      cleansedDebuffs,
      heavyImpact: Boolean(isCrit || move.heavyImpact || shieldBreakTriggered || hullDamage >= 60),
      summaryLine,
    },
  }
}

export function processEndOfTurn(
  shipIn: ShipBattleState,
  options?: { playerUpgrades?: UpgradeId[]; anomaly?: AnomalyId }
): {
  ship: ShipBattleState
  shieldRegen: number
  hullNaniteHeal: number
  reactorRegen: number
  burnDamage: number
  ionDrain: number
} {
  const playerUpgrades = options?.playerUpgrades ?? []
  const anomaly = options?.anomaly ?? 'clear_space'
  const isPlayer = shipIn.side === 'player'

  const ship: ShipBattleState = {
    ...shipIn,
    statuses: shipIn.statuses.map((s) => ({ ...s })),
  }

  if (ship.hull <= 0) {
    return { ship, shieldRegen: 0, hullNaniteHeal: 0, reactorRegen: 0, burnDamage: 0, ionDrain: 0 }
  }

  let burnDamage = 0
  if (hasStatus(ship, 'plasmaBurn')) {
    burnDamage = !isPlayer && playerUpgrades.includes('plasma_catalyst') ? 36 : 24
    if (ship.armor > 0) {
      const toArmor = Math.min(ship.armor, Math.round(burnDamage * 0.55))
      ship.armor -= toArmor
      ship.hull = Math.max(0, ship.hull - (burnDamage - toArmor))
    } else {
      ship.hull = Math.max(0, ship.hull - burnDamage)
    }
  }

  if (ship.hull <= 0) {
    return { ship, shieldRegen: 0, hullNaniteHeal: 0, reactorRegen: 0, burnDamage, ionDrain: 0 }
  }

  let hullNaniteHeal = 0
  if (isPlayer && playerUpgrades.includes('nanite_repair') && ship.hull < ship.maxHull) {
    const beforeH = ship.hull
    ship.hull = Math.min(ship.maxHull, ship.hull + (ship.isFlagship ? 22 : 12))
    hullNaniteHeal = Math.round(ship.hull - beforeH)
  }

  let regenPct = ship.shieldRegenPercent
  if (hasStatus(ship, 'shieldHardening')) regenPct += 0.03
  if (isPlayer && ship.isFlagship && ship.stance === 'shields') regenPct += 0.06
  if (anomaly === 'mutara_nebula') regenPct *= 0.5

  const rawShieldRegen = Math.round(ship.maxShields * regenPct)
  const shieldsBefore = ship.shields
  ship.shields = Math.min(ship.maxShields, ship.shields + rawShieldRegen)
  const shieldRegen = Math.round(ship.shields - shieldsBefore)

  let ionDrain = 0
  if (anomaly === 'ion_storm' && ship.shields > 0) {
    ionDrain = Math.min(ship.shields, 18)
    ship.shields -= ionDrain
  }

  let regen = ship.reactorRegen
  if (isPlayer && ship.isFlagship && ship.stance === 'impulse') regen += 10
  if (anomaly === 'tachyon_rift') regen += 15
  if (hasStatus(ship, 'subsystemBreach')) regen = Math.max(10, regen - 10)
  if (hasStatus(ship, 'reactorSurge')) regen += 20
  const reactorBefore = ship.reactor
  ship.reactor = Math.min(ship.maxReactor, ship.reactor + regen)
  const reactorRegen = Math.round(ship.reactor - reactorBefore)

  ship.statuses = ship.statuses
    .map((s) => ({ ...s, turnsRemaining: s.turnsRemaining - 1 }))
    .filter((s) => s.turnsRemaining > 0)

  return { ship, shieldRegen, hullNaniteHeal, reactorRegen, burnDamage, ionDrain }
}
