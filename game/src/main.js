// Emberfall Vale — the game itself: boot, the frame loop, the state
// machine (title, play, pause, over, won), particles, floating text,
// and the camera that leads the player toward danger.
import { VIEW_W, VIEW_H, DAY_SECONDS, SURVIVE_DAYS_TO_WIN, RECIPES } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Creatures } from './creatures.js';
import { Crafting } from './crafting.js';
import { AudioEngine } from './audio.js';
import { Renderer } from './render.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { stageScene, SCENES } from './shots.js';
import { clamp } from './random.js';

class EmberfallVale {
  constructor(canvas) {
    this.canvas = canvas;
    this.world = new World(20261130);
    this.player = new Player(this.world);
    this.creatures = new Creatures(this.world);
    this.crafting = new Crafting(this.player, this.world);
    this.audio = new AudioEngine();
    this.renderer = new Renderer(canvas);
    this.hud = new Hud();
    this.input = new Input(canvas);
    this.state = 'title';
    this.titleBlink = true;
    this.blinkTimer = 0;
    this.particles = [];
    this.floaters = [];
    this.lastTime = 0;
    this.elapsed = 0;
    this.lastDay = 1;
    this.won = false;
    this.scene = new URLSearchParams(window.location.search).get('scene') || null;
    this.renderer.prerenderGround(this.world);
    window.__game = this;
    window.__shotReady = false;

    canvas.addEventListener('mousedown', () => {
      this.audio.ensure();
      if (this.state === 'title') this.startGame();
    });
    window.addEventListener('keydown', (event) => {
      if (event.key === 'm' || event.key === 'M') this.audio.toggleMute();
    });
  }

  startGame() {
    if (this.state === 'title') {
      this.state = 'play';
      this.hud.say('Gather wood and stone — build a campfire before dark.', 5);
    }
  }

  reset() {
    this.world = new World(20261130);
    this.player = new Player(this.world);
    this.creatures = new Creatures(this.world);
    this.crafting = new Crafting(this.player, this.world);
    this.particles = [];
    this.floaters = [];
    this.lastDay = 1;
    this.won = false;
    this.state = 'play';
    this.renderer.prerenderGround(this.world);
    this.hud.objective = 'Gather wood and stone — build a campfire before dark.';
    this.hud.say('A new vale, a new dawn. Gather before dark.', 5);
  }

  addParticles(x, y, color, count, shape = 'dot') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 90;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 30,
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        size: 2 + Math.random() * 3,
        color,
        shape,
        rot: Math.random() * Math.PI,
      });
    }
  }

  addFloater(x, y, text, color = '#f2e8c9') {
    this.floaters.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
  }

  burstFor(result) {
    if (!result) return;
    const p = this.player;
    if (result.type === 'gather') {
      if (result.kind === 'hit') {
        this.audio.chop();
        this.addParticles(result.x, result.y, '#c9a86a', 6);
        this.renderer.addShake(1.5);
      } else if (result.kind === 'fell') {
        this.audio.treeFall();
        this.addParticles(result.x, result.y, '#7fae5a', 22, 'leaf');
        this.addFloater(result.x, result.y - 30, `+${result.amount} Wood`, '#e8c98a');
        this.audio.pickup();
      } else if (result.kind === 'broke') {
        this.audio.treeFall();
        this.addParticles(result.x, result.y, '#9aa0a8', 18);
        this.addFloater(result.x, result.y - 30, `+${result.amount} Stone`, '#c9ced6');
        this.audio.pickup();
      } else if (result.kind === 'picked') {
        this.audio.pickup();
        if (result.item === 'fiber') {
          this.addParticles(result.x, result.y, '#7fae5a', 8);
          this.addFloater(result.x, result.y - 30, `+${result.amount} Fiber`, '#a8d18a');
        } else {
          this.addParticles(result.x, result.y, '#c94f6d', 10);
          this.addFloater(result.x, result.y - 30, `+${result.amount} Berries`, '#e88aa5');
        }
      }
    } else if (result.type === 'hit') {
      this.audio.hit();
      this.addParticles(result.x, result.y, '#e05252', 10);
      this.renderer.addShake(3);
      if (result.creature === 'rabbit') this.addFloater(result.x, result.y - 24, '+1 Raw Meat', '#d97b6c');
      if (result.creature === 'boar') this.addFloater(result.x, result.y - 24, '+2 Raw Meat', '#d97b6c');
    } else if (result.type === 'miss') {
      this.audio.swing();
    }
  }

  update(dt) {
    this.elapsed += dt;
    this.blinkTimer += dt;
    if (this.blinkTimer > 0.55) {
      this.blinkTimer = 0;
      this.titleBlink = !this.titleBlink;
    }
    if (this.state === 'title' || this.state === 'over' || this.state === 'won') {
      // The vale still breathes behind the screens.
      this.world.update(dt * 0.2);
      this.creatures.update(dt * 0.2, this.player);
      if (this.input.pressed('r') && (this.state === 'over' || this.state === 'won')) this.reset();
      this.input.endFrame();
      return;
    }
    if (this.state === 'paused') {
      if (this.input.pressed('p', 'escape')) this.state = 'play';
      this.input.endFrame();
      return;
    }

    // Global keys.
    if (this.input.pressed('p', 'escape')) {
      this.state = 'paused';
      this.input.endFrame();
      return;
    }
    if (this.input.pressed('c')) this.crafting.toggle();
    if (this.input.pressed('q')) {
      const ate = this.player.eat(this.player.inventory.cooked > 0 ? 'cooked' : 'berries');
      if (ate) {
        this.audio.eat();
        this.addFloater(this.player.x, this.player.y - 30, ate === 'cooked' ? '+40 Hunger' : '+14 Hunger', '#e8a34c');
      } else {
        this.hud.say('Nothing to eat — gather berries from the bushes.', 3);
      }
    }
    // F feeds a campfire: two wood for a longer night by the light.
    if (this.input.pressed('f')) {
      const fire = this.world.nearestFire(this.player.x, this.player.y, 90);
      if (fire && fire.lit && !fire.pyre && this.player.inventory.wood >= 2) {
        this.player.inventory.wood -= 2;
        fire.fuel = Math.min(100, fire.fuel + 45);
        this.addFloater(fire.x, fire.y - 30, '+45 Fire', '#ffb347');
        this.audio.pickup();
      } else if (fire && fire.lit && !fire.pyre) {
        this.hud.say('Need 2 wood to feed the fire.', 3);
      }
    }
    if (this.crafting.open) {
      if (this.input.pressed('arrowup', 'w')) this.crafting.moveSelection(-1);
      if (this.input.pressed('arrowdown', 's')) this.crafting.moveSelection(1);
      if (this.input.pressed('enter')) {
        if (this.crafting.craftSelected()) this.audio.craft();
        else this.audio.denied();
      }
    } else {
      for (let i = 0; i < RECIPES.length; i++) {
        if (this.input.pressed(String(i + 1))) {
          if (this.crafting.hotbarCraft(i)) {
            this.audio.craft();
            if (i === 0) this.audio.fireLit();
          } else {
            this.audio.denied();
          }
        }
      }
    }

    const wasNight = this.world.isNight();
    this.world.update(dt);
    this.input.updateWorldMouse(this.renderer.camera);

    const prevHealth = this.player.health;
    this.player.update(dt, this.input, this.creatures);
    this.creatures.update(dt, this.player);
    this.crafting.update(dt);
    this.hud.update(dt);

    // The swing resolves inside player.update; surface its result here.
    if (this.player.swingTimer > 0 && this.player.swingDidHit && !this.player.swingReported) {
      this.player.swingReported = true;
      this.burstFor(this.player.lastSwing);
    }
    if (this.player.swingTimer <= 0) this.player.swingReported = false;

    if (this.player.health < prevHealth) {
      this.audio.hurt();
      this.renderer.addShake(5);
    }
    if (!wasNight && this.world.isNight()) {
      this.hud.say('Night falls — wolves hunt in the dark. Stay near fire.', 5);
      this.hud.objective = 'Night is here — stay in the firelight. Wolves hunt in the dark.';
      this.audio.wolfGrowl();
    }
    if (this.world.day !== this.lastDay) {
      this.lastDay = this.world.day;
      this.audio.dawnChime();
      this.hud.say(`Day ${this.world.day} dawns. The vale is yours — for now.`, 5);
      // The objective points at the pyre from day two on: gather for
      // it, or hold out. Survival alone is the fallback, not the plan.
      if (this.world.day === 2) {
        this.hud.objective = 'Day 2 — gather 10 wood and 5 stone for the Signal Pyre, or hold out one more night.';
      } else if (this.world.day >= 3) {
        this.hud.objective = 'Day 3 — light the Signal Pyre and walk out, or survive one last night.';
      } else {
        this.hud.objective = `Day ${this.world.day} — gather, craft, and be ready for night.`;
      }
      if (this.world.day > SURVIVE_DAYS_TO_WIN && !this.won) {
        this.won = true;
        this.state = 'won';
      }
    }
    // Lighting the pyre ends the tale at once: the smoke is the way out.
    // A staged screenshot scene never wins: it only poses the shot.
    if (this.world.pyreLit && !this.won && !this.scene) {
      this.won = true;
      this.state = 'won';
      this.audio.dawnChime();
    }

    // Particles and floating text age out.
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 160 * dt;
      pt.rot += dt * 3;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const f of this.floaters) f.life -= dt;
    this.floaters = this.floaters.filter((f) => f.life > 0);

    if (this.player.dead) {
      this.state = 'over';
      this.audio.wolfDie();
    }
    this.input.endFrame();
  }

  frame(now) {
    const dt = clamp((now - this.lastTime) / 1000, 0, 0.05);
    this.lastTime = now;
    this.update(dt);
    this.renderer.updateCamera(this.player, dt);
    this.renderer.render(this, dt);
    this.hud.draw(this.renderer.ctx, this);
    requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    // A staged scene (?scene=...) skips the title and poses the shot.
    if (this.scene && SCENES[this.scene]) {
      this.state = 'play';
      stageScene(this, this.scene);
      // Keep the world still for the shot: freeze the clock.
      this.world.time = this.world.time;
      requestAnimationFrame((t) => {
        this.lastTime = t;
        this.frame(t);
      });
      return;
    }
    requestAnimationFrame((t) => {
      this.lastTime = t;
      this.frame(t);
    });
  }
}

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const game = new EmberfallVale(canvas);
// The swing result is stored on the player so the loop can play its
// sound and particles exactly once per swing.
const origResolve = game.player.resolveSwing.bind(game.player);
game.player.resolveSwing = function (creatures) {
  const result = origResolve(creatures);
  game.player.lastSwing = result;
  return result;
};
game.run();
