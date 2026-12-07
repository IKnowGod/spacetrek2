export type ShipClassId =
  | 'defiant'
  | 'sovereign'
  | 'odyssey'
  | 'intrepid'
  | 'akira'
  | 'prometheus'

export type DamageType = 'energy' | 'kinetic' | 'utility'

export type AttackVfxType =
  | 'pulse_phaser'
  | 'phaser_array'
  | 'wide_phaser'
  | 'precision_lance'
  | 'dual_phaser'
  | 'regen_phaser'
  | 'tachyon_drain'
  | 'photon_torpedo'
  | 'quantum_torpedo'
  | 'tricobalt_torpedo'
  | 'transphasic_torpedo'
  | 'micro_torpedo_swarm'
  | 'plasma_torpedo'
  | 'fighter_strike'
  | 'multi_vector_assault'
  | 'cloak_roll'
  | 'shield_boost'
  | 'armor_boost'
  | 'sensor_lock'
  | 'overcharge'
  | 'saucer_separation'
  | 'countermeasures'

export type StatusEffectId =
  | 'evasive'
  | 'shieldHardening'
  | 'targetLock'
  | 'subsystemBreach'
  | 'weaponOvercharge'
  | 'reinforcedHull'
  | 'cloakAmbush'
  | 'plasmaBurn'
  | 'reactorSurge'

export interface StatusEffect {
  id: StatusEffectId
  name: string
  shortLabel: string
  description: string
  turnsRemaining: number
  isBuff: boolean
}

export interface MoveDefinition {
  id: string
  name: string
  damageType: DamageType
  powerCost: number
  baseDamage: number
  accuracy: number // 0 to 100
  critChance: number // 0 to 100
  vfx: AttackVfxType
  subtitle: string
  tooltip: string
  oneTimeUse?: boolean
  /** Special override: percentage of damage dealt to shields (default energy=1.5, kinetic=0.5) */
  shieldMultiplierOverride?: number
  /** Special override: percentage of damage dealt to armor (default energy=0.75, kinetic=1.5) */
  armorMultiplierOverride?: number
  /** Special override: percentage of damage dealt to exposed hull (default energy=0.75, kinetic=1.25) */
  hullMultiplierOverride?: number
  /** Instant heals / restores on user */
  restoreShields?: number
  restoreArmor?: number
  restoreHull?: number
  restoreReactor?: number
  /** Drain enemy reactor & return to attacker */
  drainReactor?: number
  /** Restore shields as % of total damage dealt */
  shieldLeechRatio?: number
  /** Clear negative debuffs on user */
  cleansesDebuffs?: boolean
  /** Apply statuses to self */
  selfStatuses?: Array<{ id: StatusEffectId; turns: number }>
  /** Apply statuses to target (on hit) */
  targetStatuses?: Array<{ id: StatusEffectId; turns: number }>
  /** Heavy visual impact flag for screen shake */
  heavyImpact?: boolean
}

export interface ShipClassDefinition {
  id: ShipClassId
  name: string
  registry: string
  className: string
  role: string
  tagline: string
  accentColor: string
  maxShields: number
  maxArmor: number
  maxHull: number
  maxReactor: number
  reactorRegen: number
  shieldRegenPercent: number
  baseEvasion: number // percentage 0..100
  moves: [MoveDefinition, MoveDefinition, MoveDefinition, MoveDefinition]
}

export interface ShipBattleState {
  side: 'player' | 'enemy'
  classId: ShipClassId
  name: string
  registry: string
  className: string
  shields: number
  maxShields: number
  armor: number
  maxArmor: number
  hull: number
  maxHull: number
  reactor: number
  maxReactor: number
  reactorRegen: number
  shieldRegenPercent: number
  baseEvasion: number
  statuses: StatusEffect[]
  usedOneTimeMoves: string[]
  saucerSeparated: boolean
}

export type GameScreen = 'select' | 'combat' | 'summary'

export type TurnPhase =
  | 'player_input'
  | 'player_animating'
  | 'enemy_thinking'
  | 'enemy_animating'
  | 'game_over'

export interface FloatingTextItem {
  id: string
  side: 'player' | 'enemy'
  text: string
  subtext?: string
  tone: 'shield' | 'armor' | 'hull' | 'crit' | 'miss' | 'heal' | 'status' | 'debuff'
  offsetX: number
  offsetY: number
}

export interface BattleLogEntry {
  id: string
  turn: number
  text: string
  tone: 'player' | 'enemy' | 'system' | 'alert' | 'crit'
}

export interface CombatResolution {
  hit: boolean
  isCrit: boolean
  shieldDamage: number
  armorDamage: number
  hullDamage: number
  totalDamage: number
  shieldRestored: number
  armorRestored: number
  hullRestored: number
  reactorRestored: number
  reactorDrained: number
  appliedSelfStatuses: StatusEffectId[]
  appliedTargetStatuses: StatusEffectId[]
  cleansedDebuffs: boolean
  heavyImpact: boolean
  summaryLine: string
}

export interface ActiveVfxEvent {
  id: string
  vfx: AttackVfxType
  attacker: 'player' | 'enemy'
  target: 'player' | 'enemy'
  hit: boolean
  isCrit: boolean
  shieldHit: boolean
  hullHit: boolean
  startedAt: number
  durationMs: number
}

export interface BattleStats {
  turns: number
  playerDamageDealt: number
  playerDamageTaken: number
  playerCrits: number
  playerHighestHit: number
  winner: 'player' | 'enemy' | null
}
