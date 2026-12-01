// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (till beds, plant a spread of crops, keep
// them watered, harvest what is ready), so the frame is what a real game
// looks like and the same seed always gives the same frame.
import { CROP_IDS, DAY_LENGTH, DAYS_PER_YEAR, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The autopilot's turn: till, plant a spread, water everything, harvest. */
function autopilotStep(world, opts = {}) {
  const s = world.state;
  for (let i = 0; i < s.plots.length; i += 1) {
    const p = s.plots[i];
    if (!p.tilled) {
      s.tool = 'hoe';
      world.applyTool(i);
      continue;
    }
    if (p.weed || p.pest) {
      s.tool = 'shovel';
      world.applyTool(i);
      continue;
    }
    if (p.crop && p.growth >= 1 && opts.harvest !== false) {
      s.tool = 'hand';
      world.applyTool(i);
      continue;
    }
    if (!p.crop) {
      const crop = CROP_IDS[(p.bed * 2 + p.col) % CROP_IDS.length];
      if ((s.seeds[crop] ?? 0) <= 0) world.buySeed(crop);
      if ((s.seeds[crop] ?? 0) > 0) {
        s.seed = crop;
        s.tool = 'seed';
        world.applyTool(i);
      }
      continue;
    }
    if (p.crop && p.water < 0.5) {
      if (s.canWater < 1) world.refillCan();
      s.tool = 'can';
      world.applyTool(i);
    }
  }
}

function runDays(world, days, opts = {}) {
  for (let d = 0; d < days; d += 1) {
    autopilotStep(world, opts);
    const steps = Math.ceil(DAY_LENGTH / STEP);
    for (let i = 0; i < steps; i += 1) {
      if (world.step(STEP) & EVENT_OVER) return;
      if (i % 600 === 0) autopilotStep(world, opts);
    }
    autopilotStep(world, opts);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Names: start, play, harvest, end.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runDays(world, 2);
    world.state.tool = 'can';
    world.state.seed = 'tomato';
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'harvest') {
    // No harvesting during these days, so the frame shows beds full of
    // ripe, glowing READY crops with the hand tool out.
    runDays(world, 3, { harvest: false });
    autopilotStep(world, { harvest: false });
    world.state.tool = 'hand';
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    runDays(world, DAYS_PER_YEAR);
    // Floating-point drift can leave the last day a hair short of ending, so
    // keep stepping (bounded) until the year really closes.
    for (let i = 0; i < Math.ceil(DAY_LENGTH / STEP) && !world.state.over; i += 1) {
      if (world.step(STEP) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // start: a garden already half-grown, behind the title card — still day 1.
  autopilotStep(world);
  for (let i = 0; i < Math.ceil((DAY_LENGTH * 0.6) / STEP); i += 1) world.step(STEP);
  autopilotStep(world);
  return { screen: SCREEN_TITLE, best: 0 };
}
