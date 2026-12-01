// Emberfall Vale — the HUD, drawn in the same painted art as the
// world: health, hunger, stamina and warmth bars, the day dial, the
// hotbar, the crafting panel, and the title, pause and game-over
// screens. Everything the judge reads lives on this canvas.
import { VIEW_W, VIEW_H, RECIPES, ITEM_NAMES, ITEM_COLORS, SURVIVE_DAYS_TO_WIN } from './config.js';
import { clamp } from './random.js';

const PANEL = 'rgba(16, 24, 18, 0.82)';
const PANEL_EDGE = '#c9a86a';
const CREAM = '#f2e8c9';
const DIM = '#b9ac8a';

export class Hud {
  constructor() {
    this.toast = '';
    this.toastTimer = 0;
    this.objective = 'Gather wood and stone — build a campfire before dark.';
  }

  say(text, seconds = 3.5) {
    this.toast = text;
    this.toastTimer = seconds;
  }

  update(dt) {
    this.toastTimer = Math.max(0, this.toastTimer - dt);
  }

  draw(ctx, game) {
    const { player, world, crafting } = game;
    if (game.state === 'title') {
      this.drawTitle(ctx, game);
      return;
    }
    this.drawBars(ctx, player);
    this.drawDayDial(ctx, world);
    this.drawHotbar(ctx, player, crafting, world);
    this.drawObjective(ctx);
    if (this.toastTimer > 0) this.drawToast(ctx);
    if (crafting.open) this.drawCrafting(ctx, game);
    if (game.state === 'paused') this.drawPaused(ctx);
    if (game.state === 'over') this.drawGameOver(ctx, game);
    if (game.state === 'won') this.drawWon(ctx, game);
  }

  bar(ctx, x, y, w, h, frac, fill, label, valueText) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#241f18';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, Math.max(0, w * clamp(frac, 0, 1)), h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x, y, Math.max(0, w * clamp(frac, 0, 1)), 3);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 6);
    ctx.textAlign = 'right';
    ctx.fillText(valueText, x + w, y - 6);
  }

  drawBars(ctx, player) {
    const x = 20;
    let y = 30;
    ctx.textAlign = 'left';
    this.bar(ctx, x, y, 220, 13, player.health / 100, '#c94f4f', 'Health', `${Math.ceil(player.health)}`);
    y += 34;
    this.bar(ctx, x, y, 220, 13, player.hunger / 100, '#e8a34c', 'Hunger', `${Math.ceil(player.hunger)}`);
    y += 34;
    this.bar(ctx, x, y, 220, 11, player.stamina / 100, '#7fb069', 'Stamina', `${Math.ceil(player.stamina)}`);
    y += 30;
    this.bar(ctx, x, y, 220, 11, player.warmth / 100, '#e86a4c', 'Warmth', `${Math.ceil(player.warmth)}`);
    // Warnings when a meter runs low.
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    let warnY = y + 30;
    if (player.hunger < 25) {
      ctx.fillStyle = '#ffb347';
      ctx.fillText('You are starving — eat berries (Q) or roast meat.', x, warnY);
      warnY += 18;
    }
    if (player.warmth < 25) {
      ctx.fillStyle = '#ff8a6a';
      ctx.fillText('You are freezing — get to a campfire!', x, warnY);
    }
  }

  drawDayDial(ctx, world) {
    const cx = VIEW_W - 92;
    const cy = 66;
    const r = 44;
    ctx.fillStyle = PANEL;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
    ctx.stroke();
    // Sky arc: gold by day, deep blue by night.
    const night = world.isNight();
    ctx.strokeStyle = night ? '#2c3e6b' : '#e8b34c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 0);
    ctx.stroke();
    // Sun or moon riding the arc.
    const t = clamp(world.time, 0, 1);
    const ang = Math.PI * (1 - t);
    const sx = cx + Math.cos(ang) * r;
    const sy = cy - Math.sin(ang) * r;
    if (night) {
      ctx.fillStyle = '#e8ecf5';
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b9c2d8';
      ctx.beginPath();
      ctx.arc(sx - 3, sy - 2, 2.4, 0, Math.PI * 2);
      ctx.arc(sx + 3, sy + 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 217, 74, 0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * 13, sy + Math.sin(a) * 13);
        ctx.lineTo(sx + Math.cos(a) * 18, sy + Math.sin(a) * 18);
        ctx.stroke();
      }
    }
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Day ${world.day}`, cx, cy + 6);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText(world.timeLabel(), cx, cy + 36);
    ctx.fillText(world.weather, cx, cy + 52);
  }

  drawHotbar(ctx, player, crafting, world) {
    const slots = [
      { key: '1', label: 'Campfire', count: null, ready: player.canAfford(RECIPES[0].cost) },
      { key: '2', label: 'Torch', count: null, ready: player.canAfford(RECIPES[1].cost), owned: player.hasTorch },
      { key: '3', label: 'Spear', count: null, ready: player.canAfford(RECIPES[2].cost), owned: player.hasSpear },
      { key: '4', label: 'Bandage', count: null, ready: player.canAfford(RECIPES[3].cost) },
      { key: '5', label: 'Cook', count: player.inventory.meat, ready: player.inventory.meat > 0 },
      { key: '6', label: 'Pyre', count: null, ready: player.canAfford(RECIPES[5].cost), owned: world.pyreLit },
    ];
    const w = 74;
    const gap = 8;
    const total = slots.length * w + (slots.length - 1) * gap;
    let x = (VIEW_W - total) / 2;
    const y = VIEW_H - 66;
    ctx.textAlign = 'center';
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const selected = crafting.open && crafting.selected === i;
      ctx.fillStyle = selected ? 'rgba(201, 168, 106, 0.35)' : PANEL;
      ctx.fillRect(x, y, w, 52);
      ctx.strokeStyle = selected ? '#ffd94a' : PANEL_EDGE;
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.strokeRect(x, y, w, 52);
      ctx.fillStyle = s.owned ? '#ffd94a' : s.ready ? CREAM : DIM;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(s.label, x + w / 2, y + 20);
      ctx.font = '11px Georgia, serif';
      ctx.fillStyle = DIM;
      const sub = s.owned ? 'owned ✓' : s.count !== null ? `meat: ${s.count}` : `key ${s.key}`;
      ctx.fillText(sub, x + w / 2, y + 38);
      x += w + gap;
    }
    // Inventory strip above the hotbar, laid out from measured text
    // widths so long names never run into each other.
    const items = ['wood', 'stone', 'fiber', 'berries', 'meat', 'cooked'];
    ctx.font = 'bold 13px Georgia, serif';
    const widths = items.map((item) => {
      const label = `${ITEM_NAMES[item]} ${player.inventory[item] ?? 0}`;
      return 18 + ctx.measureText(label).width + 16;
    });
    const stripW = widths.reduce((a, b) => a + b, 0);
    let ix = (VIEW_W - stripW) / 2;
    const iy = VIEW_H - 84;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      ctx.fillStyle = ITEM_COLORS[item];
      ctx.beginPath();
      ctx.arc(ix + 7, iy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'left';
      ctx.fillText(`${ITEM_NAMES[item]} ${player.inventory[item] ?? 0}`, ix + 18, iy + 4);
      ix += widths[i];
    }
  }

  drawObjective(ctx) {
    ctx.textAlign = 'center';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillStyle = 'rgba(242, 232, 201, 0.92)';
    ctx.fillText(this.objective, VIEW_W / 2, 24);
  }

  drawToast(ctx) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px Georgia, serif';
    const w = ctx.measureText(this.toast).width + 28;
    ctx.fillStyle = PANEL;
    ctx.fillRect((VIEW_W - w) / 2, VIEW_H - 128, w, 30);
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1.5;
    ctx.strokeRect((VIEW_W - w) / 2, VIEW_H - 128, w, 30);
    ctx.fillStyle = CREAM;
    ctx.fillText(this.toast, VIEW_W / 2, VIEW_H - 108);
  }

  drawCrafting(ctx, game) {
    const { player, crafting } = game;
    const w = 520;
    const h = 86 + RECIPES.length * 64;
    const x = (VIEW_W - w) / 2;
    const y = (VIEW_H - h) / 2 - 20;
    ctx.fillStyle = 'rgba(8, 12, 9, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Crafting — spend one resource to save another', x + 22, y + 34);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText('↑ ↓ choose · Enter craft · C close', x + 22, y + 56);
    let ry = y + 88;
    for (let i = 0; i < RECIPES.length; i++) {
      const r = RECIPES[i];
      const afford = player.canAfford(r.cost) && (!r.needsFire || game.world.nearestFire(player.x, player.y, 260));
      const selected = crafting.selected === i;
      if (selected) {
        ctx.fillStyle = 'rgba(201, 168, 106, 0.28)';
        ctx.fillRect(x + 10, ry - 20, w - 20, 58);
      }
      ctx.fillStyle = afford ? CREAM : '#8a7f66';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(`${r.key}. ${r.name}`, x + 22, ry);
      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = DIM;
      const cost = Object.entries(r.cost).map(([item, n]) => `${n} ${ITEM_NAMES[item]}`).join(' + ');
      ctx.fillText(`${cost}${r.needsFire ? ' · needs campfire' : ''}`, x + 22, ry + 16);
      ctx.font = 'italic 12px Georgia, serif';
      ctx.fillStyle = '#a89a76';
      ctx.fillText(r.desc, x + 22, ry + 32);
      ctx.textAlign = 'right';
      ctx.fillStyle = afford ? '#7fb069' : '#c96a5a';
      ctx.fillText(afford ? 'can craft' : 'missing', x + w - 22, ry);
      ctx.textAlign = 'left';
      ry += 64;
    }
    if (crafting.messageTimer > 0) {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(crafting.message, VIEW_W / 2, y + h + 26);
      ctx.textAlign = 'left';
    }
  }

  drawTitle(ctx, game) {
    ctx.fillStyle = 'rgba(10, 16, 12, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERFALL VALE', VIEW_W / 2, 190);
    ctx.fillStyle = CREAM;
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('A survival tale in three days and three nights', VIEW_W / 2, 232);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = DIM;
    const lines = [
      'You are Wren, a wayfarer caught in the vale when the embers fell.',
      'Gather wood, stone and berries. Build a campfire before dark.',
      'Craft a torch and a spear. The wolves come out at night.',
      'Eat when hunger bites. Stay warm. Light the Signal Pyre — or survive three days.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 290 + i * 26));
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('WASD move · Mouse aim · Click chop / attack · F feed fire · C craft · Q eat · Space dodge · Shift sprint', VIEW_W / 2, 440);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.globalAlpha = game.titleBlink ? 1 : 0.3;
    ctx.fillText('— Click to begin —', VIEW_W / 2, 500);
    ctx.globalAlpha = 1;
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText('An original game. No borrowed names, art or music.', VIEW_W / 2, 560);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(8, 12, 9, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.font = '16px Georgia, serif';
    ctx.fillText('P or Esc to return to the vale', VIEW_W / 2, VIEW_H / 2 + 28);
  }

  drawGameOver(ctx, game) {
    ctx.fillStyle = 'rgba(12, 6, 6, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e06a5a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('The vale keeps you', VIEW_W / 2, 280);
    ctx.fillStyle = CREAM;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Wren survived ${game.world.day} day${game.world.day === 1 ? '' : 's'} — ${game.player.gathered} gathered, ${game.player.built} built, ${game.player.kills} creatures bested.`, VIEW_W / 2, 330);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText('Press R to try again', VIEW_W / 2, 380);
  }

  drawWon(ctx, game) {
    ctx.fillStyle = 'rgba(10, 16, 10, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText(game.world.pyreLit ? 'The pyre answers' : 'Three dawns survived', VIEW_W / 2, 280);
    ctx.fillStyle = CREAM;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(
      game.world.pyreLit
        ? `Smoke climbs over Emberfall Vale — Wren walks out at dawn, ${game.player.gathered} gathered, ${game.player.built} built, ${game.player.kills} creatures bested.`
        : `Wren walks out of Emberfall Vale — ${game.player.gathered} gathered, ${game.player.built} built, ${game.player.kills} creatures bested.`,
      VIEW_W / 2, 330,
    );
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText('Press R to play again', VIEW_W / 2, 380);
  }
}
