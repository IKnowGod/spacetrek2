import type {
  AnomalyId,
  CampaignMap,
  CampaignNode,
  CareerRecord,
  PowerStance,
  SectorAnomaly,
  SpaceBiomeId,
  StoryEventDefinition,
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

export const BIOME_LABELS: Record<SpaceBiomeId, { name: string; badgeClass: string }> = {
  frontier: { name: 'Deep Space Frontier', badgeClass: 'text-sky-300 border-sky-400/35 bg-sky-950/60' },
  nebula: { name: 'Mutara Crimson Nebula', badgeClass: 'text-rose-300 border-rose-400/40 bg-rose-950/60' },
  planet: { name: 'Ringed Class-M Orbit', badgeClass: 'text-cyan-300 border-cyan-400/40 bg-cyan-950/60' },
  binary_star: { name: 'Binary Sun Corona', badgeClass: 'text-amber-300 border-amber-400/40 bg-amber-950/60' },
  asteroid_belt: { name: 'Drifting Asteroid Belt', badgeClass: 'text-orange-300 border-orange-400/40 bg-orange-950/60' },
  borg_conduit: { name: 'Borg Transwarp Conduit', badgeClass: 'text-emerald-300 border-emerald-400/45 bg-emerald-950/70' },
}

export const SECTOR_ANOMALIES: Record<AnomalyId, SectorAnomaly> = {
  clear_space: {
    id: 'clear_space',
    name: 'Open Space',
    shortRule: 'Nominal Combat Grid',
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
      'Volatile plasma arcs boost Energy weapons (+25% dmg) while draining 18 Shields from ships each turn.',
    accentClass: 'text-cyan-300 border-cyan-400/45 bg-cyan-950/75',
  },
  tachyon_rift: {
    id: 'tachyon_rift',
    name: 'Tachyon Rift',
    shortRule: '+15⚡ Regen • +30% Overdrive',
    description:
      'High-energy subspace rift supercharges warp cores (+15 Reactor/turn) and accelerates Overdrive charging.',
    accentClass: 'text-sky-300 border-sky-400/45 bg-sky-950/75',
  },
  asteroid_field: {
    id: 'asteroid_field',
    name: 'Asteroid Belt',
    shortRule: '+20% Kinetic Crit • +8% Evade',
    description:
      'Drifting cover grants +8% Evasion while Kinetic torpedoes gain +20% Critical Chance.',
    accentClass: 'text-orange-300 border-orange-500/45 bg-orange-950/75',
  },
}

export const UPGRADE_CATALOG: Record<UpgradeId, UpgradeDefinition> = {
  vampiric_deflector: {
    id: 'vampiric_deflector',
    name: 'Vampiric Deflector',
    category: 'defense',
    rarity: 'rare',
    cost: 110,
    shortTag: 'ENERGY LEECH 18%',
    description: 'All Federation Energy attacks siphon 18% of total damage dealt straight into Shields.',
    synergyHint: 'Fleet sustain • Pairs great with Weapons stance',
  },
  autoloading_bays: {
    id: 'autoloading_bays',
    name: 'Autoloading Torpedo Bays',
    category: 'offense',
    rarity: 'rare',
    cost: 115,
    shortTag: 'TORP -10⚡ +20%',
    description: 'Kinetic torpedoes cost 10 less Reactor Power and deal +20% damage across your fleet.',
    synergyHint: 'Ordnance build • Spam Quantum & Micro-Torpedoes',
  },
  quantum_harmonics: {
    id: 'quantum_harmonics',
    name: 'Quantum Harmonics',
    category: 'offense',
    rarity: 'prototype',
    cost: 140,
    shortTag: 'BREAK +65 DMG',
    description:
      'Triggering a Shield Break detonates a subspace shockwave dealing 65 bonus Armor/Hull damage.',
    synergyHint: 'Shield-Breaker combo • Crushes cruisers & Borg',
  },
  polarized_plating: {
    id: 'polarized_plating',
    name: 'Polarized Ablative Plating',
    category: 'defense',
    rarity: 'standard',
    cost: 90,
    shortTag: '+60 ARM • -15% HULL',
    description: 'Flagship gains +60 Max Armor, restores +60 Armor, and your fleet takes 15% less Hull damage.',
    synergyHint: 'Juggernaut build • Survives 5-6 ship armadas',
  },
  aux_warp_core: {
    id: 'aux_warp_core',
    name: 'Auxiliary Warp Core',
    category: 'tactical',
    rarity: 'standard',
    cost: 95,
    shortTag: '+12⚡/t • +30% ULT',
    description: 'Flagship gains +12 Reactor Regen per turn and starts every battle with 30% Overdrive.',
    synergyHint: 'Tempo engine • Chain expensive abilities & launches',
  },
  targeting_subroutines: {
    id: 'targeting_subroutines',
    name: 'Targeting Subroutines',
    category: 'offense',
    rarity: 'standard',
    cost: 95,
    shortTag: '+18% CRIT • +12% ACC',
    description: 'All Federation ships gain +18% Critical Hit Chance and +12% Accuracy.',
    synergyHint: 'Crit build • Pierces cloaked raiders & enemy fighters',
  },
  plasma_catalyst: {
    id: 'plasma_catalyst',
    name: 'Plasma Catalyst',
    category: 'offense',
    rarity: 'rare',
    cost: 115,
    shortTag: '45% BURN +12 DMG',
    description:
      'All damaging attacks have a 45% chance to ignite Plasma Burn, and Burn deals +12 bonus damage/turn.',
    synergyHint: 'DoT Meltdown • Melts Borg Cubes & capital ships',
  },
  impulse_overhaul: {
    id: 'impulse_overhaul',
    name: 'Impulse Thruster Overhaul',
    category: 'tactical',
    rarity: 'prototype',
    cost: 135,
    shortTag: '+14% EVADE • DODGE +20⚡',
    description:
      'Flagship gains +14% permanent Evasion. Dodging an attack grants +20⚡ Reactor & +25% Overdrive!',
    synergyHint: 'Dodge-Counter build • Unstoppable in Impulse Stance',
  },
  nanite_repair: {
    id: 'nanite_repair',
    name: 'Self-Repairing Nanites',
    category: 'defense',
    rarity: 'rare',
    cost: 120,
    shortTag: '+22 HULL/TURN',
    description: 'Hull nanites automatically repair +22 Hull on your Flagship (+12 on escorts) every turn.',
    synergyHint: 'Campaign endurance • Keeps Corvettes & Fleet alive',
  },
  phase_modulators: {
    id: 'phase_modulators',
    name: 'Phase Modulators',
    category: 'offense',
    rarity: 'rare',
    cost: 115,
    shortTag: 'TORP +40% VS SHLD',
    description: 'Kinetic torpedoes partially phase-shift through shields (+0.40 shield multiplier).',
    synergyHint: 'Torpedo-First build • Fire heavy warheads anytime',
  },
  overclocked_capacitors: {
    id: 'overclocked_capacitors',
    name: 'Overclocked Capacitors',
    category: 'tactical',
    rarity: 'prototype',
    cost: 140,
    shortTag: 'CRIT: +15⚡ +20% ULT',
    description: 'Every Critical Hit refunds +15 Reactor Power and adds +20% Overdrive charge.',
    synergyHint: 'Crit-Ultimate loop • Unleash Ultimates every 2 turns',
  },
  feedback_shields: {
    id: 'feedback_shields',
    name: 'Feedback Shield Grid',
    category: 'defense',
    rarity: 'prototype',
    cost: 135,
    shortTag: 'REFLECT 30% SHLD DMG',
    description: 'Whenever an enemy strikes your Shields, reflect 30% of that damage back at them.',
    synergyHint: 'Thorns Tank • Devastating against 5-ship armadas',
  },
  subspace_coils: {
    id: 'subspace_coils',
    name: 'Subspace Disruptor Coils',
    category: 'tactical',
    rarity: 'standard',
    cost: 90,
    shortTag: 'ENERGY -> BREACH',
    description: 'Every Energy attack inflicts Subsystem Breach (-10 enemy reactor regen) for 2 turns.',
    synergyHint: 'Control build • Starves enemy bosses of heavy salvos',
  },
  reinforced_bulkheads: {
    id: 'reinforced_bulkheads',
    name: 'Reinforced Bulkheads',
    category: 'defense',
    rarity: 'standard',
    cost: 95,
    shortTag: '+85 MAX HULL • HEAL',
    description: 'Permanently increase Flagship Max Hull by +85 and immediately repair +95 Hull.',
    synergyHint: 'Vital survival boost before the 6-ship Borg Armada',
  },
  tactical_alpha: {
    id: 'tactical_alpha',
    name: 'Tactical Alpha Protocol',
    category: 'offense',
    rarity: 'prototype',
    cost: 135,
    shortTag: '1ST HIT: +45% CRIT',
    description: 'Your Flagship’s first attack each battle deals +45% damage and is a guaranteed Crit.',
    synergyHint: 'Alpha Strike build • Instantly delete an enemy ship',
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

// ================= INTERACTIVE STAR TREK STORY EVENTS =================
export const STORY_EVENTS: StoryEventDefinition[] = [
  {
    id: 'distress_frigate',
    title: 'Distress Call: Stranded Defiant Escort',
    tag: 'SUBSPACE DISTRESS',
    biome: 'nebula',
    narrative:
      'Long-range sensors pick up a faint Starfleet transponder inside the glowing crimson Mutara Nebula. A Defiant-class raider is holding off Klingon fighters with failing impulse coils.',
    choices: [
      {
        id: 'rescue_defiant',
        label: 'Intercept & Tow Into Your Task Force',
        sublabel: 'Recruit controllable Defiant-Class Ship to your Fleet • -8% Hull risk',
        outcomeText:
          'Your repair teams stabilize their warp core under fire! The Defiant-class escort locks into your Fleet Roster — ready to fight or Warp In as reinforcements!',
        hullDeltaPct: -0.08,
        recruitShipClass: 'defiant',
      },
      {
        id: 'ambush_raider',
        label: 'Spring an Ambush on the Klingon Pack',
        sublabel: 'Enter Fleet Combat (Bird-of-Prey + 2 Fighter Wings) • +175 Dilithium',
        outcomeText: 'Red Alert! A Klingon Bird-of-Prey and twin To’Duj Fighter Wings decloak off starboard!',
        triggerCombat: {
          enemies: ['klingon_bop', 'klingon_fighters', 'klingon_fighters'],
          biome: 'nebula',
          rewardDilithium: 175,
        },
      },
      {
        id: 'salvage_pods',
        label: 'Beam Survivors & Salvage Dilithium',
        sublabel: 'Safe • +95 Dilithium Credits',
        outcomeText:
          'You beam the crew safely aboard and recover refined dilithium canisters before slipping back to warp.',
        dilithiumDelta: 95,
      },
    ],
  },
  {
    id: 'ferengi_outpost',
    title: 'Ferengi Free-Trade Listening Post',
    tag: 'DIPLOMATIC CONTACT',
    biome: 'planet',
    narrative:
      'In orbit around a ringed Class-M planet, DaiMon Prak hails your bridge: "Federation Captain! For a modest Dilithium investment, I have experimental Starfleet tactical hardware... or instant hull repairs!"',
    choices: [
      {
        id: 'buy_prototype',
        label: 'Acquire Experimental Tech Crate (-90 Dilithium)',
        sublabel: 'Draft 1 of 3 Starship Tech Upgrades immediately',
        outcomeText:
          'Rule of Acquisition #34: War is good for business. Your chief engineer confirms the hardware is authentic prototype Starfleet tech!',
        dilithiumDelta: -90,
        freeUpgrade: true,
      },
      {
        id: 'buy_repair',
        label: 'Purchase Emergency Hull Plating (-60 Dilithium)',
        sublabel: 'Repair +45% Hull across your entire Fleet',
        outcomeText:
          'Ferengi workbees weld fresh tritanium plating across your task force hulls.',
        dilithiumDelta: -60,
        hullDeltaPct: 0.45,
      },
      {
        id: 'threaten_contraband',
        label: 'Scan Cargo for Confiscated Starfleet Reserves',
        sublabel: 'Diplomatic pressure • Gain +95 Dilithium',
        outcomeText:
          'Your targeting lock makes Prak sweat. He jettisons a crate of refined Dilithium and warps away!',
        dilithiumDelta: 95,
      },
    ],
  },
  {
    id: 'derelict_borg_probe',
    title: 'Derelict Borg Recon Sphere',
    tag: 'ANOMALY INVESTIGATION',
    biome: 'borg_conduit',
    narrative:
      'A crippled Borg Sphere floats inside an emerald transwarp rift, its drones dormant. Extracting its tactical subroutines could supercharge your fleet — if its automated defenses stay offline.',
    choices: [
      {
        id: 'extract_matrix',
        label: 'Beam Over an Away Team for Tech Matrix',
        sublabel: 'Free Tech Upgrade • -14% Hull from feedback surge',
        outcomeText:
          'An emerald arc scorches your ventral hull, but the away team escapes with intact Borg targeting algorithms!',
        hullDeltaPct: -0.14,
        freeUpgrade: true,
      },
      {
        id: 'destroy_sphere',
        label: 'Engage & Destroy the Active Sphere',
        sublabel: 'Fleet Clash (Borg Sphere + 2 Drone Swarms) • +190 Dilithium & Upgrade',
        outcomeText:
          'The Sphere activates emerald lasers and launches twin Drone Swarms!',
        triggerCombat: {
          enemies: ['borg_sphere', 'borg_drones', 'borg_drones'],
          biome: 'borg_conduit',
          rewardDilithium: 190,
        },
      },
      {
        id: 'scan_distance',
        label: 'Long-Range Passive Sensor Sweep',
        sublabel: 'Safe • +75 Dilithium + +15% Fleet Repair',
        outcomeText:
          'You relay Borg frequency telemetry to Starfleet Command while engineers patch hull stress.',
        dilithiumDelta: 75,
        hullDeltaPct: 0.15,
      },
    ],
  },
  {
    id: 'carrier_rendezvous',
    title: 'Lost Akira Carrier in Binary Corona',
    tag: 'FLEET RENDEZVOUS',
    biome: 'binary_star',
    narrative:
      'Bathed in golden flares between twin suns, an Akira-class Strike Carrier hails your flagship. Their navigation core was damaged in a Romulan ambush and they ask to join your Task Force!',
    choices: [
      {
        id: 'recruit_akira',
        label: 'Integrate Akira Carrier Into Your Fleet',
        sublabel: 'Adds Controllable Akira Carrier (Fighters & Bombers!) to Fleet / Reserves',
        outcomeText:
          'The Akira-class carrier syncs tactical networks with your flagship — Peregrine Fighters and Photon Bombers standing by!',
        recruitShipClass: 'akira',
      },
      {
        id: 'transfer_supplies',
        label: 'Escort to Starbase & Share Supplies',
        sublabel: '+35% Fleet Hull Repair + +90 Dilithium',
        outcomeText:
          'Their engineers reinforce your hulls and transfer surplus dilithium pods.',
        hullDeltaPct: 0.35,
        dilithiumDelta: 90,
      },
    ],
  },
  {
    id: 'science_rendezvous',
    title: 'Intrepid Science Vessel Requests Escort',
    tag: 'TACTICAL ALLIANCE',
    biome: 'planet',
    narrative:
      'An Intrepid-class science vessel returning from the Badlands offers to join your armada with Tachyon Drain beams and shield-piercing Transphasic Torpedoes.',
    choices: [
      {
        id: 'recruit_intrepid',
        label: 'Add Intrepid Science Ship to Your Fleet',
        sublabel: 'Recruits Controllable Intrepid Vessel into Active Fleet or Warp Reserves',
        outcomeText:
          'The Intrepid locks into formation with your task force — warp coils humming for immediate deployment!',
        recruitShipClass: 'intrepid',
      },
      {
        id: 'trade_data',
        label: 'Download Tactical Sensor Charts',
        sublabel: 'Free Tech Upgrade + +60 Dilithium',
        outcomeText:
          'Their telemetry unlocks a major combat efficiency upgrade across your fleet.',
        freeUpgrade: true,
        dilithiumDelta: 60,
      },
    ],
  },
]

const SYSTEM_NAMES = [
  'Starbase 74',
  'Wolf 359 Outpost',
  'Mutara Reach',
  'Bajoran Sector',
  'Chin’toka Rim',
  'Romulan Neutral Zone',
  'Transwarp Hub 001',
]

const BIOME_POOL: SpaceBiomeId[] = ['frontier', 'nebula', 'planet', 'binary_star', 'asteroid_belt']

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export function generateCampaignMap(sector: number): CampaignMap {
  const scaleBase = sector === 1 ? 0.85 : 1.0 + (sector - 1) * 0.22
  const nodes: CampaignNode[] = []

  // Col 0: Beginning — Starbase Launch
  nodes.push({
    id: 'c0-r1',
    col: 0,
    row: 1,
    type: 'start',
    name: `Starbase ${73 + sector}`,
    biome: 'planet',
    anomaly: 'clear_space',
    nextIds: ['c1-r0', 'c1-r2'],
    visited: true,
  })

  // Col 1: Early Frontier
  nodes.push(
    {
      id: 'c1-r0',
      col: 1,
      row: 0,
      type: 'combat',
      name: 'Klingon Border Pack',
      biome: 'frontier',
      anomaly: 'clear_space',
      nextIds: ['c2-r0', 'c2-r1'],
      visited: false,
      enemyRoster: ['klingon_bop', 'klingon_fighters'],
      enemyScale: scaleBase,
      rewardDilithium: 105,
    },
    {
      id: 'c1-r2',
      col: 1,
      row: 2,
      type: 'event',
      name: 'Mutara Distress Call',
      biome: 'nebula',
      anomaly: 'mutara_nebula',
      nextIds: ['c2-r1', 'c2-r2'],
      visited: false,
      eventId: 'distress_frigate',
    }
  )

  // Col 2: Middle Act I
  const midEvent1 = pickRandom(['ferengi_outpost', 'carrier_rendezvous', 'science_rendezvous'])
  nodes.push(
    {
      id: 'c2-r0',
      col: 2,
      row: 0,
      type: 'event',
      name: 'Binary Star Signal',
      biome: 'binary_star',
      anomaly: 'ion_storm',
      nextIds: ['c3-r0', 'c3-r1'],
      visited: false,
      eventId: midEvent1,
    },
    {
      id: 'c2-r1',
      col: 2,
      row: 1,
      type: 'combat',
      name: 'Cardassian Strike Wing',
      biome: 'asteroid_belt',
      anomaly: 'asteroid_field',
      nextIds: ['c3-r0', 'c3-r1', 'c3-r2'],
      visited: false,
      enemyRoster: ['cardassian_galor', 'klingon_bop', 'klingon_fighters'],
      enemyScale: scaleBase * 0.96,
      rewardDilithium: 140,
    },
    {
      id: 'c2-r2',
      col: 2,
      row: 2,
      type: 'starbase',
      name: 'Deep Space Spacedock',
      biome: 'planet',
      anomaly: 'clear_space',
      nextIds: ['c3-r1', 'c3-r2'],
      visited: false,
    }
  )

  // Col 3: Middle Act II — Larger Enemy Armadas (4-5 Ships!)
  const midEvent2 = pickRandom(['derelict_borg_probe', 'carrier_rendezvous', 'ferengi_outpost'])
  nodes.push(
    {
      id: 'c3-r0',
      col: 3,
      row: 0,
      type: 'elite',
      name: 'Romulan Armada (4 Ships)',
      biome: 'nebula',
      anomaly: 'ion_storm',
      nextIds: ['c4-r0', 'c4-r2'],
      visited: false,
      enemyRoster: ['romulan_warbird', 'klingon_bop', 'klingon_fighters', 'klingon_fighters'],
      enemyScale: scaleBase * 0.95,
      rewardDilithium: 185,
    },
    {
      id: 'c3-r1',
      col: 3,
      row: 1,
      type: 'event',
      name: 'Uncharted Anomaly',
      biome: pickRandom(BIOME_POOL),
      anomaly: 'tachyon_rift',
      nextIds: ['c4-r0', 'c4-r2'],
      visited: false,
      eventId: midEvent2,
    },
    {
      id: 'c3-r2',
      col: 3,
      row: 2,
      type: 'combat',
      name: 'Dominion Task Force',
      biome: 'planet',
      anomaly: 'tachyon_rift',
      nextIds: ['c4-r2'],
      visited: false,
      enemyRoster: ['dominion_bug', 'cardassian_galor', 'klingon_fighters'],
      enemyScale: scaleBase * 0.96,
      rewardDilithium: 160,
    }
  )

  // Col 4: Pre-Boss Staging — Forward Starbase OR 5-Ship Dominion Fleet!
  nodes.push(
    {
      id: 'c4-r0',
      col: 4,
      row: 0,
      type: 'starbase',
      name: 'Forward Fleet Starbase',
      biome: 'planet',
      anomaly: 'clear_space',
      nextIds: ['c5-r1'],
      visited: false,
    },
    {
      id: 'c4-r2',
      col: 4,
      row: 2,
      type: 'elite',
      name: 'Dominion Armada (5 Ships)',
      biome: 'binary_star',
      anomaly: 'asteroid_field',
      nextIds: ['c5-r1'],
      visited: false,
      enemyRoster: ['dominion_bug', 'cardassian_galor', 'klingon_bop', 'klingon_fighters', 'klingon_fighters'],
      enemyScale: scaleBase * 0.94,
      rewardDilithium: 225,
    }
  )

  // Col 5: Sector Boss Climax — 5-to-6 Ship Borg Armada!
  nodes.push({
    id: 'c5-r1',
    col: 5,
    row: 1,
    type: 'boss',
    name: sector === 1 ? 'Borg Armada (5 Ships)' : `Borg Transwarp Armada (6 Ships)`,
    biome: 'borg_conduit',
    anomaly: sector % 2 === 1 ? 'tachyon_rift' : 'ion_storm',
    nextIds: [],
    visited: false,
    enemyRoster:
      sector === 1
        ? ['borg_cube', 'borg_sphere', 'borg_sphere', 'borg_drones', 'borg_drones']
        : ['borg_cube', 'borg_sphere', 'borg_sphere', 'borg_sphere', 'borg_drones', 'borg_drones'],
    enemyScale: scaleBase * 0.92,
    rewardDilithium: 350,
  })

  return {
    sector,
    sectorTitle: `${SYSTEM_NAMES[(sector - 1) % SYSTEM_NAMES.length]} — Sector ${sector}`,
    nodes,
    currentNodeId: 'c0-r1',
  }
}

export function getStoryEventById(id?: string): StoryEventDefinition {
  const found = STORY_EVENTS.find((e) => e.id === id)
  return found ?? pickRandom(STORY_EVENTS)
}

const STORAGE_KEY = 'starfleet_duel_career_v4'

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
    // ignore storage errors
  }
}

export function getAdmiralRank(career: CareerRecord): string {
  if (career.bossesDefeated >= 3 || career.bestSector >= 4) return 'Fleet Admiral'
  if (career.bossesDefeated >= 1 || career.bestSector >= 2) return 'Rear Admiral'
  if (career.totalWins >= 8) return 'Captain'
  if (career.totalWins >= 4) return 'Commander'
  if (career.totalWins >= 1) return 'Lt. Commander'
  return 'Ensign'
}
