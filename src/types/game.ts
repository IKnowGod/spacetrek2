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
  | 'borg_sphere'
  | 'borg_cube'

export type DeployableCraftId =
  | 'aquarius_corvette'
  | 'danube_corvette'
  | 'prometheus_vector'
  | 'peregrine_fighters'
  | 'photon_bombers'
  | 'klingon_fighters'
  | 'borg_drones'

export type ShipClassId = PlayerShipClassId | EnemyShipClassId | DeployableCraftId

export type UnitRole = 'flagship' | 'capital' | 'corvette' | 'fighter' | 'bomber'

export type FactionId = 'federation' | 'klingon' | 'romulan' | 'cardassian' | 'dominion' | 'borg'

export type GameMode = 'campaign' | 'skirmish'

export type SkirmishSize = 1 | 3 | 5

export type SpaceBiomeId =
  | 'frontier'
  | 'nebula'
  | 'planet'
  | 'binary_star'
  | 'asteroid_belt'
  | 'borg_conduit'

export type PowerStance = 'weapons' | 'shields' | 'impulse'

export type SubsystemId = 'weapons' | 'shields' | 'engines' | 'reactor'

export type TargetSubsystem = 'hull' | SubsystemId

export type SubsystemHealthMap = Record<SubsystemId, number>

export type FleetFormationId = 'wedge' | 'phalanx' | 'pincer' | 'echelon'

export interface FleetFormationDefinition {
  id: FleetFormationId
  name: string
  shortLabel: string
  tagline: string
  bonuses: string
  tradeoff: string
  offenseMult: number
  incomingMult: number
  critBonus: number
  evasionBonus: number
  subsystemDmgMult: number
  splashMitigation: number
  shieldRegenBonus: number
  reactorRegenBonus: number
  accentColor: string
}

export type DamageType = 'energy' | 'kinetic' | 'utility'

export type AttackVfxType =
  | 'pulse_phaser'
  | 'phaser_array'
  | 'wide_phaser'
  | 'precision_lance'
  | 'dual_phaser'
  | 'regen_phaser'
  | 'tachyon_drain'
  // 8 Distinct Differentiated Missiles & Torpedoes
  | 'photon_torpedo'
  | 'quantum_torpedo'
  | 'tricobalt_torpedo'
  | 'transphasic_torpedo'
  | 'micro_torpedo_swarm'
  | 'plasma_torpedo'
  | 'bomber_payload'
  | 'gravimetric_torpedo'
  // Craft / Tactical / Alien
  | 'fighter_strafe'
  | 'multi_vector_assault'
  | 'cloak_roll'
  | 'shield_boost'
  | 'armor_boost'
  | 'sensor_lock'
  | 'overcharge'
  | 'corvette_detach'
  | 'launch_craft'
  | 'countermeasures'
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
  | 'flanked'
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
  accuracy: number
  critChance: number
  vfx: AttackVfxType
  subtitle: string
  tooltip: string
  oneTimeUse?: boolean
  isUltimate?: boolean
  guaranteedCrit?: boolean
  aoeSplashRatio?: number
  /** Bonus multiplier vs enemy Fighters & Bombers (anti-craft flak/intercept) */
  antiCraftMultiplier?: number
  /** Deploy a persistent, killable Fighter/Bomber squadron OR split off a Corvette! */
  deployCraft?: {
    craftId: DeployableCraftId
    /** Cooldown turns AFTER the deployed unit is destroyed before it can be relaunched */
    relaunchCooldownTurns: number
    /** True if this is a one-per-battle Corvette detachment from the capital ship */
    isCorvetteSplit?: boolean
  }
  /** Heal shields on friendly flagship (e.g. Support Corvette / Medic) */
  restoreAllyFlagshipShields?: number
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
  intentTag?: string
}

export interface ShipClassDefinition {
  id: ShipClassId
  faction: FactionId
  unitRole: UnitRole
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
  baseEvasion: number
  overdriveRate?: number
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
  cost: number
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

export type RecruitShipKey = 'defiant' | 'sovereign' | 'intrepid' | 'akira' | 'prometheus' | 'odyssey'

export interface ShipBattleState {
  uid: string
  side: 'player' | 'enemy'
  slotIndex: number
  isFlagship: boolean
  unitRole: UnitRole
  classId: ShipClassId
  faction: FactionId
  isBoss?: boolean
  /** If launched by a carrier/capital ship, stores parent uid */
  parentUid?: string
  /** If this ship launched a persistent craft, track cooldown turns after craft destruction */
  craftCooldowns: Record<string, number>
  /** Whether this ship already split off its Corvette in this battle */
  corvetteDetached: boolean
  /** Per-ship turn tracking so player controls EVERY active ship! */
  hasActed: boolean
  /** Visual warp-in arrival timestamp */
  warpedInAt?: number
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
  overdriveRate: number
  overdrive: number
  stance: PowerStance
  /** Live targetable subsystem integrities (0..100). <50 = Damaged, 0 = Offline! */
  subsystems: SubsystemHealthMap
  statuses: StatusEffect[]
  usedOneTimeMoves: string[]
  firstAttackDone: boolean
}

export type MapNodeType = 'start' | 'combat' | 'event' | 'starbase' | 'elite' | 'boss'

export type PortraitId =
  | 'admiral'
  | 'tactical'
  | 'klingon'
  | 'romulan'
  | 'cardassian'
  | 'dominion'
  | 'borg'

export interface CampaignNode {
  id: string
  col: number
  row: number
  type: MapNodeType
  name: string
  biome: SpaceBiomeId
  anomaly: AnomalyId
  nextIds: string[]
  visited: boolean
  /** Narrative lane & tactical briefing so route choices have real meaning */
  routeTag?: string
  storySummary: string
  tacticalHint?: string
  threatDelta?: number
  moraleDelta?: number
  storyFlag?: string
  introHail?: {
    speakerName: string
    speakerTitle: string
    portrait: PortraitId
    dialogue: string
    consequenceHint?: string
    accent: 'cyan' | 'amber' | 'emerald' | 'rose'
  }
  enemyRoster?: ShipClassId[]
  enemyScale?: number
  rewardDilithium?: number
  eventId?: string
}

export interface CampaignMap {
  sector: number
  sectorTitle: string
  actObjective: string
  nodes: CampaignNode[]
  currentNodeId: string
}

export interface CampaignStoryState {
  threatLevel: number // 0..100: raises enemy fleet combat readiness & reinforcement chance
  fleetMorale: number // 0..100: boosts fleet crit & repair efficiency
  storyFlags: string[] // persistent story outcomes carrying across Acts I-III
  /** Strategic mid-game milestones completed in current sector */
  completedObjectives: string[]
}

export interface IncomingReinforcement {
  classId: ShipClassId
  faction: FactionId
  shipName: string
  className: string
  turnsRemaining: number
}

export interface StoryChoice {
  id: string
  label: string
  sublabel: string
  outcomeText: string
  dilithiumDelta?: number
  hullDeltaPct?: number
  threatDelta?: number
  moraleDelta?: number
  storyFlag?: string
  freeUpgrade?: boolean
  recruitShipClass?: PlayerShipClassId
  triggerCombat?: {
    enemies: ShipClassId[]
    biome: SpaceBiomeId
    rewardDilithium: number
  }
}

export interface StoryEventDefinition {
  id: string
  title: string
  tag: string
  biome: SpaceBiomeId
  speakerName?: string
  speakerTitle?: string
  portrait?: PortraitId
  narrative: string
  choices: StoryChoice[]
}

export interface EnemyIntentPlan {
  move: MoveDefinition
  targetUid: string
  targetSubsystem: TargetSubsystem
}

export type GameScreen = 'select' | 'map' | 'event' | 'starbase' | 'combat' | 'upgrade' | 'summary'

export type TurnPhase =
  | 'player_input'
  | 'player_animating'
  | 'enemy_thinking'
  | 'enemy_animating'
  | 'game_over'

export interface FloatingTextItem {
  id: string
  shipUid: string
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
  targetSubsystem: TargetSubsystem
  subsystemDamage: number
  subsystemCrossedState?: 'damaged' | 'offline' | null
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
  attackerUid: string
  targetUids: string[]
  hit: boolean
  isCrit: boolean
  shieldHit: boolean
  hullHit: boolean
  startedAt: number
  durationMs: number
}

export type FactionWarpStyle =
  | 'starfleet_streak'
  | 'homeworld_window'
  | 'decloak_ripple'
  | 'borg_conduit'

export interface ExplosionEvent2D {
  id: string
  shipUid: string
  /** Pre-captured stage pixel coordinates so explosions fire reliably even after ship unmounts */
  x?: number
  y?: number
  intensity: 'hit' | 'heavy' | 'destroy' | 'warp_in' | 'detach'
  warpStyle?: FactionWarpStyle
  color: string
  startedAt: number
}

export interface CinematicBanner {
  id: string
  kind:
    | 'warp_transit'
    | 'bridge_comms'
    | 'warp_in'
    | 'warp_out'
    | 'reinforcement'
    | 'corvette_detach'
    | 'corvette_undock'
    | 'retreat'
    | 'ultimate'
    | 'boss_intro'
    | 'ship_breach'
    | 'victory'
  eyebrow: string
  title: string
  subtitle?: string
  dialogue?: string
  speakerName?: string
  speakerTitle?: string
  portrait?: PortraitId
  stardate?: string
  consequenceHint?: string
  fleetPreviewClasses?: ShipClassId[]
  /** Dedicated Corvette Undocking cinematic visual pair */
  motherClassId?: ShipClassId
  corvetteClassId?: ShipClassId
  /** True for interactive story/boss cutscenes the player clicks Continue or presses Space to advance */
  interactive?: boolean
  accent: 'cyan' | 'amber' | 'emerald' | 'rose'
}

export interface BattleStats {
  mode: GameMode
  sector: number
  nodesCleared: number
  shipsDefeated: number
  turns: number
  playerDamageDealt: number
  playerDamageTaken: number
  playerCrits: number
  playerHighestHit: number
  shieldBreaks: number
  ultimatesFired: number
  dilithiumEarned: number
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
