// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the weather, weeds and pests. ?shot=start|play|harvest|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, CAN, CROP_IDS, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_COIN, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT,
  EVENT_QUEST, EVENT_REFILL, EVENT_TILL, EVENT_WATER, EVENT_WEED, createWorld,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_REFILL,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** The seed-shop strip and tool panel are drawn regions; a click there buys or selects. */
function shopClick(worldState, x, y) {
  if (y >= 626 && y <= 698) {
    for (let i = 0; i < CROP_IDS.length; i += 1) {
      const bx = 24 + i * 140;
      if (x >= bx && x <= bx + 130) return { kind: 'buy', crop: CROP_IDS[i] };
    }
  }
  if (x >= 18 && x <= 106 && y >= 154 && y <= 154 + 5 * 58) {
    const tools = ['hoe', 'seed', 'can', 'hand', 'shovel'];
    const idx = Math.floor((y - 154) / 58);
    if (idx >= 0 && idx < tools.length) return { kind: 'tool', tool: tools[idx] };
  }
  return null;
}

function playSound(events) {
  if (events & EVENT_TILL) audio.till();
  if (events & EVENT_PLANT) audio.plant();
  if (events & EVENT_WATER) audio.water();
  if (events & EVENT_HARVEST) audio.harvest();
  if (events & EVENT_COIN) audio.coin();
  if (events & EVENT_ERROR) audio.error();
  if (events & EVENT_DAY) audio.dawn();
  if (events & EVENT_QUEST) audio.quest();
  if (events & EVENT_WEED) audio.weed();
  if (events & EVENT_REFILL) audio.coin();
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Toasts the autopilot raised while staging would sit over the garden in
  // the frame; the shot is the garden, not its notifications.
  world.state.toasts = [];
  // The gardener stands on the clear grass by the pond, can in hand.
  const shotMouse = { x: 920, y: 480, down: false };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, shotMouse, false, world.quest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const s = world.state;
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Till the soil, plant seeds, water them, harvest.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(world.state.won
      ? `Master Gardener! Score ${world.state.score}.`
      : `The year is done. Score ${world.state.score}. Best ${best}.`);
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) { startGame(); return; }
    if (screen === SCREEN_OVER) { startGame(); return; }
    if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; return; }
    const shop = shopClick(s, click.x, click.y);
    if (shop) {
      if (shop.kind === 'buy') playSound(world.buySeed(shop.crop));
      else s.tool = shop.tool;
      return;
    }
    if (world.inRect(click.x, click.y, world.pond)) { playSound(world.refillCan()); return; }
    if (world.inRect(click.x, click.y, world.compost)) { playSound(world.useCompost()); return; }
    const plot = world.plotAt(click.x, click.y);
    if (plot >= 0) playSound(world.applyTool(plot));
  }

  function handleKeys(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_REFILL && screen === SCREEN_OVER) { startGame(); return; }
    if (actions & ACTION_REFILL && screen === SCREEN_PLAY) playSound(world.refillCan());
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      const events = world.endDay();
      playSound(events);
      if (events & EVENT_OVER) endGame();
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (screen !== SCREEN_PLAY) return;
    const pressed = new Set(input.takePressed());
    const toolKeys = { Digit1: 'hoe', Digit2: 'seed', Digit3: 'can', Digit4: 'hand', Digit5: 'shovel' };
    for (const [code, tool] of Object.entries(toolKeys)) {
      if (pressed.has(code)) s.tool = tool;
    }
    const seedKeys = ['Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];
    seedKeys.forEach((code, i) => {
      if (pressed.has(code)) {
        s.seed = CROP_IDS[i];
        s.tool = 'seed';
      }
    });
    if (pressed.has('KeyH')) s.tool = 'hoe';
    if (pressed.has('KeyC')) s.tool = 'can';
    if (pressed.has('KeyV')) s.tool = 'hand';
    if (pressed.has('KeyX')) s.tool = 'shovel';
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP);
    playSound(events);
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys(input.takeActions());
    handleClick();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // The title and pause screens stay alive — clouds, bees, rain — without
      // growing a crop or passing a day.
      world.idle(Math.min((now - last) / 1000, MAX_FRAME));
    }
    const mouse = input.mouse();
    s.mouse = mouse;
    renderer.draw(s, screen, best, mouse, audio.muted, world.quest());
  }

  // Leaving the tab pauses a running game rather than letting crops dry unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Verdant Vale. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// A testing hook for the maker's own play-tests: the live world, nothing more.
window.__game = { world, FIELD, CAN, CROP_IDS };
