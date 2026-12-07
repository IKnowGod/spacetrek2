import type {
  AnomalyId,
  CareerRecord,
  EnemyShipClassId,
  PowerStance,
  SectorAnomaly,
  ShipClassId,
  UpgradeDefinition,
  UpgradeId,
} from '../types/game'

export const POWER_STANCE_INFO: Record<
  PowerStance,
  { label: string; short: string; effect: string; colorClass: string }
> = {
  weapons: {
    label: 'WEAPONS',
    short: 'WEP',
    effect: '+25% Damage • +10% Crit • -10% Dodge',
    colorClass: 'text-rose-300 border-rose-500/50 bg-rose-950/75',
  },
  shields: {
    label: 'SHIELDS',
    short: 'SHD',
    effect: '-25% Shield Dmg Taken • +6% Shld Regen • -10% Dmg',
    colorClass: 'text-cyan-300 border-cyan-400/50 bg-cyan-950/75',
  },
  impulse: {
    label: 'IMPULSE',
    short: 'IMP',
    effect: '+18% Evasion • +10⚡ Regen/turn • -10% Dmg',
    colorClass: 'text-emerald-300 border-emerald-400/50 bg-emerald-950/75',
  },
}

export const SECTOR_ANOMALIES: Record<AnomalyId, SectorAnomaly> = {
  clear_space: {
    id: 'clear_space',
    name: 'Open Space',
    shortRule: 'Standard Tactical Parameters',
    description: 'Clear deep-space engagement zone with nominal sensors and shields.',
    accentClass: 'text-slate-300 border-slate-600/50 bg-slate-900/80',
  },
  mutara_nebula: {
    id: 'mutara_nebula',
    name: 'Mutara Nebula',
    shortRule: '-10% Acc • Half Shld Regen',
    description:
      'Dense ionized dust clouds disrupt sensors (-10% Accuracy, +8% Evasion) and cut passive shield regen in half.',
    accentClass: 'text-amber-300 border-amber-500/45 bg-amber-950/75',
  },
  ion_storm: {
    id: 'ion_storm',
    name: 'Ion Storm',
    shortRule: '+25% Energy • -18 Shld/t',
    description:
      'Volatile plasma arcs boost Energy weapons (+25% dmg) while draining 18 Shields from both ships each turn.',
    accentClass: 'text-cyan-300 border-cyan-400/45 bg-cyan-950/75',
  },
  tachyon_rift: {
    id: 'tachyon_rift',
    name: 'Tachyon Rift',
    shortRule: '+15⚡ Regen • +15% Overdrive',
    description:
      'High-energy subspace rift supercharges warp cores (+15 Reactor/turn) and accelerates Overdrive charging.',
    accentClass: 'text-sky-300 border-sky-400/45 bg-sky-950/75',
  },
  asteroid_field: {
    id: 'asteroid_field',
    name: 'Asteroid Belt',
    shortRule: '+20% Kinetic Crit • +8% Evade',
    description:
      'Drifting cover grants +8% Evasion to both vessels while Kinetic torpedoes gain +20% Critical Chance.',
    accentClass: 'text-orange-300 border-orange-500/45 bg-orange-950/75',
  },
}

export const UPGRADE_CATALOG: Record<UpgradeId, UpgradeDefinition> = {
  vampiric_deflector: {
    id: 'vampiric_deflector',
    name: 'Vampiric Deflector',
    category: 'defense',
    rarity: 'rare',
    shortTag: 'ENERGY LEECH 18%',
    description: 'All Energy attacks siphon 18% of total damage dealt straight into your Shields.',
    synergyHint: 'Sustain build • Pairs great with Weapons stance',
  },
  autoloading_bays: {
    id: 'autoloading_bays',
    name: 'Autoloading Torpedo Bays',
    category: 'offense',
    rarity: 'rare',
    shortTag: 'TORP -10⚡ +20%',
    description: 'Kinetic torpedoes cost 10 less Reactor Power and deal +20% damage.',
    synergyHint: 'Ordnance build • Spam Quantum & Micro-Torpedoes',
  },
  quantum_harmonics: {
    id: 'quantum_harmonics',
    name: 'Quantum Harmonics',
    category: 'offense',
    rarity: 'prototype',
    shortTag: 'BREAK +65 DMG',
    description:
      'Triggering a Shield Break detonates a subspace shockwave dealing 65 bonus Armor/Hull damage.',
    synergyHint: 'Shield-Breaker combo • Crushes tough cruisers & Borg',
  },
  polarized_plating: {
    id: 'polarized_plating',
    name: 'Polarized Ablative Plating',
    category: 'defense',
    rarity: 'standard',
    shortTag: '+60 ARM • -15% HULL',
    description: 'Gain +60 Max Armor, immediately restore +60 Armor, and take 15% less Hull damage.',
    synergyHint: 'Juggernaut build • Survives heavy torpedo salvos',
  },
  aux_warp_core: {
    id: 'aux_warp_core',
    name: 'Auxiliary Warp Core',
    category: 'tactical',
    rarity: 'standard',
    shortTag: '+12⚡/t • +30% ULT',
    description: 'Permanently gain +12 Reactor Regen per turn and start every battle with 30% Overdrive.',
    synergyHint: 'Tempo engine • Chain expensive abilities every turn',
  },
  targeting_subroutines: {
    id: 'targeting_subroutines',
    name: 'Targeting Subroutines',
    category: 'offense',
    rarity: 'standard',
    shortTag: '+18% CRIT • +12% ACC',
    description: 'All weapons gain +18% Critical Hit Chance and +12% Accuracy.',
    synergyHint: 'Crit build • Pierces cloaked Klingons & Romulans',
  },
  plasma_catalyst: {
    id: 'plasma_catalyst',
    name: 'Plasma Catalyst',
    category: 'offense',
    rarity: 'rare',
    shortTag: '45% BURN +12 DMG',
    description:
      'All damaging attacks have a 45% chance to ignite Plasma Burn, and Burn deals +12 bonus damage/turn.',
    synergyHint: 'DoT Meltdown • Wrecks high-hull bosses over time',
  },
  impulse_overhaul: {
    id: 'impulse_overhaul',
    name: 'Impulse Thruster Overhaul',
    category: 'tactical',
    rarity: 'prototype',
    shortTag: '+14% EVADE • DODGE +20⚡',
    description:
      'Gain +14% permanent Evasion. Whenever you evade an attack, gain +20⚡ Reactor & +25% Overdrive!',
    synergyHint: 'Dodge-Counter build • Unstoppable in Impulse Stance',
  },
  nanite_repair: {
    id: 'nanite_repair',
    name: 'Self-Repairing Nanites',
    category: 'defense',
    rarity: 'rare',
    shortTag: '+22 HULL/TURN',
    description: 'Hull nanites automatically repair +22 Hull Integrity at the end of every turn.',
    synergyHint: 'Endless Gauntlet sustain • Outlast attrition fights',
  },
  phase_modulators: {
    id: 'phase_modulators',
    name: 'Phase Modulators',
    category: 'offense',
    rarity: 'rare',
    shortTag: 'TORP +40% VS SHLD',
    description: 'Kinetic torpedoes partially phase-shift through shields (+0.40 shield multiplier).',
    synergyHint: 'Torpedo-First build • Fire heavy warheads anytime',
  },
  overclocked_capacitors: {
    id: 'overclocked_capacitors',
    name: 'Overclocked Capacitors',
    category: 'tactical',
    rarity: 'prototype',
    shortTag: 'CRIT: +15⚡ +20% ULT',
    description: 'Every Critical Hit refunds +15 Reactor Power and adds +20% Overdrive charge.',
    synergyHint: 'Crit-Ultimate loop • Fire Ultimates every 2–3 turns',
  },
  feedback_shields: {
    id: 'feedback_shields',
    name: 'Feedback Shield Grid',
    category: 'defense',
    rarity: 'prototype',
    shortTag: 'REFLECT 30% SHLD DMG',
    description: 'Whenever an enemy strikes your Shields, reflect 30% of that damage back at them.',
    synergyHint: 'Thorns Tank • Devastating with Shields Stance',
  },
  subspace_coils: {
    id: 'subspace_coils',
    name: 'Subspace Disruptor Coils',
    category: 'tactical',
    rarity: 'standard',
    shortTag: 'ENERGY -> BREACH',
    description: 'Every Energy attack inflicts Subsystem Breach (-10 enemy reactor regen) for 2 turns.',
    synergyHint: 'Control build • Starves enemy bosses of heavy moves',
  },
  reinforced_bulkheads: {
    id: 'reinforced_bulkheads',
    name: 'Reinforced Bulkheads',
    category: 'defense',
    rarity: 'standard',
    shortTag: '+85 MAX HULL • HEAL',
    description: 'Permanently increase Max Hull by +85 and immediately repair +95 Hull Integrity.',
    synergyHint: 'Vital survival upgrade before Sector 5 Borg Boss',
  },
  tactical_alpha: {
    id: 'tactical_alpha',
    name: 'Tactical Alpha Protocol',
    category: 'offense',
    rarity: 'prototype',
    shortTag: '1ST HIT: +45% CRIT',
    description: 'Your very first attack in each sector deals +45% damage and is a guaranteed Critical Hit.',
    synergyHint: 'Alpha Strike build • Instantly shatters enemy shields',
  },
}

export const ALL_UPGRADES: UpgradeDefinition[] = Object.values(UPGRADE_CATALOG)

export function drawUpgradeChoices(owned: UpgradeId[], count = 3): UpgradeDefinition[] {
  const pool = ALL_UPGRADES.filter((u) => !owned.includes(u.id))
  const source = pool.length >= count ? [...pool] : [...ALL_UPGRADES]
  const picked: UpgradeDefinition[] = []
  while (picked.length < count && source.length > 0) {
    const idx = Math.floor(Math.random() * source.length)
    picked.push(source.splice(idx, 1)[0])
  }
  return picked
}

export interface SectorEncounter {
  sector: number
  enemyClassId: ShipClassId
  anomaly: SectorAnomaly
  scaleFactor: number // scales enemy stats cleanly with sector depth
  sectorName: string
}

const SECTOR_TITLES = [
  'Border Patrol Sector',
  'Cardassian Demilitarized Zone',
  'Neutral Zone Outpost',
  'Gamma Quadrant Conduit',
  'Sector 001 — Borg Incursion',
]

export function generateSectorEncounter(sector: number): SectorEncounter {
  const anomalyKeys: AnomalyId[] = [
    'clear_space',
    'mutara_nebula',
    'ion_storm',
    'tachyon_rift',
    'asteroid_field',
  ]

  // Sector 1 is always Clear Space so first turn is crisp; Sectors 2+ roll exciting anomalies
  const anomalyId: AnomalyId =
    sector === 1
      ? 'clear_space'
      : anomalyKeys[1 + Math.floor(Math.random() * (anomalyKeys.length - 1))]

  // Escalating 5-sector gauntlet culminating in Borg Tactical Cube Boss every 5th sector
  let enemyClassId: EnemyShipClassId
  if (sector % 5 === 0) {
    enemyClassId = 'borg_cube'
  } else if (sector % 5 === 1) {
    enemyClassId = 'klingon_bop'
  } else if (sector % 5 === 2) {
    enemyClassId = 'cardassian_galor'
  } else if (sector % 5 === 3) {
    enemyClassId = 'romulan_warbird'
  } else {
    enemyClassId = 'dominion_bug'
  }

  // Gentle scaling: Sector 1 is slightly forgiving (0.9x), scaling smoothly for Endless Loop (6+)
  const loopTier = Math.floor((sector - 1) / 5)
  const scaleFactor = sector === 1 ? 0.92 : 1.0 + loopTier * 0.28 + ((sector - 1) % 5) * 0.04

  const baseTitle = SECTOR_TITLES[(sector - 1) % SECTOR_TITLES.length]
  const sectorName = loopTier > 0 ? `Deep Space ${sector} — ${baseTitle}` : baseTitle

  return {
    sector,
    enemyClassId,
    anomaly: SECTOR_ANOMALIES[anomalyId],
    scaleFactor,
    sectorName,
  }
}

// ================= PERSISTENT ADMIRAL CAREER RECORD =================
const STORAGE_KEY = 'starfleet_duel_career_v2'

export const DEFAULT_CAREER: CareerRecord = {
  totalWins: 0,
  bossesDefeated: 0,
  bestSector: 0,
  bestScore: 0,
  currentStreak: 0,
  bestStreak: 0,
  totalRuns: 0,
}

export function loadCareerRecord(): CareerRecord {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_CAREER }
    const parsed = JSON.parse(raw) as Partial<CareerRecord>
    return { ...DEFAULT_CAREER, ...parsed }
  } catch {
    return { ...DEFAULT_CAREER }
  }
}

export function saveCareerRecord(record: CareerRecord): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function getAdmiralRank(career: CareerRecord): string {
  if (career.bossesDefeated >= 3 || career.bestSector >= 8) return 'Fleet Admiral'
  if (career.bossesDefeated >= 1 || career.bestSector >= 5) return 'Rear Admiral'
  if (career.totalWins >= 6) return 'Captain'
  if (career.totalWins >= 3) return 'Commander'
  if (career.totalWins >= 1) return 'Lt. Commander'
  return 'Ensign'
}
