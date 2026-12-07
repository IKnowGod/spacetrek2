export type PlayerShipClassId =
  | 'defiant'
  | 'sovereign'
  | 'odyssey'
  | 'intrepid'
  | 'akira'
  | 'prometheus'

export type EnemyShipClassId =
  | 'klingon_bop'
  | 'romulan_warbird'
  | 'cardassian_galor'
  | 'dominion_bug'
  | 'borg_cube'

export type ShipClassId = PlayerShipClassId | EnemyShipClassId

export type FactionId = 'federation' | 'klingon' | 'romulan' | 'cardassian' | 'dominion' | 'borg'

export type GameMode = 'gauntlet' | 'skirmish'

export type PowerStance = 'weapons' | 'shields' | 'impulse'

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
  // Alien & Boss VFX
  | 'disruptor_bolts'
  | 'spiral_disruptor'
  | 'polaron_beam'
  | 'borg_cutting_beam'
  | 'borg_assimilation'
  // Captain Ultimates
  | 'ult_alpha_overload'
  | 'ult_picard_maneuver'
  | 'ult_omega_barrage'
  | 'ult_temporal_rift'
  | 'ult_wing_scramble'
  | 'ult_trivector_warp'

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
  | 'staggered'
  | 'adaptedEnergy'
  | 'adaptedKinetic'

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
  isUltimate?: boolean
  guaranteedCrit?: boolean
  shieldMultiplierOverride?: number
  armorMultiplierOverride?: number
  hullMultiplierOverride?: number
  restoreShields?: number
  restoreArmor?: number
  restoreHull?: number
  restoreReactor?: number
  drainReactor?: number
  shieldLeechRatio?: number
  cleansesDebuffs?: boolean
  selfStatuses?: Array<{ id: StatusEffectId; turns: number }>
  targetStatuses?: Array<{ id: StatusEffectId; turns: number }>
  heavyImpact?: boolean
  /** Telegraphed short warning label shown when enemy intends to use this move */
  intentTag?: string
}

export interface ShipClassDefinition {
  id: ShipClassId
  faction: FactionId
  playable: boolean
  isBoss?: boolean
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
  ultimate?: MoveDefinition
}

export type UpgradeId =
  | 'vampiric_deflector'
  | 'autoloading_bays'
  | 'quantum_harmonics'
  | 'polarized_plating'
  | 'aux_warp_core'
  | 'targeting_subroutines'
  | 'plasma_catalyst'
  | 'impulse_overhaul'
  | 'nanite_repair'
  | 'phase_modulators'
  | 'overclocked_capacitors'
  | 'feedback_shields'
  | 'subspace_coils'
  | 'reinforced_bulkheads'
  | 'tactical_alpha'

export interface UpgradeDefinition {
  id: UpgradeId
  name: string
  category: 'offense' | 'defense' | 'tactical'
  rarity: 'standard' | 'rare' | 'prototype'
  shortTag: string
  description: string
  synergyHint: string
}

export type AnomalyId =
  | 'clear_space'
  | 'mutara_nebula'
  | 'ion_storm'
  | 'tachyon_rift'
  | 'asteroid_field'

export interface SectorAnomaly {
  id: AnomalyId
  name: string
  shortRule: string
  description: string
  accentClass: string
}

export interface ShipBattleState {
  side: 'player' | 'enemy'
  classId: ShipClassId
  faction: FactionId
  isBoss?: boolean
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
  overdrive: number // 0 to 100
  stance: PowerStance
  statuses: StatusEffect[]
  usedOneTimeMoves: string[]
  saucerSeparated: boolean
  firstAttackDone: boolean
}

export type GameScreen = 'select' | 'combat' | 'upgrade' | 'summary'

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
  tone: 'shield' | 'armor' | 'hull' | 'crit' | 'miss' | 'heal' | 'status' | 'debuff' | 'break'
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
  shieldBreakTriggered: boolean
  shieldBreakBonusDmg: number
  reflectedDamage: number
  shieldRestored: number
  armorRestored: number
  hullRestored: number
  reactorRestored: number
  reactorDrained: number
  overdriveGainedAttacker: number
  overdriveGainedDefender: number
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
  mode: GameMode
  sector: number
  shipsDefeated: number
  turns: number
  playerDamageDealt: number
  playerDamageTaken: number
  playerCrits: number
  playerHighestHit: number
  shieldBreaks: number
  ultimatesFired: number
  score: number
  winner: 'player' | 'enemy' | null
}

export interface CareerRecord {
  totalWins: number
  bossesDefeated: number
  bestSector: number
  bestScore: number
  currentStreak: number
  bestStreak: number
  totalRuns: number
}
