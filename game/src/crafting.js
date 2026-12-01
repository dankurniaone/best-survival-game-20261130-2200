// Emberfall Vale — crafting and the inventory. Recipes turn what you
// gathered into what keeps you alive: fire, light, a longer weapon,
// a bandage, a hot meal. One resource spent to save another.
import { RECIPES, ITEM_NAMES } from './config.js';

export class Crafting {
  constructor(player, world) {
    this.player = player;
    this.world = world;
    this.open = false;
    this.selected = 0;
    this.message = '';
    this.messageTimer = 0;
  }

  toggle() {
    this.open = !this.open;
    if (this.open) this.selected = 0;
  }

  close() {
    this.open = false;
  }

  moveSelection(dir) {
    if (!this.open) return;
    this.selected = (this.selected + dir + RECIPES.length) % RECIPES.length;
  }

  // Try to craft the selected recipe. Returns a short note for the HUD.
  craftSelected() {
    const recipe = RECIPES[this.selected];
    return this.craft(recipe);
  }

  craft(recipe) {
    const player = this.player;
    if (recipe.needsFire && !this.world.nearestFire(player.x, player.y, 260)) {
      this.say('Need a lit campfire nearby to cook.');
      return false;
    }
    if (!player.canAfford(recipe.cost)) {
      const missing = Object.entries(recipe.cost)
        .filter(([item, n]) => (player.inventory[item] ?? 0) < n)
        .map(([item, n]) => `${n - (player.inventory[item] ?? 0)} more ${ITEM_NAMES[item]}`)
        .join(', ');
      this.say(`Not enough: ${missing}.`);
      return false;
    }
    player.spend(recipe.cost);
    if (recipe.id === 'campfire') {
      // The fire is built where the player stands, a step ahead of them.
      const fx = player.x + Math.cos(player.aimAngle) * 46;
      const fy = player.y + Math.sin(player.aimAngle) * 46;
      this.world.addCampfire(fx, fy);
      player.built += 1;
      this.say('Campfire built. Warmth and light — and wolves keep away.');
    } else if (recipe.id === 'cook') {
      player.addItem('cooked', 1);
      this.say('Roast meat ready. Eat it with Q when hunger bites.');
    } else if (recipe.id === 'pyre') {
      // The pyre rises where the player stands, a step ahead of them.
      const fx = player.x + Math.cos(player.aimAngle) * 46;
      const fy = player.y + Math.sin(player.aimAngle) * 46;
      this.world.addPyre(fx, fy);
      player.built += 1;
      this.say('Signal Pyre lit. The smoke climbs — dawn brings the way out.');
    } else if (recipe.id === 'torch') {
      player.addItem('torch', 1);
      this.say('Ember Torch lit. The dark shrinks around you.');
    } else if (recipe.id === 'spear') {
      player.addItem('spear', 1);
      this.say('Ash Spear crafted. Longer reach, heavier hit.');
    } else if (recipe.id === 'bandage') {
      player.addItem('bandage', 1);
      this.say('Moss Bandage ready. Press 4 in a fight to use it.');
    }
    return true;
  }

  say(text) {
    this.message = text;
    this.messageTimer = 3.2;
  }

  update(dt) {
    this.messageTimer = Math.max(0, this.messageTimer - dt);
  }

  // Hotbar slots: 1 campfire, 2 torch, 3 spear, 4 bandage, 5 cook.
  hotbarCraft(index) {
    const recipe = RECIPES[index];
    if (!recipe) return false;
    this.selected = index;
    return this.craft(recipe);
  }

  useBandage() {
    if (this.player.health >= 100) {
      this.say('Already at full health.');
      return false;
    }
    // A bandage is crafted first, then used at once.
    return this.craft(RECIPES[3]);
  }
}
