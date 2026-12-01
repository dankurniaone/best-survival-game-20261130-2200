// Emberfall Vale — the world: terrain, trees, rocks, berry bushes,
// the pond, campfires the player builds, and the weather that moves
// over it all. Generated from one seed so every vale is the same vale.
import {
  WORLD_W,
  WORLD_H,
  TILE,
  TREE_HITS,
  ROCK_HITS,
  WOOD_PER_TREE,
  STONE_PER_ROCK,
  BERRIES_PER_BUSH,
} from './config.js';
import { mulberry32, range, pick, clamp, dist } from './random.js';

export const WEATHERS = ['clear', 'rain', 'fog', 'wind'];

export class World {
  constructor(seed = 20261130) {
    this.seed = seed;
    this.rand = mulberry32(seed);
    this.time = 0.06; // fraction of the day: 0 = dawn, 0.5 = noon
    this.day = 1;
    this.weather = 'clear';
    this.weatherTimer = 42;
    this.rainDrops = [];
    this.embers = [];
    this.trees = [];
    this.rocks = [];
    this.bushes = [];
    this.flowers = [];
    this.tufts = [];
    this.fires = []; // campfires: {x, y, fuel, lit}
    this.pyreLit = false; // the Signal Pyre, once built, ends the tale
    this.pond = { x: WORLD_W * 0.72, y: WORLD_H * 0.3, rx: 300, ry: 190 };
    this.spawn = { x: WORLD_W * 0.5, y: WORLD_H * 0.55 };
    this.generate();
  }

  generate() {
    const rand = this.rand;
    // Forest clusters: pick grove centres, then scatter trees around them.
    const groves = [];
    for (let i = 0; i < 9; i++) {
      groves.push({ x: range(rand, 200, WORLD_W - 200), y: range(rand, 200, WORLD_H - 200), r: range(rand, 180, 320) });
    }
    for (const g of groves) {
      const count = 7 + Math.floor(rand() * 6);
      for (let i = 0; i < count; i++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * g.r;
        const x = clamp(g.x + Math.cos(a) * r, 60, WORLD_W - 60);
        const y = clamp(g.y + Math.sin(a) * r, 60, WORLD_H - 60);
        if (this.inPond(x, y)) continue;
        if (dist(x, y, this.spawn.x, this.spawn.y) < 120) continue;
        this.trees.push(this.makeTree(x, y));
      }
    }
    for (let i = 0; i < 34; i++) {
      const x = range(rand, 80, WORLD_W - 80);
      const y = range(rand, 80, WORLD_H - 80);
      if (this.inPond(x, y) || dist(x, y, this.spawn.x, this.spawn.y) < 110) continue;
      this.rocks.push({ x, y, r: range(rand, 16, 26), hits: ROCK_HITS, kind: pick(rand, ['granite', 'granite', 'mossy']) });
    }
    for (let i = 0; i < 26; i++) {
      const x = range(rand, 80, WORLD_W - 80);
      const y = range(rand, 80, WORLD_H - 80);
      if (this.inPond(x, y) || dist(x, y, this.spawn.x, this.spawn.y) < 100) continue;
      this.bushes.push({ x, y, r: 20, berries: BERRIES_PER_BUSH, sway: rand() * Math.PI * 2 });
    }
    for (let i = 0; i < 260; i++) {
      this.flowers.push({ x: range(rand, 40, WORLD_W - 40), y: range(rand, 40, WORLD_H - 40), color: pick(rand, ['#e8a2b8', '#f2d06b', '#c9a2e8', '#f5f5f5']), s: range(rand, 2, 3.4) });
    }
    for (let i = 0; i < 420; i++) {
      this.tufts.push({ x: range(rand, 30, WORLD_W - 30), y: range(rand, 30, WORLD_H - 30), h: range(rand, 5, 10), lean: range(rand, -0.4, 0.4) });
    }
    // Rain and ember particles live in screen space, recycled forever.
    for (let i = 0; i < 130; i++) {
      this.rainDrops.push({ x: rand(), y: rand(), speed: range(rand, 620, 900), len: range(rand, 10, 18) });
    }
    for (let i = 0; i < 46; i++) {
      this.embers.push({ x: rand(), y: rand(), vx: range(rand, -14, 14), vy: range(rand, -34, -12), size: range(rand, 1.5, 3.2), phase: rand() * Math.PI * 2 });
    }
  }

  makeTree(x, y) {
    const rand = this.rand;
    return {
      x, y,
      trunk: range(rand, 9, 13),
      crown: range(rand, 30, 44),
      hits: TREE_HITS,
      hue: pick(rand, ['#3f7a3a', '#4c8a42', '#35702f', '#5d9046']),
      sway: rand() * Math.PI * 2,
    };
  }

  inPond(x, y) {
    const dx = (x - this.pond.x) / this.pond.rx;
    const dy = (y - this.pond.y) / this.pond.ry;
    return dx * dx + dy * dy < 1;
  }

  isNight() {
    return this.time >= 0.62 && this.time < 0.94;
  }

  isDusk() {
    return this.time >= 0.52 && this.time < 0.62;
  }

  isDawn() {
    return this.time >= 0.94 || this.time < 0.08;
  }

  // 1 at noon, ~0.1 at midnight. Smooth through dusk and dawn.
  daylight() {
    const t = this.time;
    if (t < 0.52) return 1;
    if (t < 0.62) return 1 - ((t - 0.52) / 0.1) * 0.9;
    if (t < 0.94) return 0.1;
    return 0.1 + ((t - 0.94) / 0.06) * 0.9;
  }

  timeLabel() {
    if (this.time < 0.08) return 'Dawn';
    if (this.time < 0.52) return 'Day';
    if (this.time < 0.62) return 'Dusk';
    if (this.time < 0.94) return 'Night';
    return 'Dawn';
  }

  // Sun position around the day dial, 0 = left horizon at dawn.
  sunAngle() {
    return Math.PI * (1 - this.time / 1.0) * 0.9 + Math.PI * 0.05;
  }

  nearestFire(x, y, maxDist = 320) {
    let best = null;
    let bestD = maxDist;
    for (const f of this.fires) {
      if (!f.lit) continue;
      const d = dist(x, y, f.x, f.y);
      if (d < bestD) {
        bestD = d;
        best = f;
      }
    }
    return best;
  }

  addCampfire(x, y) {
    const fire = { x, y, fuel: 100, lit: true, flicker: Math.random() * 10 };
    this.fires.push(fire);
    return fire;
  }

  // The Signal Pyre is a campfire built tall: it never burns out, and
  // its smoke is the way out of the vale.
  addPyre(x, y) {
    const pyre = { x, y, fuel: 9999, lit: true, flicker: Math.random() * 10, pyre: true };
    this.fires.push(pyre);
    this.pyreLit = true;
    return pyre;
  }

  // Trees and rocks are solid circles; bushes and fires are not.
  collide(x, y, radius) {
    for (const t of this.trees) {
      const d = dist(x, y, t.x, t.y);
      if (d < t.trunk + radius && d > 0.001) {
        const push = t.trunk + radius - d;
        x += ((x - t.x) / d) * push;
        y += ((y - t.y) / d) * push;
      }
    }
    for (const r of this.rocks) {
      const d = dist(x, y, r.x, r.y);
      if (d < r.r + radius - 4 && d > 0.001) {
        const push = r.r + radius - 4 - d;
        x += ((x - r.x) / d) * push;
        y += ((y - r.y) / d) * push;
      }
    }
    if (this.inPond(x, y)) {
      // The pond is shallow at the edge: push back out of it.
      const dx = (x - this.pond.x) / this.pond.rx;
      const dy = (y - this.pond.y) / this.pond.ry;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const nx = this.pond.x + (dx / len) * this.pond.rx;
      const ny = this.pond.y + (dy / len) * this.pond.ry;
      return { x: nx, y: ny };
    }
    return {
      x: clamp(x, 30, WORLD_W - 30),
      y: clamp(y, 30, WORLD_H - 30),
    };
  }

  update(dt) {
    // Clock: a day rolls over at midnight of the game clock.
    this.time += dt / 200;
    if (this.time >= 1) {
      this.time -= 1;
      this.day += 1;
    }
    // Weather drifts every 35-60 seconds.
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 35 + this.rand() * 25;
      const roll = this.rand();
      this.weather = roll < 0.55 ? 'clear' : roll < 0.75 ? 'rain' : roll < 0.88 ? 'fog' : 'wind';
    }
    for (const f of this.fires) {
      if (!f.lit) continue;
      // Rain soaks a campfire: it burns through its wood faster.
      f.fuel -= dt * 0.55 * (this.weather === 'rain' && !f.pyre ? 1.8 : 1);
      f.flicker += dt * 9;
      if (f.fuel <= 0) f.lit = false;
    }
    // Rain falls in screen space; embers drift up from fires.
    for (const drop of this.rainDrops) {
      drop.y += (drop.speed * dt) / 720;
      drop.x += (drop.speed * 0.12 * dt) / 1280;
      if (drop.y > 1.05) {
        drop.y = -0.05;
        drop.x = this.rand();
      }
    }
    for (const e of this.embers) {
      e.y += (e.vy * dt) / 720;
      e.x += (e.vx * dt) / 1280 + Math.sin(e.phase + performance.now() / 700) * 0.0004;
      if (e.y < -0.05) {
        e.y = 1.05;
        e.x = this.rand();
      }
    }
  }

  // What the player gets from chopping / mining / picking.
  gatherAt(x, y, reach) {
    for (const t of this.trees) {
      if (dist(x, y, t.x, t.y) < reach + t.crown * 0.7) {
        t.hits -= 1;
        if (t.hits <= 0) {
          this.trees.splice(this.trees.indexOf(t), 1);
          return { kind: 'fell', item: 'wood', amount: WOOD_PER_TREE, x: t.x, y: t.y };
        }
        return { kind: 'hit', item: 'wood', amount: 0, x: t.x, y: t.y };
      }
    }
    for (const r of this.rocks) {
      if (dist(x, y, r.x, r.y) < reach + r.r) {
        r.hits -= 1;
        if (r.hits <= 0) {
          this.rocks.splice(this.rocks.indexOf(r), 1);
          return { kind: 'broke', item: 'stone', amount: STONE_PER_ROCK, x: r.x, y: r.y };
        }
        return { kind: 'hit', item: 'stone', amount: 0, x: r.x, y: r.y };
      }
    }
    for (const b of this.bushes) {
      if (b.berries > 0 && dist(x, y, b.x, b.y) < reach + b.r) {
        const got = b.berries;
        b.berries = 0;
        return { kind: 'picked', item: 'berries', amount: got, x: b.x, y: b.y };
      }
    }
    // Grass tufts pull free as fiber: the vale's own twine, for
    // torches and bandages, without a wolf having to die for it.
    for (const t of this.tufts) {
      if (dist(x, y, t.x, t.y) < reach + 8) {
        this.tufts.splice(this.tufts.indexOf(t), 1);
        return { kind: 'picked', item: 'fiber', amount: 1, x: t.x, y: t.y };
      }
    }
    return null;
  }
}
