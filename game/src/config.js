// Emberfall Vale — tuning constants. One place for every number the
// designers (us) tweak: world size, day length, costs, damage, speeds.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3200;
export const WORLD_H = 2400;
export const TILE = 48;

// A full day lasts DAY_SECONDS real seconds: long bright morning, a
// short dusk, a dangerous night, a quick dawn.
export const DAY_SECONDS = 200;
export const DUSK_START = 0.52;
export const NIGHT_START = 0.62;
export const DAWN_START = 0.94;

export const PLAYER_SPEED = 235;
export const PLAYER_SPRINT_MULT = 1.45;
export const PLAYER_RADIUS = 14;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_HUNGER = 100;
export const PLAYER_MAX_STAMINA = 100;
export const PLAYER_MAX_WARMTH = 100;

export const HUNGER_DRAIN_PER_SEC = 0.55;
export const STAMINA_REGEN_PER_SEC = 16;
export const SPRINT_DRAIN_PER_SEC = 18;
export const DODGE_COST = 22;
export const DODGE_SPEED = 620;
export const DODGE_TIME = 0.22;

export const AXE_DAMAGE = 8;
export const AXE_REACH = 64;
export const AXE_SWING_TIME = 0.32;
export const SPEAR_DAMAGE = 16;
export const SPEAR_REACH = 92;
export const SPEAR_SWING_TIME = 0.42;

export const TREE_HITS = 3;
export const ROCK_HITS = 3;
export const WOOD_PER_TREE = 4;
export const STONE_PER_ROCK = 3;
export const BERRIES_PER_BUSH = 3;

export const WOLF_HEALTH = 34;
export const WOLF_SPEED = 175;
export const WOLF_BITE_DAMAGE = 9;
export const WOLF_BITE_COOLDOWN = 1.1;
export const RABBIT_HEALTH = 6;
export const RABBIT_SPEED = 150;

// Bramble boars graze the meadow by the pond in daylight. Get too
// close and one paws the ground, then charges.
export const BOAR_HEALTH = 40;
export const BOAR_SPEED = 150;
export const BOAR_CHARGE_SPEED = 330;
export const BOAR_DAMAGE = 12;
export const BOAR_CHARGE_RANGE = 260;
export const BOAR_WARN_TIME = 0.8;

export const CAMPFIRE_LIGHT = 260;
export const TORCH_LIGHT = 200;
export const NIGHT_DARKNESS = 0.86;

export const SURVIVE_DAYS_TO_WIN = 3;

// Gathering and crafting costs. Every recipe spends one resource to
// save another: wood becomes fire, fire becomes food and warmth.
export const RECIPES = [
  {
    id: 'campfire',
    name: 'Campfire',
    desc: 'Light, warmth and a place to cook. Wolves keep their distance.',
    cost: { wood: 5, stone: 3 },
    key: '1',
  },
  {
    id: 'torch',
    name: 'Ember Torch',
    desc: 'Carry light into the dark. Burns until dawn.',
    cost: { wood: 2, fiber: 1 },
    key: '2',
  },
  {
    id: 'spear',
    name: 'Ash Spear',
    desc: 'Long reach, twice the bite of the axe. For wolves.',
    cost: { wood: 3, stone: 2 },
    key: '3',
  },
  {
    id: 'bandage',
    name: 'Moss Bandage',
    desc: 'Binds a wound. Restores 30 health.',
    cost: { fiber: 2, berries: 2 },
    key: '4',
  },
  {
    id: 'cook',
    name: 'Roast Meat',
    desc: 'Raw meat, cooked over a campfire. Restores 40 hunger.',
    cost: { meat: 1 },
    needsFire: true,
    key: '5',
  },
  {
    id: 'pyre',
    name: 'Signal Pyre',
    desc: 'A tall pyre of wood and stone. Light it and the vale lets you go.',
    cost: { wood: 10, stone: 5 },
    key: '6',
  },
];

export const ITEM_NAMES = {
  wood: 'Wood',
  stone: 'Stone',
  fiber: 'Fiber',
  berries: 'Berries',
  meat: 'Raw Meat',
  cooked: 'Roast Meat',
  torch: 'Torch',
  spear: 'Spear',
  bandage: 'Bandage',
};

export const ITEM_COLORS = {
  wood: '#b07a3f',
  stone: '#9aa0a8',
  fiber: '#7fae5a',
  berries: '#c94f6d',
  meat: '#d97b6c',
  cooked: '#e8a34c',
  torch: '#ffb347',
  spear: '#c9ced6',
  bandage: '#e8e0c8',
};
