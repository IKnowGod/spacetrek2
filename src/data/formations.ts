import type { FleetFormationDefinition, FleetFormationId, SubsystemId } from '../types/game'

export const FLEET_FORMATIONS: Record<FleetFormationId, FleetFormationDefinition> = {
  wedge: {
    id: 'wedge',
    name: 'Attack Wedge',
    shortLabel: 'WEDGE',
    tagline: 'Spearhead V-formation focusing overlapping firing arcs on one target.',
    bonuses: '+18% Dmg • +12% Crit',
    tradeoff: '-10% Evasion',
    offenseMult: 1.18,
    incomingMult: 1.0,
    critBonus: 12,
    evasionBonus: -10,
    subsystemDmgMult: 1.0,
    splashMitigation: 0,
    shieldRegenBonus: 0,
    reactorRegenBonus: 0,
    accentColor: '#fb7185',
  },
  phalanx: {
    id: 'phalanx',
    name: 'Phalanx Wall',
    shortLabel: 'PHALANX',
    tagline: 'Locked defensive shield-wall line absorbing heavy enemy barrages.',
    bonuses: '-22% Dmg Taken • +7% Shld Regen',
    tradeoff: '-10% Offense',
    offenseMult: 0.9,
    incomingMult: 0.78,
    critBonus: 0,
    evasionBonus: -4,
    subsystemDmgMult: 0.95,
    splashMitigation: 0.2,
    shieldRegenBonus: 0.07,
    reactorRegenBonus: 0,
    accentColor: '#38bdf8',
  },
  pincer: {
    id: 'pincer',
    name: 'Flanking Pincer',
    shortLabel: 'PINCER',
    tagline: 'Split upper & lower assault wings exposing hostile subsystems.',
    bonuses: '+35% Subsystem Dmg • +10% Evade',
    tradeoff: 'Balanced Hull',
    offenseMult: 1.04,
    incomingMult: 1.04,
    critBonus: 6,
    evasionBonus: 10,
    subsystemDmgMult: 1.35,
    splashMitigation: 0.15,
    shieldRegenBonus: 0,
    reactorRegenBonus: 0,
    accentColor: '#fbbf24',
  },
  echelon: {
    id: 'echelon',
    name: 'Echelon Screen',
    shortLabel: 'ECHELON',
    tagline: 'Dispersed diagonal screen neutralizing AoE splashes & heavy sweeps.',
    bonuses: '-65% Splash Dmg • +18% Evade • +8⚡',
    tradeoff: '-5% Offense',
    offenseMult: 0.95,
    incomingMult: 0.96,
    critBonus: 0,
    evasionBonus: 18,
    subsystemDmgMult: 1.0,
    splashMitigation: 0.65,
    shieldRegenBonus: 0.02,
    reactorRegenBonus: 8,
    accentColor: '#34d399',
  },
}

export const FORMATION_LIST: FleetFormationDefinition[] = [
  FLEET_FORMATIONS.wedge,
  FLEET_FORMATIONS.phalanx,
  FLEET_FORMATIONS.pincer,
  FLEET_FORMATIONS.echelon,
]

export interface FormationSlotCoord {
  /** Percentage from left (player) or right (enemy) */
  xPct: number
  /** Percentage from bottom (player) or top (enemy) */
  yPct: number
  scale: number
}

/**
 * Distinct, non-overlapping geometric 2.5D isometric fleet formations!
 * Switching formations visibly moves every ship into true tactical geometry.
 */
export const FORMATION_SLOTS: Record<FleetFormationId, FormationSlotCoord[]> = {
  // ⚔️ ATTACK WEDGE: Tight geometric V-spearhead pointing toward the enemy!
  wedge: [
    { xPct: 33, yPct: 34, scale: 1.0 }, // 0: Spearhead Flagship (Lead tip of the V!)
    { xPct: 18, yPct: 58, scale: 0.8 }, // 1: Upper V-Wing
    { xPct: 18, yPct: 10, scale: 0.8 }, // 2: Lower V-Wing
    { xPct: 4, yPct: 71, scale: 0.72 }, // 3: Upper Rear V-Flank
    { xPct: 4, yPct: 34, scale: 0.72 }, // 4: Center-Rear Support
    { xPct: 4, yPct: 3, scale: 0.7 }, // 5: Lower Rear V-Flank
  ],
  // 🛡️ PHALANX WALL: Tight defensive line-abreast diagonal wall locking overlapping shields!
  phalanx: [
    { xPct: 24, yPct: 36, scale: 1.0 }, // 0: Center Wall Flagship
    { xPct: 16, yPct: 62, scale: 0.8 }, // 1: Upper Wall Escort
    { xPct: 32, yPct: 10, scale: 0.8 }, // 2: Lower Wall Escort
    { xPct: 4, yPct: 44, scale: 0.74 }, // 3: Rear Wall Anchor
    { xPct: 28, yPct: 66, scale: 0.68 }, // 4: Forward Upper Screen
    { xPct: 9, yPct: 14, scale: 0.7 }, // 5: Rear Lower Anchor
  ],
  // 🎯 FLANKING PINCER: Split high & low envelopment claws surrounding the enemy!
  pincer: [
    { xPct: 14, yPct: 36, scale: 1.0 }, // 0: Central Command Anchor
    { xPct: 27, yPct: 69, scale: 0.8 }, // 1: North Claw Lead
    { xPct: 35, yPct: 5, scale: 0.8 }, // 2: South Claw Lead
    { xPct: 6, yPct: 66, scale: 0.74 }, // 3: North Claw Support
    { xPct: 39, yPct: 55, scale: 0.7 }, // 4: North Envelopment Tip
    { xPct: 13, yPct: 5, scale: 0.7 }, // 5: South Claw Support
  ],
  // 💨 ECHELON SCREEN: Wide staggered diagonal anti-splash dispersion!
  echelon: [
    { xPct: 17, yPct: 29, scale: 1.0 }, // 0: Center-Mid
    { xPct: 3, yPct: 57, scale: 0.8 }, // 1: High-Left
    { xPct: 34, yPct: 6, scale: 0.8 }, // 2: Low-Right
    { xPct: 3, yPct: 7, scale: 0.76 }, // 3: Low-Left Reserve
    { xPct: 36, yPct: 50, scale: 0.7 }, // 4: High-Right Vanguard
    { xPct: 19, yPct: 70, scale: 0.68 }, // 5: Top-Center Screen
  ],
}

export const SUBSYSTEM_META: Record<
  SubsystemId,
  {
    name: string
    short: string
    damagedEffect: string
    offlineEffect: string
    color: string
    badgeClass: string
  }
> = {
  weapons: {
    name: 'Weapons Array',
    short: 'WEP',
    damagedEffect: '-25% Attack Dmg',
    offlineEffect: '-50% Dmg • Heavy Torpedoes LOCKED',
    color: '#fb7185',
    badgeClass: 'border-rose-400/60 bg-rose-950/85 text-rose-200',
  },
  shields: {
    name: 'Shield Emitters',
    short: 'SHD',
    damagedEffect: '0% Shield Regen',
    offlineEffect: '0% Regen • +35% Shld Dmg Taken',
    color: '#38bdf8',
    badgeClass: 'border-sky-400/60 bg-sky-950/85 text-sky-200',
  },
  engines: {
    name: 'Impulse & Warp Drives',
    short: 'ENG',
    damagedEffect: '0% Evasion',
    offlineEffect: 'Adrift • +25% Crit Taken • No Formation',
    color: '#fbbf24',
    badgeClass: 'border-amber-400/60 bg-amber-950/85 text-amber-200',
  },
  reactor: {
    name: 'Warp Core',
    short: 'CORE',
    damagedEffect: '-12 Reactor Regen/t',
    offlineEffect: '-20⚡ Regen • 22 Core Leak Burn/t',
    color: '#c084fc',
    badgeClass: 'border-purple-400/60 bg-purple-950/85 text-purple-200',
  },
}
