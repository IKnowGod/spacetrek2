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
    title: 'Convoy SS Nightingale Under Siege',
    tag: 'ACT I • RESCUE CORRIDOR',
    biome: 'nebula',
    speakerName: 'Capt. T’Pol Vance',
    speakerTitle: 'SS Nightingale Medical Convoy',
    portrait: 'tactical',
    narrative:
      '"Mayday! Our warp core is venting inside the Mutara Nebula—Klingon raiders are closing on our civilian pods, and a crippled Defiant escort is shielding our aft hull! If you pull us out, Starfleet will owe you everything!"',
    choices: [
      {
        id: 'rescue_defiant',
        label: 'Hold the Line & Tow the Defiant Escort',
        sublabel: 'Recruit Defiant Ship • +15 Morale • -10% Hull Wear • Flag: Nightingale Saved',
        outcomeText:
          'Under heavy disruptor fire, your shields shelter the convoy while tractor beams pull the Defiant-class escort into your Task Force! Fleet Morale surges (+15) and the convoy signals Starfleet Command.',
        hullDeltaPct: -0.1,
        moraleDelta: 15,
        storyFlag: 'saved_nightingale',
        recruitShipClass: 'defiant',
      },
      {
        id: 'ambush_raider',
        label: 'Hunt Down the Klingon Raiding Pack',
        sublabel: 'Combat (BoP + 2 Fighter Wings) • +185 Dilithium • +12 Threat',
        outcomeText:
          'Red Alert! Commander Kor’togh decloaks with twin To’Duj wings: "Federation cowards—you dare interrupt our blood hunt?!"',
        threatDelta: 12,
        triggerCombat: {
          enemies: ['klingon_bop', 'klingon_fighters', 'klingon_fighters'],
          biome: 'nebula',
          rewardDilithium: 185,
        },
      },
      {
        id: 'salvage_pods',
        label: 'Emergency Beam-Out Only & Slip Away',
        sublabel: 'Safe • +90 Dilithium • -8 Morale (convoy ships lost)',
        outcomeText:
          'You beam the survivors aboard, but watch the Nightingale’s hull break apart on the viewscreen. The bridge falls quiet (-8 Morale).',
        dilithiumDelta: 90,
        moraleDelta: -8,
      },
    ],
  },
  {
    id: 'ferengi_outpost',
    title: 'Listening Post Sigma — Black Market Intel',
    tag: 'DIPLOMATIC CONTACT',
    biome: 'planet',
    speakerName: 'DaiMon Prak',
    speakerTitle: 'Ferengi Free-Trade Broker',
    portrait: 'tactical',
    narrative:
      '"Captain! You’re chasing the Borg transwarp wake, yes? For a modest Dilithium transfer I have a prototype Starfleet tech crate... OR stolen Dominion patrol schedules that will cool off enemy Threat across the sector!"',
    choices: [
      {
        id: 'buy_prototype',
        label: 'Buy Prototype Starfleet Hardware (-90 Dilithium)',
        sublabel: 'Draft 1 of 3 Tech Upgrades immediately',
        outcomeText:
          'Rule of Acquisition #34: War is good for business. Your Chief Engineer verifies the experimental hardware is genuine!',
        dilithiumDelta: -90,
        freeUpgrade: true,
      },
      {
        id: 'buy_intel',
        label: 'Purchase Patrol Schedules & Repairs (-65 Dilithium)',
        sublabel: '-18 Enemy Threat • +40% Fleet Hull & Subsystem Repair',
        outcomeText:
          'Prak uploads encrypted patrol routes that let your task force evade patrols (-18 Threat), while his repair tenders weld fresh armor.',
        dilithiumDelta: -65,
        threatDelta: -18,
        hullDeltaPct: 0.4,
      },
      {
        id: 'threaten_contraband',
        label: 'Lock Weapons & Seize Contraband Dilithium',
        sublabel: '+120 Dilithium • +15 Threat • -10 Morale',
        outcomeText:
          'Prak dumps a crate of refined Dilithium—then broadcasts your warp signature to every Klingon and Cardassian warship in range (+15 Threat)!',
        dilithiumDelta: 120,
        threatDelta: 15,
        moraleDelta: -10,
      },
    ],
  },
  {
    id: 'derelict_borg_probe',
    title: 'Derelict Borg Recon Sphere — Unimatrix Key',
    tag: 'CRITICAL STORY INTEL',
    biome: 'borg_conduit',
    speakerName: 'Lt. Cmdr. Data-Net',
    speakerTitle: 'Science Officer — Tactical Ops',
    portrait: 'borg',
    narrative:
      '"Captain, this dormant Borg Sphere still holds live Shield Modulation Codes for the Sector Boss Cube! If we extract them, the Borg Cube will be UNABLE to adapt to our Phasers and Torpedoes—but a feedback surge may scar our hull."',
    choices: [
      {
        id: 'extract_matrix',
        label: 'Extract Borg Modulation Codes (DISABLE BOSS ADAPTATION!)',
        sublabel: 'Story Flag: Borg Codes + Free Upgrade • -15% Hull Surge',
        outcomeText:
          'Emerald plasma arcs across your ventral hull (-15% Hull), but Science confirms: BORG SHIELD MODULATION CODES CAPTURED! The Borg Cube cannot adapt to your weapons!',
        hullDeltaPct: -0.15,
        moraleDelta: 12,
        storyFlag: 'stole_borg_codes',
        freeUpgrade: true,
      },
      {
        id: 'destroy_sphere',
        label: 'Purge the Sphere Before It Wakes the Hive',
        sublabel: 'Combat (Borg Sphere + 2 Drone Swarms) • +200 Dilithium • -15 Threat',
        outcomeText:
          'The Sphere’s emerald core flares to life and deploys twin Drone Swarms—destroy them before they transmit your coordinates!',
        threatDelta: -15,
        triggerCombat: {
          enemies: ['borg_sphere', 'borg_drones', 'borg_drones'],
          biome: 'borg_conduit',
          rewardDilithium: 200,
        },
      },
      {
        id: 'scan_distance',
        label: 'Run Passive Telemetry Sweep & Withdraw',
        sublabel: 'Safe • +80 Dilithium • +15% Fleet Repair',
        outcomeText:
          'You stay outside cutting-beam range, log the transwarp aperture, and let engineering patch hull stress.',
        dilithiumDelta: 80,
        hullDeltaPct: 0.15,
      },
    ],
  },
  {
    id: 'carrier_rendezvous',
    title: 'USS Thunderchild — Stranded Strike Carrier',
    tag: 'FLEET RENDEZVOUS',
    biome: 'binary_star',
    speakerName: 'Capt. Elena Rostova',
    speakerTitle: 'Akira-Class Strike Carrier',
    portrait: 'admiral',
    narrative:
      '"Starfleet vessel, thank the stars! A Dominion ambush fried our astrogation array inside this binary corona. Our Peregrine Fighters and Photon Bombers are fully armed—bring us into your task force!"',
    choices: [
      {
        id: 'recruit_akira',
        label: 'Integrate Akira Strike Carrier Into Task Force',
        sublabel: 'Recruits Controllable Akira Carrier (Fighters & Bombers!) • +10 Morale',
        outcomeText:
          'The Akira-class Strike Carrier locks onto your formation telemetry—Peregrine Fighters and Photon Bombers standing by!',
        moraleDelta: 10,
        recruitShipClass: 'akira',
      },
      {
        id: 'transfer_supplies',
        label: 'Escort Carrier to Starbase & Share Munitions',
        sublabel: '+40% Fleet Repair • +105 Dilithium • -10 Threat',
        outcomeText:
          'Their engineers reinforce your fleet hulls and transfer refined dilithium before jumping safely out of the warzone.',
        hullDeltaPct: 0.4,
        dilithiumDelta: 105,
        threatDelta: -10,
      },
    ],
  },
  {
    id: 'science_rendezvous',
    title: 'Badlands Covert Science Rendezvous',
    tag: 'COVERT INTEL',
    biome: 'planet',
    speakerName: 'Cmdr. Soval',
    speakerTitle: 'Intrepid-Class Science Recon',
    portrait: 'tactical',
    narrative:
      '"Captain, we’ve been tracking the Borg transwarp corridor through Cardassian space. Our Intrepid-class vessel carries shield-piercing Transphasic Torpedoes—we can join your fleet or upload our subsystem schematics."',
    choices: [
      {
        id: 'recruit_intrepid',
        label: 'Add Intrepid Science Vessel to Your Fleet',
        sublabel: 'Recruits Controllable Intrepid Ship into Active Fleet / Reserves',
        outcomeText:
          'The Intrepid locks into formation—Tachyon Drain beams and Transphasic Torpedoes synced to your tactical net!',
        moraleDelta: 8,
        recruitShipClass: 'intrepid',
      },
      {
        id: 'trade_data',
        label: 'Download Subsystem Schematics & Jam Enemy Sensors',
        sublabel: 'Free Tech Upgrade • -15 Threat • +70 Dilithium',
        outcomeText:
          'Their targeting telemetry upgrades your entire fleet and scrambles hostile long-range sensors (-15 Threat)!',
        freeUpgrade: true,
        threatDelta: -15,
        dilithiumDelta: 70,
      },
    ],
  },
]

export function getCampaignOpeningBriefing(sector: number, flagshipName: string) {
  if (sector === 1) {
    return {
      eyebrow: 'ACT I • STARDATE 58412.4 • THE UNICOMPLEX CONVERGENCE',
      title: 'THE BRIAR PATCH COLLAPSE',
      speakerName: 'Admiral Charles Vance',
      speakerTitle: 'Starfleet Tactical Command',
      portrait: 'admiral' as const,
      dialogue: `Captain of ${flagshipName}, Starbase 47 went dark six hours ago. A Borg transwarp wake is fracturing the Klingon and Cardassian borders. Choose your warp lanes carefully: North routes confront hostile raiders (+Dilithium & early Tech, but spike Enemy Threat), while South routes rescue stranded Starfleet allies (+Morale, Ships & Spacedocks). Reach the Transwarp Hub and stop their vanguard!`,
      consequenceHint: 'TIP: Use Tactical Formations (Wedge/Phalanx/Pincer/Echelon) & Target Enemy Subsystems to survive!',
      accent: 'cyan' as const,
    }
  }
  if (sector === 2) {
    return {
      eyebrow: 'ACT II • STARDATE 58429.7 • DEEP SPACE ESCALATION',
      title: 'THE CARDASSIAN-DOMINION RIFT',
      speakerName: 'Admiral Charles Vance',
      speakerTitle: 'Starfleet Tactical Command',
      portrait: 'admiral' as const,
      dialogue: `Outstanding work breaking the Act I blockade, Captain. Long-range probes confirm Dominion battleships are harvesting Borg transwarp coils in this sector. Seek out the Derelict Borg Sphere to steal Shield Modulation Codes—they will strip the Borg Cube’s Adaptation before our final stand!`,
      consequenceHint: 'WARNING: Enemy Armadas now coordinate Focus-Fire & target your ship Subsystems!',
      accent: 'amber' as const,
    }
  }
  return {
    eyebrow: `ACT ${sector} • STARDATE ${58440 + sector * 12}.1 • RED ALERT SECTOR 001`,
    title: 'UNIMATRIX TRANSWARP CONVERGENCE',
    speakerName: 'Admiral Charles Vance',
    speakerTitle: 'Starfleet Tactical Command',
    portrait: 'admiral' as const,
    dialogue: `This is it, ${flagshipName}. The Collective has opened a 6-ship Transwarp Conduit straight toward core Federation space. Every ally you rescued, every ship in your Warp Reserves, and every subsystem strike counts now. Hold the line!`,
    consequenceHint: 'FINAL ACT: Keep Damage Control ready & watch enemy intent subsystem tags!',
    accent: 'emerald' as const,
  }
}

const SECTOR_TITLES = [
  'Act I: The Briar Patch Collapse',
  'Act II: Cardassian-Dominion Rift',
  'Act III: Sector 001 Transwarp Hub',
  'Act IV: Unimatrix Zero-One',
]

const ACT_OBJECTIVES = [
  'Break through the fractured border, build your task force, and intercept the 5-ship Borg Vanguard.',
  'Disrupt Dominion-Cardassian salvage ops, capture Borg Modulation Codes, and survive the 6-ship Armada.',
  'Stop the Unicomplex Transwarp Conduit from locking onto Earth before Threat hits critical.',
  'Push deep into Borg Transwarp space and shatter the Collective command nexus.',
]

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export function generateCampaignMap(sector: number): CampaignMap {
  // v5.0 Challenge Balance: Enemies scale meaningfully so sloppy play can lose ships or the run!
  const scaleBase = sector === 1 ? 0.96 : 1.06 + (sector - 1) * 0.18
  const nodes: CampaignNode[] = []

  // Col 0: Beginning — Starbase Launch
  nodes.push({
    id: 'c0-r1',
    col: 0,
    row: 1,
    type: 'start',
    name: `Starbase ${46 + sector}`,
    biome: 'planet',
    anomaly: 'clear_space',
    nextIds: ['c1-r0', 'c1-r2'],
    visited: true,
    routeTag: 'STAGING POINT',
    storySummary:
      'Your flagship undocks under Red Alert. Choose North to confront Klingon border raiders head-on (+Dilithium, +Threat), or South to answer the SS Nightingale distress call (Rescue Escort + Morale).',
  })

  // Col 1: Early Fork — Aggressive Raid vs Rescue Corridor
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
      routeTag: 'NORTH • BOUNTY RAID',
      storySummary:
        'A Klingon Bird-of-Prey & To’Duj Fighter Wing are plundering Starfleet supply beacons. Breaking them yields rich Dilithium & an immediate Tech Draft, but alerts regional patrols (+10 Threat).',
      tacticalHint: 'Anti-Fighter Phasers shred the To’Duj Wing fast; target BoP Engines to stop its Cloak dodge!',
      threatDelta: 10,
      enemyRoster: ['klingon_bop', 'klingon_fighters'],
      enemyScale: scaleBase,
      rewardDilithium: 120,
      introHail: {
        speakerName: "Commander Kor'togh",
        speakerTitle: "IKS Kor'togh • Klingon Vanguard",
        portrait: 'klingon',
        dialogue:
          '"Federation dogs! Your Starbases burn and your borders crumble. Raise your shields—my To’Duj wing will carve your engines out of the sky!"',
        consequenceHint: 'TIP: Destroy the To’Duj Fighters permanently with Phasers & target Kor’togh’s Engines!',
        accent: 'rose',
      },
    },
    {
      id: 'c1-r2',
      col: 1,
      row: 2,
      type: 'event',
      name: 'SS Nightingale Distress',
      biome: 'nebula',
      anomaly: 'mutara_nebula',
      nextIds: ['c2-r1', 'c2-r2'],
      visited: false,
      routeTag: 'SOUTH • RESCUE LANE',
      storySummary:
        'Civilian medical convoy trapped in the Mutara Nebula alongside a battered Defiant-class escort. Saving them recruits a controllable ship & raises Fleet Morale (+15)!',
      tacticalHint: 'High story payoff — recruits an extra controllable ship early for 2v3 fights!',
      eventId: 'distress_frigate',
    }
  )

  // Col 2: Middle Act I — Fleet Rendezvous vs Cardassian Blockade vs Starbase
  const midEvent1 = sector === 1 ? 'carrier_rendezvous' : pickRandom(['carrier_rendezvous', 'science_rendezvous'])
  nodes.push(
    {
      id: 'c2-r0',
      col: 2,
      row: 0,
      type: 'event',
      name: 'Binary Star Rendezvous',
      biome: 'binary_star',
      anomaly: 'ion_storm',
      nextIds: ['c3-r0', 'c3-r1'],
      visited: false,
      routeTag: 'NORTH • ALLY RENDEZVOUS',
      storySummary:
        'A stranded Starfleet Carrier/Science vessel is broadcasting on encrypted Federation channels. Bring them into your fleet to gain Fighters, Bombers, or Reserve ships!',
      tacticalHint: 'Best route to rapidly expand your controllable fleet before 4-5 ship enemy armadas!',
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
      routeTag: 'CENTER • BLOCKADE RUN',
      storySummary:
        'Gul Vetar’s Galor cruiser and Klingon mercenaries have mined the asteroid lane. Asteroid Field boosts Kinetic Crits (+18%)—cripple Vetar’s Weapons early!',
      tacticalHint: 'Switch to PHALANX WALL against their Kinetic Torpedoes or PINCER to knock out Vetar’s Weapons!',
      threatDelta: 8,
      enemyRoster: ['cardassian_galor', 'klingon_bop', 'klingon_fighters'],
      enemyScale: scaleBase * 0.98,
      rewardDilithium: 155,
      introHail: {
        speakerName: 'Gul Vetar',
        speakerTitle: 'CDS Vetar • Cardassian 4th Order',
        portrait: 'cardassian',
        dialogue:
          '"Ah, Starfleet—always flying straight into a firing corridor. My Spiral-Wave Disruptors are locked onto your Shield Emitters. Let us see how long your hulls endure!"',
        consequenceHint: 'ENEMY INTEL: Cardassians focus-fire Shield Emitters. Keep Damage Control ready!',
        accent: 'amber',
      },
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
      routeTag: 'SOUTH • FLEET OVERHAUL',
      storySummary:
        'Safe Federation drydock. Restore 100% Hull & Subsystems across your entire fleet, commission extra controllable Warships into Warp Reserves, and purchase prototype tech!',
      tacticalHint: 'Zero Threat gain — ideal if your hull or subsystems took heavy damage early.',
    }
  )

  // Col 3: Middle Act II — Critical Intel vs Elite 4-Ship Romulan Armada vs Dominion Task Force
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
      routeTag: 'NORTH • ELITE CLASH',
      storySummary:
        'A D’deridex Warbird leads 3 raiders inside an Ion Storm (+25% Energy Dmg). High risk of hull loss, but pays +200 Dilithium and a guaranteed Prototype Tech Draft!',
      tacticalHint: 'Ion Storm supercharges Energy Phasers—target the Warbird’s Warp Core to stop its Plasma Torpedoes!',
      threatDelta: 12,
      enemyRoster: ['romulan_warbird', 'klingon_bop', 'klingon_fighters', 'klingon_fighters'],
      enemyScale: scaleBase * 0.98,
      rewardDilithium: 200,
      introHail: {
        speakerName: 'Commander Tomalak',
        speakerTitle: 'IRW Valdore • Romulan Star Empire',
        portrait: 'romulan',
        dialogue:
          '"You trespass into Imperial salvage space, Federation. My Warbird’s cloak is engaged and our Plasma Torpedoes will burn straight through your armor!"',
        consequenceHint: 'ELITE WARNING: 4 hostile ships in Ion Storm — watch Plasma Burn & Warp-In Reserves!',
        accent: 'emerald',
      },
    },
    {
      id: 'c3-r1',
      col: 3,
      row: 1,
      type: 'event',
      name: 'Derelict Borg Sphere',
      biome: 'borg_conduit',
      anomaly: 'tachyon_rift',
      nextIds: ['c4-r0', 'c4-r2'],
      visited: false,
      routeTag: 'CENTER • BORG INTEL KEY',
      storySummary:
        'A dormant Borg Recon Sphere drifts inside a Tachyon Rift. Boarding it lets you steal BORG MODULATION CODES that permanently disable the Sector Boss Cube’s Adaptation!',
      tacticalHint: 'MAJOR STORY PAYOFF: Capturing Borg Codes makes the final 5-6 ship Borg Boss far more beatable!',
      eventId: 'derelict_borg_probe',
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
      routeTag: 'SOUTH • RIFT INTERCEPT',
      storySummary:
        'A Jem’Hadar Battleship & Cardassian escort guard a wormhole relay inside a Tachyon Rift (+15⚡/t & faster Overdrive). Defeating them lowers sector Threat (-8)!',
      tacticalHint: 'Jem’Hadar Polaron Beams punch through shields—use ECHELON SCREEN or disable their Weapons Array!',
      threatDelta: -8,
      enemyRoster: ['dominion_bug', 'cardassian_galor', 'klingon_fighters'],
      enemyScale: scaleBase * 0.98,
      rewardDilithium: 175,
      introHail: {
        speakerName: 'Weyoun-7',
        speakerTitle: 'Dominion Vanguard • Jem’Hadar Fleet',
        portrait: 'dominion',
        dialogue:
          '"Captain, how delightfully predictable. Our Polaron arrays bypass Federation shields—surrender your vessel to the Founders, or watch your subsystems fail one by one."',
        consequenceHint: 'TACTICAL NOTE: Polaron weapons ignore partial shields — knock out Dominion Weapons first!',
        accent: 'rose',
      },
    }
  )

  // Col 4: Pre-Boss Staging — Forward Starbase OR 5-Ship Dominion Armada!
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
      routeTag: 'NORTH • FINAL REARM',
      storySummary:
        'Last friendly Spacedock before the Borg Transwarp Conduit. Fully repair hull & subsystems, commission Warp Reserve ships, and stock upgrades for the 5-6 ship climax!',
      tacticalHint: 'Strongly recommended before the Borg Boss if your fleet is below 75% hull.',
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
      routeTag: 'SOUTH • HIGH-RISK GAUNTLET',
      storySummary:
        'A brutal 5-ship Dominion-Cardassian blockade guarding prototype warp ordnance. Crushing them drops +250 Dilithium, a Prototype Upgrade, and cuts Boss Threat (-15)!',
      tacticalHint: 'Bring Warp Reserves! Use ECHELON SCREEN against AoE sweeps and focus down enemy carriers/wings.',
      threatDelta: -15,
      moraleDelta: 12,
      enemyRoster: ['dominion_bug', 'cardassian_galor', 'klingon_bop', 'klingon_fighters', 'klingon_fighters'],
      enemyScale: scaleBase * 0.96,
      rewardDilithium: 250,
      introHail: {
        speakerName: 'First Kudak’Etan',
        speakerTitle: 'Jem’Hadar 5-Ship Armada',
        portrait: 'dominion',
        dialogue:
          '"Victory is life! Five warships stand between your task force and the conduit. We are the Jem’Hadar—we will break your flagship before you reach the Borg!"',
        consequenceHint: '5-SHIP ARMADA: Warp In Reserves mid-battle & use Formations to survive focus-fire!',
        accent: 'rose',
      },
    }
  )

  // Col 5: Sector Boss Climax — 5-to-6 Ship Borg Armada!
  nodes.push({
    id: 'c5-r1',
    col: 5,
    row: 1,
    type: 'boss',
    name: sector === 1 ? 'Borg Armada (5 Ships)' : 'Borg Transwarp Armada (6 Ships)',
    biome: 'borg_conduit',
    anomaly: sector % 2 === 1 ? 'tachyon_rift' : 'ion_storm',
    nextIds: [],
    visited: false,
    routeTag: 'ACT CLIMAX • BORG CONDUIT',
    storySummary:
      'The Borg Tactical Cube emerges from an emerald transwarp aperture escorted by Borg Spheres and killable Drone Swarms. Destroy the Cube to seal the conduit and save the sector!',
    tacticalHint:
      'Alternate Phasers & Torpedoes (unless you stole Borg Codes!), shoot down Drone Swarms, and target the Cube’s Weapons or Shield Emitters!',
    enemyRoster:
      sector === 1
        ? ['borg_cube', 'borg_sphere', 'borg_sphere', 'borg_drones', 'borg_drones']
        : ['borg_cube', 'borg_sphere', 'borg_sphere', 'borg_sphere', 'borg_drones', 'borg_drones'],
    enemyScale: scaleBase * 0.96,
    rewardDilithium: 380,
    introHail: {
      speakerName: 'THE BORG COLLECTIVE',
      speakerTitle: 'Tactical Cube 138 • Unimatrix Vanguard',
      portrait: 'borg',
      dialogue:
        '"WE ARE THE BORG. LOWER YOUR SHIELDS AND SURRENDER YOUR SHIPS. WE WILL ADD YOUR BIOLOGICAL AND TECHNOLOGICAL DISTINCTIVENESS TO OUR OWN. RESISTANCE IS FUTILE."',
      consequenceHint: 'BOSS ALERT: Cube launches killable Drone Swarms & fires Gravimetric Torpedoes. Protect your subsystems!',
      accent: 'emerald',
    },
  })

  return {
    sector,
    sectorTitle: SECTOR_TITLES[(sector - 1) % SECTOR_TITLES.length],
    actObjective: ACT_OBJECTIVES[(sector - 1) % ACT_OBJECTIVES.length],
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
