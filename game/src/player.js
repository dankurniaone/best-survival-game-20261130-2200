// Emberfall Vale — the player: Wren, a wayfarer. Movement, sprint and
// dodge-roll, the axe and spear swing, gathering, eating, warmth and
// the four meters that decide whether she sees another dawn.
import {
  PLAYER_SPEED,
  PLAYER_SPRINT_MULT,
  PLAYER_RADIUS,
  PLAYER_MAX_HEALTH,
  PLAYER_MAX_HUNGER,
  PLAYER_MAX_STAMINA,
  PLAYER_MAX_WARMTH,
  HUNGER_DRAIN_PER_SEC,
  STAMINA_REGEN_PER_SEC,
  SPRINT_DRAIN_PER_SEC,
  DODGE_COST,
  DODGE_SPEED,
  DODGE_TIME,
  AXE_DAMAGE,
  AXE_REACH,
  AXE_SWING_TIME,
  SPEAR_DAMAGE,
  SPEAR_REACH,
  SPEAR_SWING_TIME,
} from './config.js';
import { clamp, dist, angleTo } from './random.js';

export class Player {
  constructor(world) {
    this.world = world;
    this.x = world.spawn.x;
    this.y = world.spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.radius = PLAYER_RADIUS;
    this.facing = -Math.PI / 2;
    this.aimAngle = -Math.PI / 2;
    this.health = PLAYER_MAX_HEALTH;
    this.hunger = 82;
    this.stamina = PLAYER_MAX_STAMINA;
    this.warmth = PLAYER_MAX_WARMTH;
    this.walkPhase = 0;
    this.moving = false;
    this.sprinting = false;
    this.dodgeTimer = 0;
    this.dodgeAngle = 0;
    this.swingTimer = 0;
    this.swingDuration = AXE_SWING_TIME;
    this.swingDidHit = false;
    this.hurtTimer = 0;
    this.hurtFlash = 0;
    this.hasSpear = false;
    this.hasTorch = false;
    this.torchFuel = 0;
    this.inventory = { wood: 0, stone: 0, fiber: 3, berries: 2, meat: 0, cooked: 0 };
    this.kills = 0;
    this.gathered = 0;
    this.built = 0;
    this.dead = false;
  }

  get weaponDamage() {
    return this.hasSpear ? SPEAR_DAMAGE : AXE_DAMAGE;
  }

  get weaponReach() {
    return this.hasSpear ? SPEAR_REACH : AXE_REACH;
  }

  get weaponSwing() {
    return this.hasSpear ? SPEAR_SWING_TIME : AXE_SWING_TIME;
  }

  addItem(item, amount) {
    if (item === 'torch') {
      this.hasTorch = true;
      this.torchFuel = 200;
      return;
    }
    if (item === 'spear') {
      this.hasSpear = true;
      return;
    }
    if (item === 'bandage') {
      this.health = clamp(this.health + 30, 0, PLAYER_MAX_HEALTH);
      return;
    }
    this.inventory[item] = (this.inventory[item] ?? 0) + amount;
  }

  spend(cost) {
    for (const [item, amount] of Object.entries(cost)) {
      if ((this.inventory[item] ?? 0) < amount) return false;
    }
    for (const [item, amount] of Object.entries(cost)) {
      this.inventory[item] -= amount;
    }
    return true;
  }

  canAfford(cost) {
    return Object.entries(cost).every(([item, amount]) => (this.inventory[item] ?? 0) >= amount);
  }

  eat(item) {
    if (item === 'berries' && this.inventory.berries > 0) {
      this.inventory.berries -= 1;
      this.hunger = clamp(this.hunger + 14, 0, PLAYER_MAX_HUNGER);
      return 'berries';
    }
    if (item === 'cooked' && this.inventory.cooked > 0) {
      this.inventory.cooked -= 1;
      this.hunger = clamp(this.hunger + 40, 0, PLAYER_MAX_HUNGER);
      this.health = clamp(this.health + 6, 0, PLAYER_MAX_HEALTH);
      return 'cooked';
    }
    return null;
  }

  hurt(amount, fromX, fromY) {
    if (this.dodgeTimer > 0 || this.dead) return;
    this.health -= amount;
    this.hurtTimer = 0.35;
    this.hurtFlash = 1;
    this.knockX = fromX;
    this.knockY = fromY;
    if (this.health <= 0) {
      this.health = 0;
      this.dead = true;
    }
  }

  update(dt, input, creatures) {
    if (this.dead) return;
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    this.aimAngle = angleTo(this.x, this.y, input.mouseWorldX, input.mouseWorldY);

    // Movement: WASD or arrows; Shift sprints while stamina lasts;
    // Space dodge-rolls through a bite.
    let mx = 0;
    let my = 0;
    if (input.held('w', 'arrowup')) my -= 1;
    if (input.held('s', 'arrowdown')) my += 1;
    if (input.held('a', 'arrowleft')) mx -= 1;
    if (input.held('d', 'arrowright')) mx += 1;
    const len = Math.hypot(mx, my) || 1;
    mx /= len;
    my /= len;
    this.moving = mx !== 0 || my !== 0;
    this.sprinting = input.held('shift') && this.moving && this.stamina > 1;

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      this.x += Math.cos(this.dodgeAngle) * DODGE_SPEED * dt;
      this.y += Math.sin(this.dodgeAngle) * DODGE_SPEED * dt;
    } else {
      if (input.pressed(' ') && this.stamina >= DODGE_COST && this.moving) {
        this.dodgeTimer = DODGE_TIME;
        this.dodgeAngle = Math.atan2(my, mx);
        this.stamina -= DODGE_COST;
      }
      const speed = PLAYER_SPEED * (this.sprinting ? PLAYER_SPRINT_MULT : 1);
      this.x += mx * speed * dt;
      this.y += my * speed * dt;
      if (this.sprinting) this.stamina -= SPRINT_DRAIN_PER_SEC * dt;
    }
    if (this.moving) {
      this.walkPhase += dt * (this.sprinting ? 13 : 9);
      this.facing = Math.atan2(my, mx);
    }
    this.stamina = clamp(this.stamina + STAMINA_REGEN_PER_SEC * dt * (this.moving ? 0.45 : 1), 0, PLAYER_MAX_STAMINA);

    // Swing: click attacks with the equipped tool. One hit per swing,
    // checked at the middle of the arc.
    if (this.swingTimer > 0) {
      this.swingTimer -= dt;
      if (!this.swingDidHit && this.swingTimer < this.swingDuration * 0.55) {
        this.swingDidHit = true;
        this.resolveSwing(creatures);
      }
    } else if (input.mouseClicked) {
      this.swingTimer = this.weaponSwing;
      this.swingDuration = this.weaponSwing;
      this.swingDidHit = false;
    }

    // Meters: hunger always drains; at night warmth drains unless a
    // fire or a lit torch is close; empty hunger or warmth eats health.
    // Rain chills: it bites through a cloak unless a fire is near.
    this.hunger = clamp(this.hunger - HUNGER_DRAIN_PER_SEC * dt, 0, PLAYER_MAX_HUNGER);
    if (this.hunger <= 0) this.health -= 2.2 * dt;
    const night = this.world.isNight();
    const nearFire = this.world.nearestFire(this.x, this.y, 300);
    const raining = this.world.weather === 'rain';
    if (night) {
      if (nearFire) {
        this.warmth = clamp(this.warmth + 14 * dt, 0, PLAYER_MAX_WARMTH);
      } else if (this.hasTorch && this.torchFuel > 0) {
        this.torchFuel -= dt;
        this.warmth = clamp(this.warmth - (raining ? 3 : 1.5) * dt, 0, PLAYER_MAX_WARMTH);
      } else {
        this.warmth = clamp(this.warmth - (raining ? 6 : 4.5) * dt, 0, PLAYER_MAX_WARMTH);
      }
    } else if (raining && !nearFire) {
      this.warmth = clamp(this.warmth - 1.2 * dt, 0, PLAYER_MAX_WARMTH);
    } else {
      this.warmth = clamp(this.warmth + 8 * dt, 0, PLAYER_MAX_WARMTH);
    }
    if (this.warmth <= 0) this.health -= 3 * dt;
    if (this.health <= 0) {
      this.health = 0;
      this.dead = true;
    }

    // Stay out of trees, rocks and the pond.
    const fixed = this.world.collide(this.x, this.y, this.radius);
    this.x = fixed.x;
    this.y = fixed.y;
  }

  // One swing: hit a creature in the arc in front of the player, or
  // gather from a tree/rock/bush/tuft in reach. Creatures come first:
  // a swing at a wolf must never pick grass instead.
  resolveSwing(creatures) {
    const reach = this.weaponReach;
    const tipX = this.x + Math.cos(this.aimAngle) * reach * 0.8;
    const tipY = this.y + Math.sin(this.aimAngle) * reach * 0.8;
    let hitAny = null;
    for (const c of creatures.list) {
      if (c.dead) continue;
      const d = dist(this.x, this.y, c.x, c.y);
      if (d < reach + c.radius) {
        const ang = angleTo(this.x, this.y, c.x, c.y);
        let diff = Math.abs(ang - this.aimAngle);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 1.1) {
          c.hurt(this.weaponDamage, this.x, this.y);
          hitAny = { type: 'hit', creature: c.kind, x: c.x, y: c.y };
          if (c.dead && c.kind === 'rabbit') {
            this.addItem('meat', 1);
            this.kills += 1;
          } else if (c.dead && c.kind === 'boar') {
            // A boar feeds the vale twice over: meat and fiber.
            this.addItem('meat', 2);
            this.addItem('fiber', 1);
            this.kills += 1;
          } else if (c.dead) {
            this.kills += 1;
            this.addItem('fiber', 1);
          }
        }
      }
    }
    if (hitAny) return hitAny;
    const got = this.world.gatherAt(tipX, tipY, reach * 0.55);
    if (got) {
      if (got.amount > 0) {
        this.addItem(got.item, got.amount);
        this.gathered += got.amount;
      }
      return { type: 'gather', ...got };
    }
    return { type: 'miss', x: tipX, y: tipY };
  }
}
