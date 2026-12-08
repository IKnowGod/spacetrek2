import { FLEET_FORMATIONS, SUBSYSTEM_META } from '../data/formations'
import { SHIP_CLASSES, STATUS_METADATA } from '../data/ships'
import type {
  AnomalyId,
  CombatResolution,
  DeployableCraftId,
  FleetFormationId,
  MoveDefinition,
  PlayerShipClassId,
  ShipBattleState,
  ShipClassId,
  StatusEffect,
  StatusEffectId,
  SubsystemHealthMap,
  SubsystemId,
  TargetSubsystem,
  UpgradeId,
} from '../types/game'

const ALT_FED_NAMES: Record<PlayerShipClassId, string[]> = {
  defiant: ['USS Valiant', 'USS Sao Paulo', 'USS Defiant-B', 'USS Monitor'],
  sovereign: ['USS Enterprise', 'USS Sovereign', 'USS Endeavour', 'USS Victory'],
  odyssey: ['USS Horizon', 'USS Yorktown', 'USS Verity', 'USS Lexington'],
  intrepid: ['USS Pathfinder', 'USS Voyager', 'USS Equinox', 'USS Bellerophon'],
  akira: ['USS Thunderchild', 'USS Akira', 'USS Rabin', 'USS Spector'],
  prometheus: ['USS Prometheus', 'USS Cerberus', 'USS Chimera', 'USS Hydra'],
}

export function fullSubsystems(): SubsystemHealthMap {
  return { weapons: 100, shields: 100, engines: 100, reactor: 100 }
}

export function getSubsystemStatus(integrity: number): 'online' | 'damaged' | 'offline' {
  if (integrity <= 0) return 'offline'
  if (integrity < 50) return 'damaged'
  return 'online'
}

export function hasAnyDamagedSubsystem(ship: ShipBattleState): boolean {
  return (
    ship.subsystems.weapons < 100 ||
    ship.subsystems.shields < 100 ||
    ship.subsystems.engines < 100 ||
    ship.subsystems.reactor < 100
  )
}

export function createShipBattleState(
  classId: ShipClassId,
  side: 'player' | 'enemy',
  slotIndex = 0,
  scaleFactor = 1,
  playerUpgrades: UpgradeId[] = [],
  existingNames: string[] = [],
  isFlagship = slotIndex === 0
): ShipBattleState {
  const def = SHIP_CLASSES[classId]
  const scale = side === 'enemy' ? scaleFactor : 1

  // v5.0 Tactical Pacing: Capital ships have +45% Shields and +55% Hull so battles last 5-9 tense tactical turns
  // where subsystem targeting, fleet formations, and Damage Control decide victory or defeat!
  const isCapital = def.unitRole === 'flagship' || def.unitRole === 'capital'
  const shieldPacing = isCapital ? 1.45 : 1.15
  const hullPacing = isCapital ? 1.55 : 1.2
  const armorPacing = isCapital ? 1.35 : 1.1

  let maxShields = Math.round(def.maxShields * shieldPacing * scale)
  let maxArmor = Math.round(def.maxArmor * armorPacing * scale)
  let maxHull = Math.round(def.maxHull * hullPacing * scale)
  let reactorRegen = def.reactorRegen
  let baseEvasion = def.baseEvasion
  let startingOverdrive = 0

  if (side === 'player' && isFlagship) {
    if (playerUpgrades.includes('polarized_plating')) maxArmor += 75
    if (playerUpgrades.includes('reinforced_bulkheads')) maxHull += 120
    if (playerUpgrades.includes('aux_warp_core')) {
      reactorRegen += 10
      startingOverdrive = 25
    }
    if (playerUpgrades.includes('impulse_overhaul')) baseEvasion += 12
  }

  let shipName = def.name
  if (side === 'player' && def.playable) {
    const pool = ALT_FED_NAMES[classId as PlayerShipClassId]
    shipName = pool.find((n) => !existingNames.includes(n)) ?? `${def.name}-${slotIndex + 1}`
  } else if (side === 'enemy') {
    if (def.playable) {
      shipName = `ISS ${def.name.replace(/^USS /, '')}`
    }
    if (existingNames.includes(shipName)) {
      shipName = `${shipName} ${slotIndex + 1}`
    }
  }

  return {
    uid: `${side}-${slotIndex}-${classId}-${Math.random().toString(36).slice(2, 6)}`,
    side,
    slotIndex,
    isFlagship,
    unitRole: isFlagship ? 'flagship' : def.unitRole === 'flagship' ? 'capital' : def.unitRole,
    classId,
    faction: def.faction,
    isBoss: def.isBoss,
    craftCooldowns: {},
    corvetteDetached: false,
    hasActed: false,
    name: shipName,
    registry: def.registry,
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
    subsystems: fullSubsystems(),
    statuses: [],
    usedOneTimeMoves: [],
    firstAttackDone: false,
  }
}

export function createDeployedCraftState(
  craftId: DeployableCraftId,
  parent: ShipBattleState,
  slotIndex: number
): ShipBattleState {
  const def = SHIP_CLASSES[craftId]
  const maxShields = Math.round(def.maxShields * 1.15)
  const maxArmor = Math.round(def.maxArmor * 1.1)
  const maxHull = Math.round(def.maxHull * 1.2)
  return {
    uid: `${parent.side}-craft-${craftId}-${Math.random().toString(36).slice(2, 6)}`,
    side: parent.side,
    slotIndex,
    isFlagship: false,
    unitRole: def.unitRole,
    classId: craftId,
    faction: parent.faction,
    parentUid: parent.uid,
    craftCooldowns: {},
    corvetteDetached: false,
    hasActed: false,
    warpedInAt: performance.now(),
    name: def.name,
    registry: def.registry,
    className: def.className,
    shields: maxShields,
    maxShields,
    armor: maxArmor,
    maxArmor,
    hull: maxHull,
    maxHull,
    reactor: def.maxReactor,
    maxReactor: def.maxReactor,
    reactorRegen: def.reactorRegen,
    shieldRegenPercent: def.shieldRegenPercent,
    baseEvasion: def.baseEvasion,
    overdriveRate: 0,
    overdrive: 0,
    stance: 'weapons',
    subsystems: fullSubsystems(),
    statuses: [],
    usedOneTimeMoves: [],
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
    craftCooldowns: {},
    corvetteDetached: false,
    hasActed: false,
    firstAttackDone: false,
    reactor: prevShip.maxReactor,
    overdrive: Math.max(prevShip.overdrive, allUpgrades.includes('aux_warp_core') ? 25 : 10),
  }

  if (newUpgrade === 'polarized_plating') {
    ship.maxArmor += 75
    ship.armor = Math.min(ship.maxArmor, ship.armor + 75)
  } else if (newUpgrade === 'reinforced_bulkheads') {
    ship.maxHull += 120
    ship.hull = Math.min(ship.maxHull, ship.hull + 120)
  } else if (newUpgrade === 'aux_warp_core') {
    ship.reactorRegen += 10
    ship.overdrive = Math.min(100, Math.max(ship.overdrive, 25))
  } else if (newUpgrade === 'impulse_overhaul') {
    ship.baseEvasion += 12
  }

  return ship
}

/** Field repair between campaign battles: restores partial hull & patches subsystems (starbases restore 100%) */
export function fieldRepairFleet(
  fleet: ShipBattleState[],
  hullRestorePct = 0.16,
  subsystemRestore = 45
): ShipBattleState[] {
  return fleet
    .filter((s) => !s.parentUid && (s.isFlagship || s.hull > 0))
    .map((s) => ({
      ...s,
      statuses: [],
      usedOneTimeMoves: [],
      craftCooldowns: {},
      corvetteDetached: false,
      hasActed: false,
      firstAttackDone: false,
      reactor: s.maxReactor,
      shields: s.maxShields,
      armor: Math.min(s.maxArmor, Math.round(s.armor + s.maxArmor * 0.5)),
      hull: Math.max(1, Math.min(s.maxHull, Math.round(s.hull + s.maxHull * hullRestorePct))),
      subsystems: {
        weapons: Math.min(100, s.subsystems.weapons + subsystemRestore),
        shields: Math.min(100, s.subsystems.shields + subsystemRestore),
        engines: Math.min(100, s.subsystems.engines + subsystemRestore),
        reactor: Math.min(100, s.subsystems.reactor + subsystemRestore),
      },
    }))
}

/** Mid-battle Engineering Damage Control: brings OFFLINE subsystems back online, seals fires & patches emergency hull */
export function executeDamageControl(shipIn: ShipBattleState): {
  ship: ShipBattleState
  repairedList: SubsystemId[]
  hullPatched: number
  powerSpent: number
} {
  const powerSpent = Math.min(shipIn.reactor, 22)
  const repairedList: SubsystemId[] = []
  const nextSubs: SubsystemHealthMap = { ...shipIn.subsystems }
  const keys: SubsystemId[] = ['weapons', 'shields', 'engines', 'reactor']
  for (const k of keys) {
    if (nextSubs[k] < 100) {
      nextSubs[k] = Math.min(100, nextSubs[k] + 60)
      repairedList.push(k)
    }
  }
  const beforeHull = shipIn.hull
  const nextHull = Math.min(shipIn.maxHull, Math.round(shipIn.hull + shipIn.maxHull * 0.12))
  const hullPatched = Math.max(0, nextHull - beforeHull)

  const ship: ShipBattleState = {
    ...shipIn,
    reactor: Math.max(0, shipIn.reactor - powerSpent),
    hull: nextHull,
    subsystems: nextSubs,
    statuses: shipIn.statuses.filter((s) => s.id !== 'plasmaBurn' && s.id !== 'subsystemBreach'),
    hasActed: true,
  }
  return { ship, repairedList, hullPatched, powerSpent }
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

export function getEffectiveEvasion(
  ship: ShipBattleState,
  anomaly: AnomalyId = 'clear_space',
  formation?: FleetFormationId
): number {
  // Damaged or Offline Engines strip all ship evasion!
  if (ship.subsystems.engines < 50) return 0

  let evasion = ship.baseEvasion
  if (ship.side === 'player') {
    if (ship.stance === 'weapons') evasion -= 10
    if (ship.stance === 'impulse') evasion += 18
  }
  if (formation && ship.subsystems.engines > 0) {
    evasion += FLEET_FORMATIONS[formation].evasionBonus
  }
  if (hasStatus(ship, 'evasive')) evasion += 32
  if (hasStatus(ship, 'cloakAmbush')) evasion += 20
  if (anomaly === 'mutara_nebula' || anomaly === 'asteroid_field') evasion += 8
  return Math.max(0, Math.min(72, evasion))
}

export function getDeployBlockReason(
  ship: ShipBattleState,
  move: MoveDefinition,
  friendlyFleet: ShipBattleState[]
): string | null {
  if (!move.deployCraft) return null
  const craftId = move.deployCraft.craftId
  const alreadyLive = friendlyFleet.some(
    (s) => s.hull > 0 && s.parentUid === ship.uid && s.classId === craftId
  )
  if (alreadyLive) return 'DEPLOYED'

  const cd = ship.craftCooldowns[craftId] ?? 0
  if (cd > 0) return `CD ${cd}t`

  const liveCount = friendlyFleet.filter((s) => s.hull > 0).length
  if (liveCount >= 6) return 'FLEET FULL'
  return null
}

/** Check if Weapons Offline locks out heavy torpedoes / ultimates */
export function isLockedByWeaponsOffline(ship: ShipBattleState, move: MoveDefinition): boolean {
  if (ship.subsystems.weapons > 0) return false
  return Boolean(move.isUltimate || (move.damageType === 'kinetic' && move.powerCost >= 30))
}

export function canUseMove(
  ship: ShipBattleState,
  move: MoveDefinition,
  upgrades: UpgradeId[] = [],
  friendlyFleet: ShipBattleState[] = []
): boolean {
  if (isLockedByWeaponsOffline(ship, move)) return false
  if (move.isUltimate) return ship.overdrive >= 100
  const cost = getEffectiveMoveCost(ship, move, upgrades)
  if (ship.reactor < cost) return false
  if (move.oneTimeUse && ship.usedOneTimeMoves.includes(move.id)) return false
  if (move.deployCraft && getDeployBlockReason(ship, move, friendlyFleet)) return false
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
    shieldMult = Math.min(1.25, shieldMult + 0.35)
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
    damageScale?: number
    skipResourceSpend?: boolean
    targetSubsystem?: TargetSubsystem
    attackerFormation?: FleetFormationId
    defenderFormation?: FleetFormationId
    storyFlags?: string[]
    fleetMorale?: number
    isSplash?: boolean
  }
): {
  attacker: ShipBattleState
  defender: ShipBattleState
  resolution: CombatResolution
} {
  const playerUpgrades = options?.playerUpgrades ?? []
  const anomaly = options?.anomaly ?? 'clear_space'
  const damageScale = options?.damageScale ?? 1.0
  const targetSubsystem: TargetSubsystem = options?.targetSubsystem ?? 'hull'
  const storyFlags = options?.storyFlags ?? []
  const fleetMorale = options?.fleetMorale ?? 60
  const attackerIsPlayer = attackerIn.side === 'player'
  const defenderIsPlayer = defenderIn.side === 'player'

  const atkForm =
    options?.attackerFormation && attackerIn.subsystems.engines > 0
      ? FLEET_FORMATIONS[options.attackerFormation]
      : null
  const defForm =
    options?.defenderFormation && defenderIn.subsystems.engines > 0
      ? FLEET_FORMATIONS[options.defenderFormation]
      : null

  const attacker: ShipBattleState = {
    ...attackerIn,
    subsystems: { ...attackerIn.subsystems },
    statuses: attackerIn.statuses.map((s) => ({ ...s })),
    usedOneTimeMoves: [...attackerIn.usedOneTimeMoves],
    craftCooldowns: { ...attackerIn.craftCooldowns },
  }
  const defender: ShipBattleState = {
    ...defenderIn,
    subsystems: { ...defenderIn.subsystems },
    statuses: defenderIn.statuses.map((s) => ({ ...s })),
    usedOneTimeMoves: [...defenderIn.usedOneTimeMoves],
    craftCooldowns: { ...defenderIn.craftCooldowns },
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
    }
    if (move.deployCraft?.isCorvetteSplit) {
      attacker.corvetteDetached = true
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
      const shdMult = attacker.subsystems.shields <= 0 ? 0.5 : 1.0
      const before = attacker.shields
      attacker.shields = Math.min(attacker.maxShields, attacker.shields + Math.round(move.restoreShields * shdMult))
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

  // Pure utility / launch / corvette split move
  if (move.baseDamage <= 0 && (!move.targetStatuses || move.targetStatuses.length === 0)) {
    if (attackerIsPlayer && attacker.isFlagship && !move.isUltimate) {
      overdriveGainedAttacker = Math.round((anomaly === 'tachyon_rift' ? 18 : 12) * attacker.overdriveRate)
      attacker.overdrive = Math.min(100, attacker.overdrive + overdriveGainedAttacker)
    }
    const parts: string[] = []
    if (move.deployCraft) {
      parts.push(`Deployed ${SHIP_CLASSES[move.deployCraft.craftId].name}!`)
    }
    if (shieldRestored > 0) parts.push(`+${shieldRestored} Shields`)
    if (armorRestored > 0) parts.push(`+${armorRestored} Armor`)
    if (hullRestored > 0) parts.push(`+${hullRestored} Hull`)
    if (move.restoreAllyFlagshipShields) parts.push(`+${move.restoreAllyFlagshipShields} Flagship Shld`)
    if (appliedSelfStatuses.length > 0) {
      parts.push(appliedSelfStatuses.map((id) => STATUS_METADATA[id].name).join(' & '))
    }
    const summaryLine = `${attacker.name} used ${move.name}${parts.length ? ` (${parts.join(', ')})` : ''}.`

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
        targetSubsystem: 'hull',
        subsystemDamage: 0,
        subsystemCrossedState: null,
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
        heavyImpact: Boolean(move.deployCraft?.isCorvetteSplit),
        summaryLine,
      },
    }
  }

  // Accuracy vs Evasion
  const isTargetCraft = defender.unitRole === 'fighter' || defender.unitRole === 'bomber'
  let defenderEvasion = getEffectiveEvasion(defender, anomaly, options?.defenderFormation)
  // Small fighters & bombers naturally dodge slow heavy capital torpedoes unless countered by Anti-Fighter weapons!
  if (isTargetCraft && !(move.antiCraftMultiplier && move.antiCraftMultiplier > 1)) {
    defenderEvasion = Math.min(78, defenderEvasion + (move.damageType === 'kinetic' ? 22 : 14))
  }
  let accuracyBonus = hasStatus(attacker, 'targetLock') ? 22 : 0
  if (isTargetCraft && move.antiCraftMultiplier && move.antiCraftMultiplier > 1) {
    accuracyBonus += 24
  }
  if (targetSubsystem !== 'hull') {
    accuracyBonus -= 6 // Precision subsystem shots are slightly harder unless using Flanking Pincer or Target Lock!
    if (atkForm?.id === 'pincer') accuracyBonus += 15
  }
  if (attackerIsPlayer && playerUpgrades.includes('targeting_subroutines')) accuracyBonus += 12
  if (anomaly === 'mutara_nebula') accuracyBonus -= 10
  const hitChance = move.isUltimate
    ? 100
    : Math.max(32, Math.min(100, move.accuracy + accuracyBonus - defenderEvasion))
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
      defender.reactor = Math.min(defender.maxReactor, defender.reactor + 18)
      defender.overdrive = Math.min(100, defender.overdrive + 20)
      overdriveGainedDefender = 20
    } else if (defenderIsPlayer && defender.isFlagship) {
      defender.overdrive = Math.min(100, defender.overdrive + 12)
      overdriveGainedDefender = 12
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
        targetSubsystem,
        subsystemDamage: 0,
        subsystemCrossedState: null,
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
  if (attackerIsPlayer && attacker.stance === 'weapons') critChance += 8
  if (attackerIsPlayer && playerUpgrades.includes('targeting_subroutines')) critChance += 16
  if (attackerIsPlayer && fleetMorale >= 70) critChance += 6
  if (atkForm) critChance += atkForm.critBonus
  if (defender.subsystems.engines <= 0) critChance += 25 // Adrift ships take massive crits!
  if (anomaly === 'asteroid_field' && move.damageType === 'kinetic') critChance += 18
  if (hasStatus(attacker, 'targetLock')) critChance += 24
  if (hadCloakAmbush) critChance += 35
  const isCrit =
    move.baseDamage > 0 &&
    Boolean(move.guaranteedCrit || isAlphaProtocol || Math.random() * 100 <= Math.min(88, critChance))

  const variance = 0.94 + Math.random() * 0.12
  let rawDamage = move.baseDamage * damageScale * variance

  // Enemy lethality boost so threats feel genuinely dangerous and tactical mistakes punish you!
  if (!attackerIsPlayer) rawDamage *= 1.18

  // Precision subsystem shots trade 12% raw hull damage for heavy subsystem crippling
  if (targetSubsystem !== 'hull' && move.baseDamage > 0) {
    rawDamage *= 0.88
  }

  // Attacker Weapons Subsystem health penalty
  if (attacker.subsystems.weapons <= 0) rawDamage *= 0.5
  else if (attacker.subsystems.weapons < 50) rawDamage *= 0.75

  // Fleet Formation offense / defense / splash modifiers
  if (atkForm) rawDamage *= atkForm.offenseMult
  if (defForm) {
    rawDamage *= defForm.incomingMult
    if (options?.isSplash && defForm.splashMitigation > 0) {
      rawDamage *= 1 - defForm.splashMitigation
    }
  }

  if (isTargetCraft && move.antiCraftMultiplier) {
    rawDamage *= move.antiCraftMultiplier
  }

  if (attackerIsPlayer) {
    if (attacker.stance === 'weapons') rawDamage *= 1.18
    else rawDamage *= 0.92
    if (fleetMorale <= 30) rawDamage *= 0.92
    if (move.damageType === 'kinetic' && playerUpgrades.includes('autoloading_bays')) {
      rawDamage *= 1.18
    }
    if (isAlphaProtocol) rawDamage *= 1.35
  }

  if (anomaly === 'ion_storm' && move.damageType === 'energy') rawDamage *= 1.25
  if (hasStatus(attacker, 'weaponOvercharge')) rawDamage *= 1.3
  if (wasStaggered) rawDamage *= 0.65
  if (hasStatus(defender, 'flanked')) rawDamage *= 1.22
  if (isCrit) rawDamage *= 1.45

  if (!move.isUltimate) {
    if (move.damageType === 'energy' && hasStatus(defender, 'adaptedEnergy')) rawDamage *= 0.68
    else if (move.damageType === 'kinetic' && hasStatus(defender, 'adaptedKinetic')) rawDamage *= 0.68
  }

  const { shieldMult, armorMult, hullMult } = getAffinities(
    move,
    attackerIsPlayer,
    attackerIsPlayer ? playerUpgrades : []
  )

  let shieldDefenseFactor = hasStatus(defender, 'shieldHardening') ? 0.76 : 1.0
  if (defenderIsPlayer && defender.stance === 'shields') shieldDefenseFactor *= 0.78
  if (defender.subsystems.shields <= 0) shieldDefenseFactor *= 1.35 // Offline Shield Emitters melt fast!

  let hullDefenseFactor = hasStatus(defender, 'reinforcedHull') ? 0.76 : 1.0
  if (defenderIsPlayer && playerUpgrades.includes('polarized_plating')) hullDefenseFactor *= 0.86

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
    const flatReduced = Math.max(4, remainingRaw - 9)
    const mitigated = flatReduced * 0.75 * hullDefenseFactor
    const armorWear = Math.round(remainingRaw * armorMult * hullDefenseFactor * 0.78)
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

  // ===== SUBSYSTEM TARGETING & DAMAGE RESOLUTION =====
  let subsystemDamage = 0
  let subsystemCrossedState: 'damaged' | 'offline' | null = null
  if (targetSubsystem !== 'hull' && move.baseDamage > 0 && defender.hull > 0) {
    const prevInt = defender.subsystems[targetSubsystem]
    // Shields partially absorb subsystem damage; exposed hulls take massive subsystem strikes!
    const exposureMult = defender.shields <= 0 ? 1.45 : targetSubsystem === 'shields' ? 1.25 : 0.75
    const formSubMult = atkForm ? atkForm.subsystemDmgMult : 1.0
    const critSubMult = isCrit ? 1.4 : 1.0
    const baseSubHit = 24 + move.baseDamage * 0.32
    subsystemDamage = Math.max(12, Math.round(baseSubHit * exposureMult * formSubMult * critSubMult))
    const nextInt = Math.max(0, prevInt - subsystemDamage)
    defender.subsystems[targetSubsystem] = nextInt

    if (prevInt > 0 && nextInt === 0) subsystemCrossedState = 'offline'
    else if (prevInt >= 50 && nextInt < 50) subsystemCrossedState = 'damaged'
  }

  let shieldBreakTriggered = false
  let shieldBreakBonusDmg = 0
  if (hadShieldsBefore && defender.shields <= 0 && defender.hull > 0) {
    shieldBreakTriggered = true
    defender.statuses = addOrRefreshStatus(defender.statuses, 'staggered', 1)
    appliedTargetStatuses.push('staggered')

    if (!options?.skipResourceSpend) {
      const beforeR = attacker.reactor
      attacker.reactor = Math.min(attacker.maxReactor, attacker.reactor + 20)
      reactorRestored += Math.round(attacker.reactor - beforeR)
      if (attackerIsPlayer && attacker.isFlagship && !move.isUltimate) {
        overdriveGainedAttacker += Math.round(22 * attacker.overdriveRate)
      }
    }

    if (attackerIsPlayer && playerUpgrades.includes('quantum_harmonics')) {
      shieldBreakBonusDmg = 55
      if (defender.armor > 0) {
        const armHit = Math.min(defender.armor, 30)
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
    reflectedDamage = Math.max(6, Math.round(shieldDamage * 0.25))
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
    leechRatio += 0.14
  }
  if (leechRatio > 0 && totalDamage > 0) {
    const shdMult = attacker.subsystems.shields <= 0 ? 0.5 : 1.0
    const leech = Math.round(totalDamage * leechRatio * shdMult)
    const before = attacker.shields
    attacker.shields = Math.min(attacker.maxShields, attacker.shields + leech)
    shieldRestored += Math.round(attacker.shields - before)
  }

  if (attackerIsPlayer && attacker.isFlagship && isCrit && playerUpgrades.includes('overclocked_capacitors')) {
    const beforeR = attacker.reactor
    attacker.reactor = Math.min(attacker.maxReactor, attacker.reactor + 12)
    reactorRestored += Math.round(attacker.reactor - beforeR)
    if (!move.isUltimate) overdriveGainedAttacker += 16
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
      if (!appliedTargetStatuses.includes('subsystemBreach')) appliedTargetStatuses.push('subsystemBreach')
    }
    if (playerUpgrades.includes('plasma_catalyst') && Math.random() < 0.4) {
      defender.statuses = addOrRefreshStatus(defender.statuses, 'plasmaBurn', 2)
      if (!appliedTargetStatuses.includes('plasmaBurn')) appliedTargetStatuses.push('plasmaBurn')
    }
  }

  // Story Payoff: Stolen Borg Modulation Codes disable Borg Cube Adaptation!
  if (
    defender.classId === 'borg_cube' &&
    defender.hull > 0 &&
    move.baseDamage > 0 &&
    !storyFlags.includes('stole_borg_codes')
  ) {
    if (move.damageType === 'energy') {
      defender.statuses = defender.statuses.filter((s) => s.id !== 'adaptedKinetic')
      defender.statuses = addOrRefreshStatus(defender.statuses, 'adaptedEnergy', 2)
    } else if (move.damageType === 'kinetic') {
      defender.statuses = defender.statuses.filter((s) => s.id !== 'adaptedEnergy')
      defender.statuses = addOrRefreshStatus(defender.statuses, 'adaptedKinetic', 2)
    }
  }

  const riftMult = anomaly === 'tachyon_rift' ? 1.25 : 1.0
  if (attackerIsPlayer && attacker.isFlagship && !move.isUltimate && !options?.skipResourceSpend) {
    overdriveGainedAttacker += Math.round((18 + Math.min(24, totalDamage * 0.13)) * riftMult * attacker.overdriveRate)
    attacker.overdrive = Math.min(100, attacker.overdrive + overdriveGainedAttacker)
  }
  if (defenderIsPlayer && defender.isFlagship && totalDamage > 0) {
    overdriveGainedDefender += Math.round((15 + Math.min(21, totalDamage * 0.12)) * riftMult * defender.overdriveRate)
    defender.overdrive = Math.min(100, defender.overdrive + overdriveGainedDefender)
  }

  const hitParts: string[] = []
  if (shieldDamage > 0) hitParts.push(`${shieldDamage} Shld`)
  if (armorDamage > 0) hitParts.push(`${armorDamage} Arm`)
  if (hullDamage > 0) hitParts.push(`${hullDamage} Hull`)
  if (targetSubsystem !== 'hull' && subsystemDamage > 0) {
    hitParts.push(`-${subsystemDamage}% ${SUBSYSTEM_META[targetSubsystem].short}`)
  }
  const critTag = isCrit ? 'CRITICAL! ' : ''
  const breakTag = shieldBreakTriggered ? ' [SHIELD BREAK!]' : ''
  const subTag =
    subsystemCrossedState === 'offline' && targetSubsystem !== 'hull'
      ? ` [${SUBSYSTEM_META[targetSubsystem].name.toUpperCase()} OFFLINE!]`
      : subsystemCrossedState === 'damaged' && targetSubsystem !== 'hull'
        ? ` [${SUBSYSTEM_META[targetSubsystem].short} DAMAGED]`
        : ''
  const summaryLine = `${critTag}${attacker.name}'s ${move.name} hit ${defender.name} (${hitParts.join(' • ') || 'disrupted'}).${breakTag}${subTag}`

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
      targetSubsystem,
      subsystemDamage,
      subsystemCrossedState,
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
      heavyImpact: Boolean(isCrit || move.heavyImpact || shieldBreakTriggered || subsystemCrossedState === 'offline' || hullDamage >= 65),
      summaryLine,
    },
  }
}

export function processEndOfTurn(
  shipIn: ShipBattleState,
  options?: { playerUpgrades?: UpgradeId[]; anomaly?: AnomalyId; formation?: FleetFormationId }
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
  const form =
    options?.formation && shipIn.subsystems.engines > 0 ? FLEET_FORMATIONS[options.formation] : null

  const nextCooldowns: Record<string, number> = {}
  for (const [k, v] of Object.entries(shipIn.craftCooldowns)) {
    if (v > 1) nextCooldowns[k] = v - 1
  }

  const ship: ShipBattleState = {
    ...shipIn,
    subsystems: { ...shipIn.subsystems },
    hasActed: false,
    craftCooldowns: nextCooldowns,
    statuses: shipIn.statuses.map((s) => ({ ...s })),
  }

  if (ship.hull <= 0) {
    return { ship, shieldRegen: 0, hullNaniteHeal: 0, reactorRegen: 0, burnDamage: 0, ionDrain: 0 }
  }

  let burnDamage = 0
  if (hasStatus(ship, 'plasmaBurn')) {
    burnDamage += !isPlayer && playerUpgrades.includes('plasma_catalyst') ? 34 : 24
  }
  // Warp Core Offline = active radiation / plasma leak every turn!
  if (ship.subsystems.reactor <= 0) {
    burnDamage += 22
  }
  if (burnDamage > 0) {
    if (ship.armor > 0) {
      const toArmor = Math.min(ship.armor, Math.round(burnDamage * 0.5))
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

  // Shield Emitter health gates shield regeneration!
  let shieldRegen = 0
  if (ship.subsystems.shields >= 50) {
    let regenPct = ship.shieldRegenPercent
    if (hasStatus(ship, 'shieldHardening')) regenPct += 0.03
    if (isPlayer && ship.stance === 'shields') regenPct += 0.06
    if (form) regenPct += form.shieldRegenBonus
    if (anomaly === 'mutara_nebula') regenPct *= 0.5

    const rawShieldRegen = Math.round(ship.maxShields * regenPct)
    const shieldsBefore = ship.shields
    ship.shields = Math.min(ship.maxShields, ship.shields + rawShieldRegen)
    shieldRegen = Math.round(ship.shields - shieldsBefore)
  }

  let ionDrain = 0
  if (anomaly === 'ion_storm' && ship.shields > 0) {
    ionDrain = Math.min(ship.shields, 18)
    ship.shields -= ionDrain
  }

  let regen = ship.reactorRegen
  if (isPlayer && ship.stance === 'impulse') regen += 10
  if (form) regen += form.reactorRegenBonus
  if (anomaly === 'tachyon_rift') regen += 15
  if (hasStatus(ship, 'subsystemBreach')) regen -= 10
  if (ship.subsystems.reactor <= 0) regen -= 20
  else if (ship.subsystems.reactor < 50) regen -= 12
  if (hasStatus(ship, 'reactorSurge')) regen += 20
  regen = Math.max(6, regen)

  const reactorBefore = ship.reactor
  ship.reactor = Math.min(ship.maxReactor, ship.reactor + regen)
  const reactorRegen = Math.round(ship.reactor - reactorBefore)

  ship.statuses = ship.statuses
    .map((s) => ({ ...s, turnsRemaining: s.turnsRemaining - 1 }))
    .filter((s) => s.turnsRemaining > 0)

  return { ship, shieldRegen, hullNaniteHeal, reactorRegen, burnDamage, ionDrain }
}
