// Emberfall Vale — screenshot scenes. Each scene rebuilds the vale
// from the fixed seed, puts Wren, the fires, the wolves and the weather
// exactly where the shot needs them, and raises __shotReady once the
// frame is drawn. Real renders of the game's own code, staged, never
// edited: the camera, HUD and light are the game's, as played.
import { WORLD_W, WORLD_H } from './config.js';

export const SCENES = {
  'signal-pyre': 'Dusk, day three: the Signal Pyre burns tall while wolves wait at the edge of its light.',
  'night-wolves': 'Night: wolves close in on the campfire light while Wren holds a torch.',
  'crafting': 'Dusk: the crafting panel open, camp built, stores laid out for the night.',
  'storm-hunt': 'Rain, day two: Wren spears a wolf while a rabbit breaks for cover.',
};

function placeNearPlayer(world, player, dx, dy) {
  return { x: player.x + dx, y: player.y + dy };
}

export function stageScene(game, name) {
  const { world, player, creatures, crafting, hud, audio } = game;
  audio.muted = true;
  const cx = WORLD_W * 0.5;
  const cy = WORLD_H * 0.55;
  player.x = cx;
  player.y = cy;
  player.health = 100;
  player.hunger = 80;
  player.stamina = 100;
  player.warmth = 100;
  player.dead = false;
  creatures.list = creatures.list.filter((c) => c.kind === 'rabbit');
  world.fires = [];
  crafting.close();

  if (name === 'signal-pyre') {
    world.time = 0.56;
    world.day = 3;
    world.weather = 'clear';
    player.inventory = { wood: 0, stone: 0, fiber: 1, berries: 2, meat: 0, cooked: 1 };
    player.gathered = 41;
    player.built = 2;
    player.kills = 3;
    // The pyre itself, tall and lit, with a small campfire beside it.
    const pyre = world.addPyre(cx + 130, cy - 20);
    const fire = world.addCampfire(cx - 150, cy + 80);
    fire.fuel = 70;
    // Two wolves at the edge of the pyre light, held back by it.
    const spots = [[cx + 280, cy - 110], [cx - 290, cy - 60]];
    for (const [wx, wy] of spots) {
      creatures.spawnWolf(player);
      const w = creatures.list[creatures.list.length - 1];
      w.x = wx;
      w.y = wy;
      w.angle = Math.atan2(cy - wy, cx - wx);
    }
    player.aimAngle = Math.atan2(-20, 130);
    hud.objective = 'Day 3 — the Signal Pyre burns. Dawn brings the way out.';
    hud.say('The pyre is lit. Hold the light until dawn.', 6);
  } else if (name === 'night-wolves') {
    world.time = 0.78;
    world.day = 1;
    world.weather = 'clear';
    player.inventory = { wood: 3, stone: 2, fiber: 2, berries: 2, meat: 1, cooked: 0 };
    player.health = 72;
    player.hunger = 54;
    player.warmth = 61;
    player.hasTorch = true;
    player.torchFuel = 180;
    player.hasSpear = true;
    const fire = world.addCampfire(cx - 40, cy + 90);
    fire.fuel = 80;
    // Three wolves closing from the dark, one already at the fire's edge.
    const spots = [[cx + 240, cy - 90], [cx - 260, cy - 60], [cx + 120, cy + 210]];
    for (const [wx, wy] of spots) {
      creatures.spawnWolf(player);
      const w = creatures.list[creatures.list.length - 1];
      w.x = wx;
      w.y = wy;
      w.angle = Math.atan2(cy - wy, cx - wx);
    }
    player.aimAngle = Math.atan2(-90, 240);
    hud.objective = 'Night is here — stay in the firelight. Wolves hunt in the dark.';
    hud.say('Wolves! The campfire holds them at the edge of the light.', 6);
  } else if (name === 'crafting') {
    world.time = 0.56;
    world.day = 1;
    world.weather = 'clear';
    player.inventory = { wood: 9, stone: 6, fiber: 4, berries: 6, meat: 2, cooked: 0 };
    player.hasTorch = false;
    player.hasSpear = false;
    const fire = world.addCampfire(cx + 170, cy + 40);
    fire.fuel = 95;
    player.built = 1;
    player.gathered = 19;
    crafting.open = true;
    crafting.selected = 0;
    hud.objective = 'Dusk — craft what the night will demand, then stay warm.';
    hud.say('Campfire built. Choose what to craft before dark.', 6);
  } else if (name === 'storm-hunt') {
    world.time = 0.3;
    world.day = 2;
    world.weather = 'rain';
    player.inventory = { wood: 4, stone: 3, fiber: 2, berries: 1, meat: 1, cooked: 1 };
    player.hasSpear = true;
    player.hasTorch = false;
    player.health = 88;
    player.hunger = 63;
    player.kills = 2;
    player.gathered = 27;
    const fire = world.addCampfire(cx - 180, cy + 110);
    fire.fuel = 60;
    creatures.spawnWolf(player);
    const w = creatures.list[creatures.list.length - 1];
    w.x = cx + 150;
    w.y = cy - 70;
    w.health = 18;
    w.angle = Math.atan2(cy - w.y, cx - w.x);
    player.aimAngle = Math.atan2(w.y - cy, w.x - cx);
    player.swingTimer = 0.2;
    player.swingDuration = 0.42;
    player.swingDidHit = true;
    const rabbit = creatures.list.find((c) => c.kind === 'rabbit');
    if (rabbit) {
      rabbit.x = cx - 120;
      rabbit.y = cy - 130;
      rabbit.state = 'flee';
    }
    hud.objective = 'Day 2 — rain. Hunt, gather, and keep the fire fed.';
    hud.say('Spear out — the wolf is wounded. One clean hit ends it.', 6);
  } else {
    return false;
  }

  // Settle the camera on Wren and render one frame before the shot.
  // Keep the day counter in step so no dawn toast overwrites the scene's.
  game.lastDay = world.day;
  game.renderer.updateCamera(player, 1);
  game.renderer.render(game, 0.016);
  game.hud.draw(game.renderer.ctx, game);
  window.__shotReady = true;
  return true;
}
