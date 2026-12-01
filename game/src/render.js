// Emberfall Vale — the renderer. Draws the vale, its creatures and
// the player on one canvas, then paints the light: day sun, dusk amber,
// night dark with campfire and torch glow, rain and fog over it all.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, NIGHT_DARKNESS, CAMPFIRE_LIGHT, TORCH_LIGHT } from './config.js';
import { mulberry32, range, clamp, lerp } from './random.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ground = document.createElement('canvas');
    this.ground.width = WORLD_W;
    this.ground.height = WORLD_H;
    this.light = document.createElement('canvas');
    this.light.width = VIEW_W;
    this.light.height = VIEW_H;
    this.camera = { x: 0, y: 0 };
    this.shake = 0;
    this.time = 0;
  }

  // The ground never changes, so paint it once: grass, meadow patches,
  // dirt clearings, the pond, then let the live layer draw over it.
  prerenderGround(world) {
    const g = this.ground.getContext('2d');
    const rand = mulberry32(world.seed + 99);
    const base = g.createLinearGradient(0, 0, WORLD_W, WORLD_H);
    base.addColorStop(0, '#5d8a48');
    base.addColorStop(0.5, '#557f42');
    base.addColorStop(1, '#4a753c');
    g.fillStyle = base;
    g.fillRect(0, 0, WORLD_W, WORLD_H);
    // Meadow patches and worn dirt clearings.
    for (let i = 0; i < 90; i++) {
      const x = rand() * WORLD_W;
      const y = rand() * WORLD_H;
      const r = range(rand, 60, 220);
      g.fillStyle = rand() < 0.6 ? 'rgba(122, 158, 74, 0.25)' : 'rgba(150, 128, 84, 0.20)';
      g.beginPath();
      g.ellipse(x, y, r, r * 0.62, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    // The pond: deep centre, pale rim, a few reeds.
    const p = world.pond;
    g.fillStyle = '#3f7d8c';
    g.beginPath();
    g.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#5d9aa8';
    g.beginPath();
    g.ellipse(p.x, p.y, p.rx * 0.78, p.ry * 0.72, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#79b3c0';
    g.beginPath();
    g.ellipse(p.x - 20, p.y - 10, p.rx * 0.45, p.ry * 0.4, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(230, 240, 220, 0.5)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(p.x, p.y, p.rx + 6, p.ry + 4, 0, 0, Math.PI * 2);
    g.stroke();
    // Tufts are painted into the ground for speed.
    for (const f of world.flowers) {
      g.fillStyle = f.color;
      g.beginPath();
      g.arc(f.x, f.y, f.s, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#f7d54a';
      g.beginPath();
      g.arc(f.x, f.y, f.s * 0.4, 0, Math.PI * 2);
      g.fill();
    }
    // A dark border of old forest hems the vale in.
    g.strokeStyle = 'rgba(28, 52, 26, 0.9)';
    g.lineWidth = 46;
    g.strokeRect(23, 23, WORLD_W - 46, WORLD_H - 46);
  }

  updateCamera(player, dt) {
    const targetX = clamp(player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
    const targetY = clamp(player.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
    const k = 1 - Math.pow(0.001, dt);
    this.camera.x = lerp(this.camera.x, targetX, k);
    this.camera.y = lerp(this.camera.y, targetY, k);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
  }

  addShake(amount) {
    this.shake = Math.min(14, this.shake + amount);
  }

  render(game, dt) {
    const { world, player, creatures } = game;
    const ctx = this.ctx;
    this.time += dt;
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const camX = this.camera.x + shakeX;
    const camY = this.camera.y + shakeY;

    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));
    ctx.drawImage(this.ground, 0, 0);
    this.drawTufts(ctx, world);
    this.drawFires(ctx, world);
    this.drawBushes(ctx, world);
    this.drawRocks(ctx, world);
    this.drawTrees(ctx, world);
    this.drawCreatures(ctx, creatures);
    this.drawPlayer(ctx, player, game);
    this.drawParticles(ctx, game.particles);
    this.drawFloaters(ctx, game.floaters);
    ctx.restore();

    this.drawLighting(ctx, game, camX, camY);
    this.drawWeather(ctx, world);
    this.drawVignette(ctx, player);
  }

  // Grass tufts are drawn live, not baked into the ground: a tuft the
  // player pulls for fiber has to vanish where it stood.
  drawTufts(ctx, world) {
    ctx.strokeStyle = 'rgba(52, 96, 44, 0.85)';
    ctx.lineWidth = 1.4;
    for (const t of world.tufts) {
      ctx.beginPath();
      ctx.moveTo(t.x - 3, t.y);
      ctx.lineTo(t.x - 4 + t.lean, t.y - t.h);
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(t.x + t.lean, t.y - t.h - 2);
      ctx.moveTo(t.x + 3, t.y);
      ctx.lineTo(t.x + 4 + t.lean, t.y - t.h);
      ctx.stroke();
    }
  }

  drawFires(ctx, world) {
    for (const f of world.fires) {
      if (!f.lit) {
        // Cold stones: a fire that burned out.
        ctx.fillStyle = '#6f6f6f';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(f.x + Math.cos(a) * 16, f.y + Math.sin(a) * 11, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }
      const fl = Math.sin(f.flicker) * 0.5 + 0.5;
      // A pyre stands taller than a campfire: a wider stone ring and
      // a flame half again as high, so it reads from across the vale.
      const ringN = f.pyre ? 10 : 7;
      const ringRX = f.pyre ? 24 : 18;
      const ringRY = f.pyre ? 16 : 12;
      ctx.fillStyle = '#6f6f6f';
      for (let i = 0; i < ringN; i++) {
        const a = (i / ringN) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * ringRX, f.y + Math.sin(a) * ringRY, f.pyre ? 6 : 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#3d2b1d';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.pyre ? 19 : 15, f.pyre ? 13 : 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Flame: three teardrops that wobble with the flicker.
      const flame = (h, w, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(f.x - w, f.y);
        ctx.quadraticCurveTo(f.x - w * 0.7, f.y - h * 0.7, f.x + Math.sin(f.flicker * 1.7) * 3, f.y - h);
        ctx.quadraticCurveTo(f.x + w * 0.7, f.y - h * 0.7, f.x + w, f.y);
        ctx.closePath();
        ctx.fill();
      };
      const scale = f.pyre ? 1.9 : 1;
      flame((34 + fl * 8) * scale, 13 * scale, '#ff7a1a');
      flame((26 + fl * 6) * scale, 9 * scale, '#ffb347');
      flame((16 + fl * 5) * scale, 5.5 * scale, '#ffe08a');
    }
  }

  drawBushes(ctx, world) {
    for (const b of world.bushes) {
      const sway = Math.sin(this.time * 1.4 + b.sway) * 2;
      ctx.fillStyle = '#2f6b2e';
      ctx.beginPath();
      ctx.arc(b.x - 8 + sway, b.y - 4, 12, 0, Math.PI * 2);
      ctx.arc(b.x + 8 + sway, b.y - 4, 12, 0, Math.PI * 2);
      ctx.arc(b.x + sway, b.y - 12, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f8440';
      ctx.beginPath();
      ctx.arc(b.x - 5 + sway, b.y - 9, 9, 0, Math.PI * 2);
      ctx.arc(b.x + 6 + sway, b.y - 8, 9, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < b.berries; i++) {
        const a = (i / Math.max(1, b.berries)) * Math.PI * 2 + 0.6;
        ctx.fillStyle = '#c94f6d';
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * 11 + sway, b.y - 8 + Math.sin(a) * 7, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawRocks(ctx, world) {
    for (const r of world.rocks) {
      ctx.fillStyle = r.kind === 'mossy' ? '#7d8a72' : '#8b8f96';
      ctx.beginPath();
      ctx.moveTo(r.x - r.r, r.y + r.r * 0.5);
      ctx.lineTo(r.x - r.r * 0.6, r.y - r.r * 0.7);
      ctx.lineTo(r.x + r.r * 0.5, r.y - r.r * 0.85);
      ctx.lineTo(r.x + r.r, r.y - r.r * 0.1);
      ctx.lineTo(r.x + r.r * 0.7, r.y + r.r * 0.6);
      ctx.lineTo(r.x - r.r * 0.4, r.y + r.r * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(r.x - r.r * 0.6, r.y - r.r * 0.7);
      ctx.lineTo(r.x + r.r * 0.5, r.y - r.r * 0.85);
      ctx.lineTo(r.x + r.r * 0.2, r.y - r.r * 0.3);
      ctx.lineTo(r.x - r.r * 0.2, r.y - r.r * 0.2);
      ctx.closePath();
      ctx.fill();
      if (r.hits < 3) {
        ctx.strokeStyle = 'rgba(30,30,30,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.x - 6, r.y - 6);
        ctx.lineTo(r.x + 2, r.y + 2);
        ctx.moveTo(r.x + 6, r.y - 8);
        ctx.lineTo(r.x - 2, r.y + 4);
        ctx.stroke();
      }
    }
  }

  drawTrees(ctx, world) {
    for (const t of world.trees) {
      const sway = Math.sin(this.time * 0.9 + t.sway) * 2.5;
      ctx.fillStyle = '#6b4a2c';
      ctx.fillRect(t.x - t.trunk / 2, t.y - 8, t.trunk, 22);
      ctx.fillStyle = t.hue;
      ctx.beginPath();
      ctx.arc(t.x - 12 + sway, t.y - 22, t.crown * 0.62, 0, Math.PI * 2);
      ctx.arc(t.x + 12 + sway, t.y - 22, t.crown * 0.62, 0, Math.PI * 2);
      ctx.arc(t.x + sway, t.y - 38, t.crown * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 235, 160, 0.14)';
      ctx.beginPath();
      ctx.arc(t.x - 8 + sway, t.y - 34, t.crown * 0.4, 0, Math.PI * 2);
      ctx.fill();
      if (t.hits < 3) {
        ctx.strokeStyle = 'rgba(40,26,12,0.7)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(t.x - 4, t.y + 2);
        ctx.lineTo(t.x + 3, t.y + 10);
        ctx.stroke();
      }
      // Soft shadow grounds the tree.
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 14, t.crown * 0.7, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCreatures(ctx, creatures) {
    for (const c of creatures.list) {
      if (c.dead && c.fadeTimer <= 0) continue;
      const alpha = c.dead ? Math.max(0, c.fadeTimer / 0.6) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (c.kind === 'rabbit') this.drawRabbit(ctx, c);
      else if (c.kind === 'boar') this.drawBoar(ctx, c);
      else this.drawWolf(ctx, c);
      ctx.restore();
      if (!c.dead && c.health < c.maxHealth) {
        const w = 34;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(c.x - w / 2, c.y - c.radius - 14, w, 5);
        ctx.fillStyle = '#e05252';
        ctx.fillRect(c.x - w / 2, c.y - c.radius - 14, w * (c.health / c.maxHealth), 5);
      }
    }
    // Fireflies drift over the night vale.
    for (const f of creatures.fireflies) {
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(f.phase));
      ctx.fillStyle = `rgba(190, 255, 120, ${glow * 0.8})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRabbit(ctx, r) {
    const hop = Math.abs(Math.sin(r.hopPhase)) * 4;
    const dir = Math.cos(r.angle) >= 0 ? 1 : -1;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y + 9, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = r.hitFlash > 0 ? '#ffffff' : '#c9a06a';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y - hop, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r.x + dir * 9, r.y - 4 - hop, 6, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath();
    ctx.ellipse(r.x - dir * 2, r.y - 14 - hop, 2.6, 7, dir * 0.25, 0, Math.PI * 2);
    ctx.ellipse(r.x + dir * 4, r.y - 14 - hop, 2.6, 7, dir * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(r.x + dir * 11, r.y - 6 - hop, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBoar(ctx, b) {
    const dir = Math.cos(b.angle) >= 0 ? 1 : -1;
    const charging = b.state === 'charge';
    const warn = b.state === 'warn';
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 12, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const body = b.hitFlash > 0 ? '#ffffff' : '#6b4a2c';
    // Body: low, heavy, bristled.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 21, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head, lowered when warning or charging.
    const hy = warn || charging ? b.y + 2 : b.y - 6;
    ctx.beginPath();
    ctx.arc(b.x + dir * 19, hy, 10, 0, Math.PI * 2);
    ctx.fill();
    // Snout and one white tusk.
    ctx.fillStyle = '#4a3220';
    ctx.beginPath();
    ctx.ellipse(b.x + dir * 28, hy + 2, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2e8c9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x + dir * 26, hy + 4);
    ctx.lineTo(b.x + dir * 30, hy - 2);
    ctx.stroke();
    // Bristle ridge along the back.
    ctx.strokeStyle = body;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - 16, b.y - 10);
    ctx.lineTo(b.x - 6, b.y - 16);
    ctx.lineTo(b.x + 4, b.y - 15);
    ctx.lineTo(b.x + 14, b.y - 11);
    ctx.stroke();
    // Legs.
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 4;
    for (const lx of [-11, -3, 6, 12]) {
      ctx.beginPath();
      ctx.moveTo(b.x + lx, b.y + 9);
      ctx.lineTo(b.x + lx, b.y + 16);
      ctx.stroke();
    }
    // Eyes: red while it means to charge.
    ctx.fillStyle = warn || charging ? '#ff5a3c' : '#2b2118';
    ctx.beginPath();
    ctx.arc(b.x + dir * 22, hy - 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // The warning: a mark above the boar while it paws the ground.
    if (warn) {
      ctx.fillStyle = '#ff5a3c';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', b.x, b.y - 28);
    }
  }

  drawWolf(ctx, w) {
    const dir = Math.cos(w.angle) >= 0 ? 1 : -1;
    const run = Math.sin(this.time * 11) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + 12, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const body = w.hitFlash > 0 ? '#ffffff' : '#4a4a55';
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w.x + dir * 18, w.y - 6, 10, 0, Math.PI * 2);
    ctx.fill();
    // Ears and snout.
    ctx.beginPath();
    ctx.moveTo(w.x + dir * 12, w.y - 12);
    ctx.lineTo(w.x + dir * 16, w.y - 22);
    ctx.lineTo(w.x + dir * 20, w.y - 11);
    ctx.closePath();
    ctx.moveTo(w.x + dir * 20, w.y - 12);
    ctx.lineTo(w.x + dir * 24, w.y - 21);
    ctx.lineTo(w.x + dir * 27, w.y - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#33333d';
    ctx.beginPath();
    ctx.ellipse(w.x + dir * 27, w.y - 4, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail, raised when hunting.
    ctx.strokeStyle = body;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w.x - dir * 18, w.y - 2);
    ctx.quadraticCurveTo(w.x - dir * 30, w.y - 12 + run, w.x - dir * 34, w.y - 16);
    ctx.stroke();
    // Legs.
    ctx.strokeStyle = '#3a3a44';
    ctx.lineWidth = 4;
    for (const lx of [-10, -3, 6, 12]) {
      ctx.beginPath();
      ctx.moveTo(w.x + lx, w.y + 8);
      ctx.lineTo(w.x + lx + (lx % 2 === 0 ? run : -run), w.y + 15);
      ctx.stroke();
    }
    // Glowing amber eyes: the first thing you see in the dark.
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(w.x + dir * 21, w.y - 8, 2.2, 0, Math.PI * 2);
    ctx.arc(w.x + dir * 16, w.y - 8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlayer(ctx, player, game) {
    const p = player;
    const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(this.time * 2) * 1;
    const rolling = p.dodgeTimer > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 13, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(p.x, p.y - bob * 0.4);
    if (rolling) ctx.rotate((1 - p.dodgeTimer / 0.22) * Math.PI * 2);
    // Cloak.
    ctx.fillStyle = p.hurtFlash > 0 ? '#ffffff' : '#2e6f6a';
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(13, -8, 12, 8);
    ctx.quadraticCurveTo(0, 15, -12, 8);
    ctx.quadraticCurveTo(-13, -8, 0, -16);
    ctx.fill();
    ctx.fillStyle = p.hurtFlash > 0 ? '#ffffff' : '#245954';
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(8, -6, 7, 10);
    ctx.lineTo(-7, 10);
    ctx.quadraticCurveTo(-8, -6, 0, -16);
    ctx.fill();
    // Hood and face.
    ctx.fillStyle = p.hurtFlash > 0 ? '#ffffff' : '#2e6f6a';
    ctx.beginPath();
    ctx.arc(0, -10, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(Math.cos(p.aimAngle) * 2, -10 + Math.sin(p.aimAngle) * 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // The tool in hand: axe, spear, or a lit torch.
    const swing = p.swingTimer > 0 ? Math.sin((1 - p.swingTimer / p.swingDuration) * Math.PI) : 0;
    const toolAngle = p.aimAngle - 0.9 + swing * 1.7;
    ctx.save();
    ctx.rotate(toolAngle);
    ctx.translate(12, 0);
    if (p.hasTorch && p.torchFuel > 0) {
      ctx.strokeStyle = '#6b4a2c';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
      ctx.fillStyle = '#ff9a2a';
      ctx.beginPath();
      ctx.arc(12, 0, 5 + Math.sin(this.time * 9) * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.arc(12, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.hasSpear) {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = '#c9ced6';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(22, -3.4);
      ctx.lineTo(22, 3.4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.fillStyle = '#b9bec8';
      ctx.beginPath();
      ctx.moveTo(12, -6);
      ctx.lineTo(20, 0);
      ctx.lineTo(12, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    // Swing arc flash so a hit reads instantly.
    if (p.swingTimer > 0) {
      const t = 1 - p.swingTimer / p.swingDuration;
      ctx.save();
      ctx.globalAlpha = 0.5 * (1 - t);
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.weaponReach * 0.85, p.aimAngle - 0.9 + t * 1.7, p.aimAngle - 0.5 + t * 1.7);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, particles) {
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      if (pt.shape === 'leaf') {
        ctx.save();
        ctx.translate(pt.x - this.camera.x, pt.y - this.camera.y);
        ctx.rotate(pt.rot);
        ctx.fillRect(-3, -1.5, 6, 3);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x - this.camera.x, pt.y - this.camera.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, floaters) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px Georgia, serif';
    for (const f of floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.5));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - this.camera.x, f.y - this.camera.y - (1 - f.life / f.maxLife) * 34);
    }
    ctx.globalAlpha = 1;
  }

  // Night darkness with holes cut where light lives: the player, every
  // fire, the torch, and a soft amber wash at dusk and dawn.
  drawLighting(ctx, game, camX, camY) {
    const { world, player } = game;
    const day = world.daylight();
    const darkness = (1 - day) * NIGHT_DARKNESS;
    const light = this.light.getContext('2d');
    light.clearRect(0, 0, VIEW_W, VIEW_H);
    light.globalCompositeOperation = 'source-over';
    light.fillStyle = `rgba(6, 10, 28, ${darkness})`;
    light.fillRect(0, 0, VIEW_W, VIEW_H);
    if (world.isDusk() || world.isDawn()) {
      light.fillStyle = 'rgba(255, 122, 26, 0.10)';
      light.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (darkness > 0.02) {
      light.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, strength) => {
        const g = light.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(0,0,0,${strength})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        light.fillStyle = g;
        light.beginPath();
        light.arc(x, y, r, 0, Math.PI * 2);
        light.fill();
      };
      hole(player.x - camX, player.y - camY, 130, 0.55);
      for (const f of world.fires) {
        if (!f.lit) continue;
        const flicker = 1 + Math.sin(f.flicker) * 0.06;
        hole(f.x - camX, f.y - camY, (f.pyre ? 420 : CAMPFIRE_LIGHT) * flicker, 0.96);
      }
      if (player.hasTorch && player.torchFuel > 0) {
        hole(player.x - camX, player.y - camY, TORCH_LIGHT, 0.9);
      }
      // Moon glow: a wide, faint hole overhead.
      hole(VIEW_W * 0.78, 90, 320, 0.22);
    }
    ctx.drawImage(this.light, 0, 0);
    // Warm fire glow drawn additively over the dark.
    if (darkness > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const f of world.fires) {
        if (!f.lit) continue;
        const flicker = 1 + Math.sin(f.flicker) * 0.08;
        const glowR = f.pyre ? 260 : 150;
        const g = ctx.createRadialGradient(f.x - camX, f.y - camY, 0, f.x - camX, f.y - camY, glowR * flicker);
        g.addColorStop(0, 'rgba(255, 150, 50, 0.20)');
        g.addColorStop(1, 'rgba(255, 150, 50, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x - camX, f.y - camY, glowR * flicker, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawWeather(ctx, world) {
    if (world.weather === 'rain') {
      ctx.strokeStyle = 'rgba(174, 194, 224, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const d of world.rainDrops) {
        const x = d.x * VIEW_W;
        const y = d.y * VIEW_H;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 6, y + d.len);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(20, 30, 60, 0.10)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else if (world.weather === 'fog') {
      const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
      g.addColorStop(0, 'rgba(210, 220, 210, 0)');
      g.addColorStop(1, 'rgba(210, 220, 210, 0.34)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else if (world.weather === 'wind') {
      ctx.fillStyle = 'rgba(122, 158, 74, 0.85)';
      for (const e of world.embers) {
        ctx.globalAlpha = 0.5;
        ctx.fillRect(e.x * VIEW_W, e.y * VIEW_H, 5, 2);
      }
      ctx.globalAlpha = 1;
    }
    // Drifting embers always ride the air, fireflies of the vale.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const e of world.embers) {
      const tw = 0.25 + 0.35 * Math.abs(Math.sin(e.phase + this.time));
      ctx.fillStyle = `rgba(255, 170, 80, ${tw})`;
      ctx.beginPath();
      ctx.arc(e.x * VIEW_W, e.y * VIEW_H, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawVignette(ctx, player) {
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (player.hurtFlash > 0) {
      ctx.fillStyle = `rgba(200, 30, 30, ${player.hurtFlash * 0.22})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (player.health < 30 && !player.dead) {
      const pulse = 0.10 + 0.06 * Math.sin(this.time * 4);
      ctx.fillStyle = `rgba(160, 10, 10, ${pulse})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
}
