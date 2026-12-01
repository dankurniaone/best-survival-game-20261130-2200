// Emberfall Vale — creatures: rabbits that flee and feed you, ember
// wolves that hunt you after dark, bramble boars that charge by day,
// and fireflies that mark the night.
// Each one has one job: wander, flee, hunt, or charge.
import { WOLF_HEALTH, WOLF_SPEED, WOLF_BITE_DAMAGE, WOLF_BITE_COOLDOWN, RABBIT_HEALTH, RABBIT_SPEED, BOAR_HEALTH, BOAR_SPEED, BOAR_CHARGE_SPEED, BOAR_DAMAGE, BOAR_CHARGE_RANGE, BOAR_WARN_TIME, WORLD_W, WORLD_H } from './config.js';
import { mulberry32, range, dist, angleTo, clamp } from './random.js';

export class Creatures {
  constructor(world, seed = 777) {
    this.world = world;
    this.rand = mulberry32(seed);
    this.list = [];
    this.spawnTimer = 2;
    this.fireflies = [];
    for (let i = 0; i < 40; i++) {
      this.fireflies.push({ x: this.rand() * WORLD_W, y: this.rand() * WORLD_H, phase: this.rand() * Math.PI * 2, speed: range(this.rand, 6, 18) });
    }
    // A few rabbits graze from the start so the vale feels alive.
    for (let i = 0; i < 6; i++) this.spawnRabbit();
    // Two boars work the meadow by the pond: the daytime threat.
    for (let i = 0; i < 2; i++) this.spawnBoar();
  }

  spawnBoar() {
    // Boars graze the meadow ringing the pond.
    const a = this.rand() * Math.PI * 2;
    const r = 380 + this.rand() * 160;
    const x = clamp(this.world.pond.x + Math.cos(a) * r, 150, WORLD_W - 150);
    const y = clamp(this.world.pond.y + Math.sin(a) * r, 150, WORLD_H - 150);
    const boar = {
      kind: 'boar', x, y, radius: 16, health: BOAR_HEALTH, maxHealth: BOAR_HEALTH,
      speed: BOAR_SPEED, angle: this.rand() * Math.PI * 2, state: 'graze',
      stateTimer: range(this.rand, 1, 3), dead: false, hitFlash: 0,
      warnTimer: 0, chargeTimer: 0, chargeAngle: 0, recoverTimer: 0,
      wanderX: x, wanderY: y,
    };
    this.arm(boar);
    this.list.push(boar);
  }

  spawnRabbit() {
    const x = range(this.rand, 150, WORLD_W - 150);
    const y = range(this.rand, 150, WORLD_H - 150);
    const rabbit = {
      kind: 'rabbit', x, y, radius: 11, health: RABBIT_HEALTH, maxHealth: RABBIT_HEALTH,
      speed: RABBIT_SPEED, angle: this.rand() * Math.PI * 2, state: 'graze',
      stateTimer: range(this.rand, 1, 3), dead: false, hopPhase: this.rand() * 6,
      hitFlash: 0, wanderX: x, wanderY: y,
    };
    this.arm(rabbit);
    this.list.push(rabbit);
  }

  spawnWolf(player) {
    // Wolves arrive from the dark, outside the player's view.
    const angle = this.rand() * Math.PI * 2;
    const r = 620 + this.rand() * 160;
    const x = clamp(player.x + Math.cos(angle) * r, 60, WORLD_W - 60);
    const y = clamp(player.y + Math.sin(angle) * r, 60, WORLD_H - 60);
    const wolf = {
      kind: 'wolf', x, y, radius: 17, health: WOLF_HEALTH, maxHealth: WOLF_HEALTH,
      speed: WOLF_SPEED + this.world.day * 4, angle, state: 'hunt',
      stateTimer: 0, dead: false, biteTimer: 0, hitFlash: 0,
      howlTimer: range(this.rand, 2, 6),
    };
    this.arm(wolf);
    this.list.push(wolf);
  }

  // Give a creature its hurt() method so the player can hit it without
  // knowing how creature damage works.
  arm(c) {
    c.hurt = (amount, fromX, fromY) => this.hurtCreature(c, amount, fromX, fromY);
  }

  update(dt, player) {
    const night = this.world.isNight() || this.world.isDusk();
    // Night brings wolves: up to 2 + one per day survived.
    if (night && !player.dead) {
      this.spawnTimer -= dt;
      const wolves = this.list.filter((c) => c.kind === 'wolf' && !c.dead).length;
      const cap = 2 + this.world.day;
      if (this.spawnTimer <= 0 && wolves < cap) {
        this.spawnTimer = 7 + this.rand() * 6;
        this.spawnWolf(player);
      }
    }
    for (const c of this.list) {
      if (c.dead) continue;
      c.hitFlash = Math.max(0, c.hitFlash - dt * 4);
      if (c.kind === 'rabbit') this.updateRabbit(dt, c, player);
      else if (c.kind === 'boar') this.updateBoar(dt, c, player);
      else this.updateWolf(dt, c, player);
    }
    this.list = this.list.filter((c) => !c.dead || c.fadeTimer > 0);
    for (const c of this.list) {
      if (c.dead) c.fadeTimer -= dt;
    }
    // Keep the vale stocked with rabbits.
    const rabbits = this.list.filter((c) => c.kind === 'rabbit' && !c.dead).length;
    if (rabbits < 5 && this.rand() < dt * 0.25) this.spawnRabbit();
    // And with boars: the meadow never stays empty for long.
    const boars = this.list.filter((c) => c.kind === 'boar' && !c.dead).length;
    if (boars < 2 && this.rand() < dt * 0.05) this.spawnBoar();
    for (const f of this.fireflies) {
      f.phase += dt * f.speed * 0.12;
      f.x += Math.cos(f.phase) * 9 * dt;
      f.y += Math.sin(f.phase * 1.3) * 9 * dt;
    }
  }

  updateRabbit(dt, r, player) {
    const dPlayer = dist(r.x, r.y, player.x, player.y);
    r.hopPhase += dt * 8;
    if (dPlayer < 150) {
      // Flee: hop away from the player in short bursts.
      r.state = 'flee';
      r.angle = angleTo(player.x, player.y, r.x, r.y);
      r.x += Math.cos(r.angle) * r.speed * dt;
      r.y += Math.sin(r.angle) * r.speed * dt;
    } else {
      r.stateTimer -= dt;
      if (r.stateTimer <= 0) {
        r.stateTimer = range(this.rand, 1.5, 4);
        r.angle = this.rand() * Math.PI * 2;
        r.wanderX = clamp(r.x + Math.cos(r.angle) * 90, 60, WORLD_W - 60);
        r.wanderY = clamp(r.y + Math.sin(r.angle) * 90, 60, WORLD_H - 60);
      }
      const d = dist(r.x, r.y, r.wanderX, r.wanderY);
      if (d > 8) {
        const a = angleTo(r.x, r.y, r.wanderX, r.wanderY);
        r.x += Math.cos(a) * r.speed * 0.45 * dt;
        r.y += Math.sin(a) * r.speed * 0.45 * dt;
        r.angle = a;
      }
    }
    r.x = clamp(r.x, 40, WORLD_W - 40);
    r.y = clamp(r.y, 40, WORLD_H - 40);
  }

  updateBoar(dt, b, player) {
    const night = this.world.isNight();
    const dPlayer = dist(b.x, b.y, player.x, player.y);
    if (b.state === 'warn') {
      // Paws the ground, head down, facing the player: the warning.
      b.warnTimer -= dt;
      b.angle = angleTo(b.x, b.y, player.x, player.y);
      if (b.warnTimer <= 0) {
        b.state = 'charge';
        b.chargeTimer = 1.1;
        b.chargeAngle = angleTo(b.x, b.y, player.x, player.y);
      }
      return;
    }
    if (b.state === 'charge') {
      b.chargeTimer -= dt;
      b.x += Math.cos(b.chargeAngle) * BOAR_CHARGE_SPEED * dt;
      b.y += Math.sin(b.chargeAngle) * BOAR_CHARGE_SPEED * dt;
      if (!player.dead && dPlayer < b.radius + 16) {
        player.hurt(BOAR_DAMAGE, b.x, b.y);
        b.state = 'recover';
        b.recoverTimer = 1.6;
      } else if (b.chargeTimer <= 0) {
        b.state = 'recover';
        b.recoverTimer = 1.6;
      }
      b.x = clamp(b.x, 40, WORLD_W - 40);
      b.y = clamp(b.y, 40, WORLD_H - 40);
      return;
    }
    if (b.state === 'recover') {
      b.recoverTimer -= dt;
      b.x += Math.cos(b.angle) * b.speed * 0.25 * dt;
      b.y += Math.sin(b.angle) * b.speed * 0.25 * dt;
      if (b.recoverTimer <= 0) b.state = 'graze';
      b.x = clamp(b.x, 40, WORLD_W - 40);
      b.y = clamp(b.y, 40, WORLD_H - 40);
      return;
    }
    // Graze: wander the meadow. By day, a close player gets a warning.
    if (!night && !player.dead && dPlayer < BOAR_CHARGE_RANGE) {
      b.state = 'warn';
      b.warnTimer = BOAR_WARN_TIME;
      b.angle = angleTo(b.x, b.y, player.x, player.y);
      return;
    }
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      b.stateTimer = range(this.rand, 1.5, 4);
      b.angle = this.rand() * Math.PI * 2;
      b.wanderX = clamp(b.x + Math.cos(b.angle) * 90, 60, WORLD_W - 60);
      b.wanderY = clamp(b.y + Math.sin(b.angle) * 90, 60, WORLD_H - 60);
    }
    const d = dist(b.x, b.y, b.wanderX, b.wanderY);
    if (d > 8) {
      const a = angleTo(b.x, b.y, b.wanderX, b.wanderY);
      b.x += Math.cos(a) * b.speed * 0.45 * dt;
      b.y += Math.sin(a) * b.speed * 0.45 * dt;
      b.angle = a;
    }
    b.x = clamp(b.x, 40, WORLD_W - 40);
    b.y = clamp(b.y, 40, WORLD_H - 40);
  }

  updateWolf(dt, w, player) {
    w.biteTimer = Math.max(0, w.biteTimer - dt);
    w.howlTimer -= dt;
    const dPlayer = dist(w.x, w.y, player.x, player.y);
    const nearFire = this.world.nearestFire(w.x, w.y, 240);
    if (player.dead) {
      // No prey: lope off into the dark.
      w.angle += dt * 0.6;
      w.x += Math.cos(w.angle) * w.speed * 0.4 * dt;
      w.y += Math.sin(w.angle) * w.speed * 0.4 * dt;
      return;
    }
    if (nearFire && dPlayer > 190) {
      // Wolves circle a campfire instead of charging through it.
      const orbit = angleTo(w.x, w.y, nearFire.x, nearFire.y) + Math.PI / 2;
      w.x += Math.cos(orbit) * w.speed * 0.55 * dt;
      w.y += Math.sin(orbit) * w.speed * 0.55 * dt;
      w.angle = angleTo(w.x, w.y, player.x, player.y);
      return;
    }
    w.angle = angleTo(w.x, w.y, player.x, player.y);
    if (dPlayer > w.radius + 20) {
      w.x += Math.cos(w.angle) * w.speed * dt;
      w.y += Math.sin(w.angle) * w.speed * dt;
    } else if (w.biteTimer <= 0) {
      w.biteTimer = WOLF_BITE_COOLDOWN;
      player.hurt(WOLF_BITE_DAMAGE, w.x, w.y);
    }
    w.x = clamp(w.x, 40, WORLD_W - 40);
    w.y = clamp(w.y, 40, WORLD_H - 40);
  }

  hurtCreature(c, amount, fromX, fromY) {
    c.health -= amount;
    c.hitFlash = 1;
    const a = angleTo(fromX, fromY, c.x, c.y);
    c.x += Math.cos(a) * 14;
    c.y += Math.sin(a) * 14;
    if (c.health <= 0) {
      c.dead = true;
      c.fadeTimer = 0.6;
    }
  }
}
