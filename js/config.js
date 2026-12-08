// Tower Arsenal, Hostile Archetypes, Abilities, and Campaign Wave Definitions

export const TOWER_ORDER = ['vulcan', 'cryo', 'mortar', 'tesla', 'beam', 'railgun'];

export const TOWER_DEFS = {
  vulcan: {
    id: 'vulcan',
    name: 'Vulcan Autocannon',
    shortRole: 'Rapid Kinetic · Ground & Air',
    hotkey: '1',
    color: '#f59e0b',
    accent: '#fde68a',
    cost: 90,
    hitsAir: true,
    description:
      'Twin-linked rotary autocannon delivering sustained high-velocity kinetic fire against ground and aerial hostiles.',
    tiers: [
      {
        damage: 19,
        fireRate: 3.4,
        range: 142,
        projectileSpeed: 580,
        armorPierce: 0.1,
      },
      {
        upgradeCost: 75,
        damage: 31,
        fireRate: 4.1,
        range: 158,
        projectileSpeed: 640,
        armorPierce: 0.28,
      },
      {
        upgradeCost: 135,
        damage: 49,
        fireRate: 4.9,
        range: 176,
        projectileSpeed: 700,
        armorPierce: 0.48,
      },
    ],
  },

  cryo: {
    id: 'cryo',
    name: 'Cryo Stasis Spire',
    shortRole: 'Aura Slow & Brittle · All',
    hotkey: '2',
    color: '#22d3ee',
    accent: '#bae6fd',
    cost: 115,
    hitsAir: true,
    isCryoPulse: true,
    description:
      'Radiates endothermic stasis pulses that chill all hostiles in range, cutting movement speed and rendering armor brittle.',
    tiers: [
      {
        damage: 12,
        fireRate: 1.45,
        range: 128,
        slowPct: 0.34,
        slowDur: 2.1,
        brittle: 0.1,
      },
      {
        upgradeCost: 90,
        damage: 21,
        fireRate: 1.7,
        range: 145,
        slowPct: 0.45,
        slowDur: 2.5,
        brittle: 0.18,
      },
      {
        upgradeCost: 150,
        damage: 35,
        fireRate: 1.95,
        range: 164,
        slowPct: 0.56,
        slowDur: 3.0,
        brittle: 0.28,
      },
    ],
  },

  mortar: {
    id: 'mortar',
    name: 'Plasma Artillery',
    shortRole: 'Splash & Burn · Ground Only',
    hotkey: '3',
    color: '#f97316',
    accent: '#fed7aa',
    cost: 150,
    hitsAir: false,
    description:
      'Launches high-arcing superheated plasma shells that detonate in an explosive blast radius and ignite ground targets.',
    tiers: [
      {
        damage: 56,
        fireRate: 0.7,
        range: 198,
        projectileSpeed: 330,
        splashRadius: 58,
        burnDps: 12,
        burnDur: 2.5,
        armorPierce: 0.3,
      },
      {
        upgradeCost: 120,
        damage: 92,
        fireRate: 0.8,
        range: 218,
        projectileSpeed: 360,
        splashRadius: 68,
        burnDps: 20,
        burnDur: 3.0,
        armorPierce: 0.45,
      },
      {
        upgradeCost: 190,
        damage: 148,
        fireRate: 0.92,
        range: 242,
        projectileSpeed: 390,
        splashRadius: 82,
        burnDps: 34,
        burnDur: 3.5,
        armorPierce: 0.6,
      },
    ],
  },

  tesla: {
    id: 'tesla',
    name: 'Arc Tesla Coil',
    shortRole: 'Chain Arc · 2.5x Shield',
    hotkey: '4',
    color: '#38bdf8',
    accent: '#e0f2fe',
    cost: 175,
    hitsAir: true,
    isChainArc: true,
    description:
      'Discharges high-voltage lightning arcs that leap across clustered units and overload hostile energy shields.',
    tiers: [
      {
        damage: 38,
        fireRate: 1.15,
        range: 150,
        chainCount: 3,
        chainRange: 98,
        shieldMult: 2.5,
        armorPierce: 0.4,
      },
      {
        upgradeCost: 135,
        damage: 62,
        fireRate: 1.32,
        range: 166,
        chainCount: 4,
        chainRange: 110,
        shieldMult: 2.75,
        armorPierce: 0.55,
      },
      {
        upgradeCost: 210,
        damage: 98,
        fireRate: 1.5,
        range: 184,
        chainCount: 6,
        chainRange: 124,
        shieldMult: 3.0,
        armorPierce: 0.7,
      },
    ],
  },

  beam: {
    id: 'beam',
    name: 'Thermal Lock Array',
    shortRole: 'Ramping Laser · Boss Killer',
    hotkey: '5',
    color: '#ef4444',
    accent: '#fecaca',
    cost: 200,
    hitsAir: true,
    isContinuousBeam: true,
    description:
      'Sustains a focused thermal laser beam that amplifies damage up to 3.6x the longer it remains locked onto a target.',
    tiers: [
      {
        dps: 64,
        range: 168,
        maxRamp: 2.5,
        rampTime: 2.5,
        armorPierce: 0.4,
      },
      {
        upgradeCost: 160,
        dps: 102,
        range: 186,
        maxRamp: 3.0,
        rampTime: 2.2,
        armorPierce: 0.58,
      },
      {
        upgradeCost: 245,
        dps: 162,
        range: 206,
        maxRamp: 3.6,
        rampTime: 1.9,
        armorPierce: 0.78,
      },
    ],
  },

  railgun: {
    id: 'railgun',
    name: 'Helios Railgun',
    shortRole: 'Line Pierce · Ignores Armor',
    hotkey: '6',
    color: '#10b981',
    accent: '#a7f3d0',
    cost: 235,
    hitsAir: true,
    isRailgun: true,
    description:
      'Long-range electromagnetic accelerator firing hyper-velocity tungsten slugs that pierce multiple targets and bypass armor.',
    tiers: [
      {
        damage: 150,
        fireRate: 0.48,
        range: 280,
        pierceCount: 3,
        armorPierce: 1.0,
      },
      {
        upgradeCost: 180,
        damage: 245,
        fireRate: 0.56,
        range: 315,
        pierceCount: 4,
        armorPierce: 1.0,
      },
      {
        upgradeCost: 275,
        damage: 395,
        fireRate: 0.65,
        range: 355,
        pierceCount: 6,
        armorPierce: 1.0,
      },
    ],
  },
};

export const ENEMY_DEFS = {
  crawler: {
    id: 'crawler',
    name: 'Crawler Drone',
    hp: 72,
    speed: 72,
    armor: 0,
    shield: 0,
    flying: false,
    reward: 11,
    coreDamage: 1,
    radius: 10,
    color: '#f59e0b',
    tag: 'Swarm',
  },
  rover: {
    id: 'rover',
    name: 'Vanguard Rover',
    hp: 145,
    speed: 62,
    armor: 0.12,
    shield: 0,
    flying: false,
    reward: 15,
    coreDamage: 1,
    radius: 12,
    color: '#cbd5e1',
    tag: 'Assault',
  },
  sprinter: {
    id: 'sprinter',
    name: 'Striker Runner',
    hp: 98,
    speed: 108,
    armor: 0,
    shield: 0,
    flying: false,
    reward: 15,
    coreDamage: 1,
    radius: 10,
    color: '#fb923c',
    tag: 'Fast',
  },
  tank: {
    id: 'tank',
    name: 'Bulwark Heavy',
    hp: 360,
    speed: 44,
    armor: 0.48,
    shield: 0,
    flying: false,
    reward: 26,
    coreDamage: 2,
    radius: 15,
    color: '#94a3b8',
    tag: 'Armored',
  },
  sentinel: {
    id: 'sentinel',
    name: 'Aegis Sentinel',
    hp: 190,
    speed: 56,
    armor: 0.18,
    shield: 170,
    flying: false,
    reward: 24,
    coreDamage: 2,
    radius: 13,
    color: '#38bdf8',
    tag: 'Shielded',
  },
  skimmer: {
    id: 'skimmer',
    name: 'Hornet Skimmer',
    hp: 135,
    speed: 82,
    armor: 0.08,
    shield: 40,
    flying: true,
    reward: 20,
    coreDamage: 1,
    radius: 11,
    color: '#22d3ee',
    tag: 'Flying',
  },
  boss: {
    id: 'boss',
    name: 'Colossus Walker',
    hp: 1650,
    speed: 35,
    armor: 0.42,
    shield: 480,
    flying: false,
    reward: 130,
    coreDamage: 5,
    radius: 20,
    color: '#ef4444',
    tag: 'Boss',
  },
};

export const ABILITY_DEFS = {
  orbital: {
    id: 'orbital',
    name: 'Kinetic Strike',
    hotkey: 'Q',
    cooldown: 32,
    radius: 96,
    damage: 420,
    description: 'Target any battlefield coordinate for a tungsten rod strike.',
  },
  emp: {
    id: 'emp',
    name: 'EMP Overcharge',
    hotkey: 'E',
    cooldown: 38,
    stunDuration: 2.5,
    shieldDamage: 320,
    turretBoostPct: 0.35,
    turretBoostDur: 5.0,
    description: 'Stuns all hostiles for 2.5s, strips shields, and boosts turret fire rate +35% for 5s.',
  },
};

export const CAMPAIGN_MAX_WAVE = 20;

const PRESET_WAVES = [
  // 1-4: Early foundation
  [{ type: 'crawler', count: 8, interval: 0.85 }],
  [{ type: 'crawler', count: 10, interval: 0.72 }, { type: 'rover', count: 3, interval: 1.0 }],
  [{ type: 'rover', count: 8, interval: 0.85 }, { type: 'sprinter', count: 5, interval: 0.6 }],
  [{ type: 'tank', count: 3, interval: 1.45 }, { type: 'crawler', count: 12, interval: 0.52 }],
  // 5: First mini-boss
  [{ type: 'rover', count: 6, interval: 0.75 }, { type: 'boss', count: 1, interval: 1.8, hpScale: 0.65 }],
  // 6-9: Shields & Flying introduced
  [{ type: 'sentinel', count: 6, interval: 0.95 }, { type: 'sprinter', count: 8, interval: 0.55 }],
  [{ type: 'skimmer', count: 8, interval: 0.85 }, { type: 'rover', count: 6, interval: 0.75 }],
  [{ type: 'tank', count: 6, interval: 1.2 }, { type: 'sentinel', count: 6, interval: 0.9 }],
  [{ type: 'sprinter', count: 16, interval: 0.42 }, { type: 'skimmer', count: 7, interval: 0.75 }],
  // 10: Mid-game Boss
  [{ type: 'sentinel', count: 6, interval: 0.8 }, { type: 'tank', count: 4, interval: 1.1 }, { type: 'boss', count: 1, interval: 2.0, hpScale: 1.0 }],
  // 11-14: Combined Arms
  [{ type: 'crawler', count: 24, interval: 0.34 }, { type: 'tank', count: 5, interval: 1.1 }],
  [{ type: 'skimmer', count: 13, interval: 0.65 }, { type: 'sentinel', count: 8, interval: 0.8 }],
  [{ type: 'tank', count: 9, interval: 0.95 }, { type: 'sprinter', count: 14, interval: 0.45 }],
  [{ type: 'sentinel', count: 12, interval: 0.7 }, { type: 'skimmer', count: 10, interval: 0.65 }],
  // 15: Heavy Twin-Colossus Wave
  [{ type: 'tank', count: 6, interval: 0.9 }, { type: 'boss', count: 2, interval: 3.2, hpScale: 1.25 }],
  // 16-19: Late Sector Escalation
  [{ type: 'sprinter', count: 24, interval: 0.32 }, { type: 'sentinel', count: 10, interval: 0.68 }],
  [{ type: 'skimmer', count: 18, interval: 0.52 }, { type: 'tank', count: 8, interval: 0.9 }],
  [{ type: 'tank', count: 12, interval: 0.8 }, { type: 'sentinel', count: 12, interval: 0.68 }],
  [{ type: 'crawler', count: 30, interval: 0.25 }, { type: 'skimmer', count: 14, interval: 0.5 }, { type: 'tank', count: 8, interval: 0.85 }],
  // 20: Final Bastion Siege
  [
    { type: 'sentinel', count: 10, interval: 0.65 },
    { type: 'skimmer', count: 12, interval: 0.55 },
    { type: 'tank', count: 8, interval: 0.85 },
    { type: 'boss', count: 2, interval: 3.5, hpScale: 1.85 },
  ],
];

export function buildWaveDefinition(waveNumber) {
  // Progressive HP scaling across waves
  const baseScale = 1 + (waveNumber - 1) * 0.135 + Math.max(0, waveNumber - 10) * 0.06;

  let groups;
  if (waveNumber <= PRESET_WAVES.length) {
    groups = PRESET_WAVES[waveNumber - 1].map((g) => ({
      ...g,
      hpMult: baseScale * (g.hpScale || 1),
    }));
  } else {
    // Endless scaling waves (21+)
    const extra = waveNumber - PRESET_WAVES.length;
    const endlessScale = baseScale * Math.pow(1.13, extra);
    groups = [
      { type: extra % 2 === 0 ? 'sprinter' : 'rover', count: 16 + extra * 2, interval: 0.36, hpMult: endlessScale },
      { type: 'sentinel', count: 10 + extra, interval: 0.58, hpMult: endlessScale },
      { type: 'tank', count: 8 + Math.floor(extra * 0.8), interval: 0.75, hpMult: endlessScale },
    ];
    if (waveNumber % 2 === 1) {
      groups.push({ type: 'skimmer', count: 12 + extra, interval: 0.5, hpMult: endlessScale });
    }
    if (waveNumber % 3 === 0 || waveNumber % 5 === 0) {
      groups.push({
        type: 'boss',
        count: 1 + Math.floor(extra / 4),
        interval: 2.8,
        hpMult: endlessScale * 1.65,
      });
    }
  }

  const tags = new Set();
  for (const g of groups) {
    const def = ENEMY_DEFS[g.type];
    if (def && def.tag) tags.add(def.tag);
  }

  const clearBonus = 28 + waveNumber * 4;
  return {
    waveNumber,
    groups,
    tags: Array.from(tags),
    clearBonus,
  };
}
