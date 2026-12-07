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
    description: 'All Energy attacks siphon 18% of total damage dealt straight into your Shields.',
    synergyHint: 'Sustain build • Pairs great with Weapons stance',
  },
  autoloading_bays: {
    id: 'autoloading_bays',
    name: 'Autoloading Torpedo Bays',
    category: 'offense',
    rarity: 'rare',
    cost: 115,
    shortTag: 'TORP -10⚡ +20%',
    description: 'Kinetic torpedoes cost 10 less Reactor Power and deal +20% damage.',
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
    synergyHint: 'Shield-Breaker combo • Crushes tough cruisers & Borg',
  },
  polarized_plating: {
    id: 'polarized_plating',
    name: 'Polarized Ablative Plating',
    category: 'defense',
    rarity: 'standard',
    cost: 90,
    shortTag: '+60 ARM • -15% HULL',
    description: 'Gain +60 Max Armor, immediately restore +60 Armor, and take 15% less Hull damage.',
    synergyHint: 'Juggernaut build • Survives heavy fleet salvos',
  },
  aux_warp_core: {
    id: 'aux_warp_core',
    name: 'Auxiliary Warp Core',
    category: 'tactical',
    rarity: 'standard',
    cost: 95,
    shortTag: '+12⚡/t • +30% ULT',
    description: 'Permanently gain +12 Reactor Regen per turn and start every battle with 30% Overdrive.',
    synergyHint: 'Tempo engine • Chain expensive abilities every turn',
  },
  targeting_subroutines: {
    id: 'targeting_subroutines',
    name: 'Targeting Subroutines',
    category: 'offense',
    rarity: 'standard',
    cost: 95,
    shortTag: '+18% CRIT • +12% ACC',
    description: 'All weapons gain +18% Critical Hit Chance and +12% Accuracy.',
    synergyHint: 'Crit build • Pierces cloaked Klingons & Romulans',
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
    synergyHint: 'DoT Meltdown • Wrecks high-hull bosses over time',
  },
  impulse_overhaul: {
    id: 'impulse_overhaul',
    name: 'Impulse Thruster Overhaul',
    category: 'tactical',
    rarity: 'prototype',
    cost: 135,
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
    cost: 120,
    shortTag: '+22 HULL/TURN',
    description: 'Hull nanites automatically repair +22 Hull Integrity at the end of every turn.',
    synergyHint: 'Fleet campaign sustain • Outlast attrition fights',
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
    synergyHint: 'Crit-Ultimate loop • Fire Ultimates every 2–3 turns',
  },
  feedback_shields: {
    id: 'feedback_shields',
    name: 'Feedback Shield Grid',
    category: 'defense',
    rarity: 'prototype',
    cost: 135,
    shortTag: 'REFLECT 30% SHLD DMG',
    description: 'Whenever an enemy strikes your Shields, reflect 30% of that damage back at them.',
    synergyHint: 'Thorns Tank • Devastating with Shields Stance',
  },
  subspace_coils: {
    id: 'subspace_coils',
    name: 'Subspace Disruptor Coils',
    category: 'tactical',
    rarity: 'standard',
    cost: 90,
    shortTag: 'ENERGY -> BREACH',
    description: 'Every Energy attack inflicts Subsystem Breach (-10 enemy reactor regen) for 2 turns.',
    synergyHint: 'Control build • Starves enemy bosses of heavy moves',
  },
  reinforced_bulkheads: {
    id: 'reinforced_bulkheads',
    name: 'Reinforced Bulkheads',
    category: 'defense',
    rarity: 'standard',
    cost: 95,
    shortTag: '+85 MAX HULL • HEAL',
    description: 'Permanently increase Max Hull by +85 and immediately repair +95 Hull Integrity.',
    synergyHint: 'Vital survival upgrade before the Borg Boss Armada',
  },
  tactical_alpha: {
    id: 'tactical_alpha',
    name: 'Tactical Alpha Protocol',
    category: 'offense',
    rarity: 'prototype',
    cost: 135,
    shortTag: '1ST HIT: +45% CRIT',
    description: 'Your very first attack in each battle deals +45% damage and is a guaranteed Critical Hit.',
    synergyHint: 'Alpha Strike build • Instantly shatters enemy escorts',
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

// ================= INTERACTIVE STAR TREK STORY EVENTS (THE "MIDDLE"!) =================
export const STORY_EVENTS: StoryEventDefinition[] = [
  {
    id: 'distress_frigate',
    title: 'Distress Call: Damaged Federation Frigate',
    tag: 'SUBSPACE DISTRESS',
    biome: 'nebula',
    narrative:
      'Long-range sensors pick up a faint Starfleet transponder inside a glowing crimson nebula. The USS Yeager is adrift with failing impulse coils while a Klingon raider closes in.',
    choices: [
      {
        id: 'rescue_escort',
        label: 'Intercept & Beam Repair Teams',
        sublabel: 'Recruit USS Yeager Wingman (if slot open) • -10% Hull risk',
        outcomeText:
          'Your engineering crew restores the Yeager’s warp core under fire! Grateful, Captain Sato locks onto your flank and joins your Task Force.',
        hullDeltaPct: -0.08,
        recruitEscort: 'saber_phaser',
      },
      {
        id: 'ambush_raider',
        label: 'Spring an Ambush on the Klingons',
        sublabel: 'Enter Fleet Combat (2x Bird-of-Prey) • Huge +160 Dilithium',
        outcomeText: 'Red Alert! Two Klingon Birds-of-Prey decloak right off your starboard bow!',
        triggerCombat: {
          enemies: ['klingon_bop', 'klingon_bop'],
          biome: 'nebula',
          rewardDilithium: 160,
        },
      },
      {
        id: 'salvage_pods',
        label: 'Tractor Escape Pods & Salvage Cache',
        sublabel: 'Safe • +85 Dilithium Credits',
        outcomeText:
          'You beam the crew safely aboard and salvage refined dilithium crystals before slipping out of sensor range.',
        dilithiumDelta: 85,
      },
    ],
  },
  {
    id: 'ferengi_outpost',
    title: 'Ferengi Free-Trade Listening Post',
    tag: 'DIPLOMATIC CONTACT',
    biome: 'planet',
    narrative:
      'In orbit around a ringed Class-M world, DaiMon Prak hails your bridge with a toothy grin: "Federation Captain! For a modest investment of Dilithium, I have experimental Starfleet tactical hardware... or perhaps a quick hull patch?"',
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
        sublabel: 'Repair +45% Hull Integrity immediately',
        outcomeText:
          'Ferengi workbees weld fresh tritanium plating across your saucer and dorsal spine.',
        dilithiumDelta: -60,
        hullDeltaPct: 0.45,
      },
      {
        id: 'threaten_contraband',
        label: 'Scan Cargo for Stolen Starfleet Goods',
        sublabel: 'Diplomatic pressure • Gain +95 Dilithium',
        outcomeText:
          'Your tactical lock makes Prak sweat. He jettisons a canister of confiscated Dilithium and warps away at maximum speed!',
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
      'A crippled Borg Sphere floats silently inside an emerald subspace rift, its transwarp coils still humming. Extracting its tactical subroutines could give your fleet a massive edge — if the drones stay dormant.',
    choices: [
      {
        id: 'extract_matrix',
        label: 'Beam Over an Away Team for Tech Matrix',
        sublabel: 'Gain Free Tech Upgrade • -14% Hull from feedback surge',
        outcomeText:
          'A residual emerald arc scorches your ventral hull, but the away team escapes with intact Borg targeting algorithms!',
        hullDeltaPct: -0.14,
        freeUpgrade: true,
      },
      {
        id: 'destroy_sphere',
        label: 'Engage & Destroy the Active Sphere',
        sublabel: 'Combat (Borg Sphere + Drone Escort) • +180 Dilithium & Upgrade',
        outcomeText:
          'The Sphere powers up emerald cutting lasers — "We are the Borg. Your distinctiveness will be added to our own!"',
        triggerCombat: {
          enemies: ['borg_sphere', 'borg_sphere'],
          biome: 'borg_conduit',
          rewardDilithium: 180,
        },
      },
      {
        id: 'scan_distance',
        label: 'Long-Range Passive Sensor Sweep',
        sublabel: 'Safe • +70 Dilithium + +15% Hull repair time',
        outcomeText:
          'You transmit Borg frequency telemetry to Starfleet Command and use the quiet window for crew repairs.',
        dilithiumDelta: 70,
        hullDeltaPct: 0.15,
      },
    ],
  },
  {
    id: 'binary_star_wingman',
    title: 'Lost Federation Patrol in Binary Corona',
    tag: 'FLEET RENDEZVOUS',
    biome: 'binary_star',
    narrative:
      'Bathed in golden coronal flares between twin suns, the Defiant-class escort USS Sao Paulo hails you on encrypted channels. Their navigation array was fried by a Romulan ambush, and they request to form a joint strike wing.',
    choices: [
      {
        id: 'recruit_raider',
        label: 'Integrate USS Sao Paulo into Your Fleet',
        sublabel: 'Recruit Quantum Raider Wingman (or +120 Dilithium if fleet full)',
        outcomeText:
          'The Sao Paulo snaps into starboard attack formation beside your flagship — twin quantum launchers armed and ready!',
        recruitEscort: 'defiant_raider',
      },
      {
        id: 'transfer_supplies',
        label: 'Escort Them to Warp & Share Supplies',
        sublabel: '+35% Hull Repair + +80 Dilithium',
        outcomeText:
          'Their engineers patch your hull conduits and transfer spare dilithium reserves before jumping to Starbase 74.',
        hullDeltaPct: 0.35,
        dilithiumDelta: 80,
      },
    ],
  },
  {
    id: 'asteroid_supply_depot',
    title: 'Hidden Starfleet Emergency Cache',
    tag: 'DEEP SPACE SALVAGE',
    biome: 'asteroid_belt',
    narrative:
      'Inside a tumbling belt of metallic asteroids, your science officer detects an encrypted Section 31 supply buoy containing experimental weapon modules and repair drones.',
    choices: [
      {
        id: 'claim_tech',
        label: 'Decrypt Experimental Weapon Module',
        sublabel: 'Draft 1 of 3 Tech Upgrades immediately',
        outcomeText:
          'Encryption bypassed! Your weapons officer installs the experimental Starfleet combat subroutine.',
        freeUpgrade: true,
      },
      {
        id: 'deploy_drones',
        label: 'Activate Automated Repair Drones',
        sublabel: 'Repair +50% Hull Integrity + +60 Dilithium',
        outcomeText:
          'Swarms of automated repair drones seal micro-fractures across your hull and replenish dilithium pods.',
        hullDeltaPct: 0.5,
        dilithiumDelta: 60,
      },
    ],
  },
  {
    id: 'science_escort_rendezvous',
    title: 'USS Equinox Requests Fleet Escort',
    tag: 'TACTICAL ALLIANCE',
    biome: 'planet',
    narrative:
      'The Intrepid-class science vessel USS Equinox is returning from the Badlands with advanced multiphasic shield generators. They offer to provide continuous shield-transfer support to your flagship!',
    choices: [
      {
        id: 'add_medic',
        label: 'Assign USS Equinox to Your Task Force',
        sublabel: 'Recruit Shield Support Wingman (+40 Flagship Shld/turn!)',
        outcomeText:
          'USS Equinox locks shield-transfer emitters onto your flagship and assumes port escort formation!',
        recruitEscort: 'intrepid_medic',
      },
      {
        id: 'trade_data',
        label: 'Download Tactical Sensor Charts',
        sublabel: 'Free Tech Upgrade + +50 Dilithium',
        outcomeText:
          'Their Badlands sensor telemetry unlocks a major tactical optimization across your bridge systems.',
        freeUpgrade: true,
        dilithiumDelta: 50,
      },
    ],
  },
]

// ================= STAR-CHART CAMPAIGN MAP GENERATOR (BEGINNING -> MIDDLE -> CLIMAX) =================
const SYSTEM_NAMES = [
  'Starbase 74',
  'Wolf 359 Outpost',
  'Mutara Reach',
  'Bajoran Sector',
  'Badlands Drift',
  'Chin’toka Rim',
  'Romulan Neutral Zone',
  'Cestus III Orbit',
  'Rigel Binary',
  'Khitomer Corridor',
  'Transwarp Hub 001',
]

const BIOME_POOL: SpaceBiomeId[] = ['frontier', 'nebula', 'planet', 'binary_star', 'asteroid_belt']

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export function generateCampaignMap(sector: number): CampaignMap {
  const scaleBase = sector === 1 ? 0.85 : 1.0 + (sector - 1) * 0.25
  const nodes: CampaignNode[] = []

  // Column 0: BEGINNING — Starbase Launchpoint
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

  // Column 1: EARLY FRONTIER — Choose Patrol Skirmish OR Distress Story Event
  nodes.push(
    {
      id: 'c1-r0',
      col: 1,
      row: 0,
      type: 'combat',
      name: 'Klingon Border Patrol',
      biome: 'frontier',
      anomaly: 'clear_space',
      nextIds: ['c2-r0', 'c2-r1'],
      visited: false,
      enemyRoster: sector === 1 ? ['klingon_bop'] : ['klingon_bop', 'klingon_bop'],
      enemyScale: scaleBase,
      rewardDilithium: 95,
    },
    {
      id: 'c1-r2',
      col: 1,
      row: 2,
      type: 'event',
      name: 'Mutara Distress Signal',
      biome: 'nebula',
      anomaly: 'mutara_nebula',
      nextIds: ['c2-r1', 'c2-r2'],
      visited: false,
      eventId: 'distress_frigate',
    }
  )

  // Column 2: MIDDLE ACT I — Fleet Skirmish / Away-Team Event / Starbase Refit
  const midEvent1 = pickRandom(['ferengi_outpost', 'binary_star_wingman', 'science_escort_rendezvous'])
  nodes.push(
    {
      id: 'c2-r0',
      col: 2,
      row: 0,
      type: 'event',
      name: pickRandom(['Binary Star Rendezvous', 'Orbital Outpost', 'Deep Space Signal']),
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
      name: 'Cardassian Strike Pair',
      biome: 'asteroid_belt',
      anomaly: 'asteroid_field',
      nextIds: ['c3-r0', 'c3-r1', 'c3-r2'],
      visited: false,
      enemyRoster: ['cardassian_galor', 'klingon_bop'],
      enemyScale: scaleBase * 1.02,
      rewardDilithium: 125,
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

  // Column 3: MIDDLE ACT II — Elite Fleet Clash / Asteroid Cache Event / Romulan Patrol
  const midEvent2 = pickRandom(['derelict_borg_probe', 'asteroid_supply_depot', 'ferengi_outpost'])
  nodes.push(
    {
      id: 'c3-r0',
      col: 3,
      row: 0,
      type: 'elite',
      name: 'Romulan Warbird Flotilla',
      biome: 'nebula',
      anomaly: 'ion_storm',
      nextIds: ['c4-r0', 'c4-r2'],
      visited: false,
      enemyRoster: ['romulan_warbird', 'klingon_bop'],
      enemyScale: scaleBase * 1.08,
      rewardDilithium: 165,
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
      name: 'Dominion Recon Wing',
      biome: 'planet',
      anomaly: 'tachyon_rift',
      nextIds: ['c4-r2'],
      visited: false,
      enemyRoster: ['dominion_bug', 'cardassian_galor'],
      enemyScale: scaleBase * 1.04,
      rewardDilithium: 145,
    }
  )

  // Column 4: PRE-BOSS STAGING — Forward Starbase OR Elite Ambush for Final Power Spike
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
      name: 'Dominion Heavy Squadron',
      biome: 'binary_star',
      anomaly: 'asteroid_field',
      nextIds: ['c5-r1'],
      visited: false,
      enemyRoster: ['dominion_bug', 'klingon_bop', 'klingon_bop'],
      enemyScale: scaleBase * 1.05,
      rewardDilithium: 195,
    }
  )

  // Column 5: SECTOR CLIMAX — BORG ARMADA BOSS BATTLE (Cube + Escort Spheres!)
  nodes.push({
    id: 'c5-r1',
    col: 5,
    row: 1,
    type: 'boss',
    name: sector === 1 ? 'Sector 001 — Borg Cube' : `Transwarp Hub ${sector} — Borg Armada`,
    biome: 'borg_conduit',
    anomaly: sector % 2 === 1 ? 'tachyon_rift' : 'ion_storm',
    nextIds: [],
    visited: false,
    enemyRoster: sector === 1 ? ['borg_cube', 'borg_sphere'] : ['borg_cube', 'borg_sphere', 'borg_sphere'],
    enemyScale: scaleBase * 1.08,
    rewardDilithium: 300,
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

// ================= PERSISTENT ADMIRAL CAREER RECORD =================
const STORAGE_KEY = 'starfleet_duel_career_v3'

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
  if (career.bossesDefeated >= 3 || career.bestSector >= 4) return 'Fleet Admiral'
  if (career.bossesDefeated >= 1 || career.bestSector >= 2) return 'Rear Admiral'
  if (career.totalWins >= 8) return 'Captain'
  if (career.totalWins >= 4) return 'Commander'
  if (career.totalWins >= 1) return 'Lt. Commander'
  return 'Ensign'
}
