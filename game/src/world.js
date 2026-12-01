// Verdant Vale's garden: the plots, the crops, the coins, the calendar.
// Everything the player does — till, plant, water, harvest, clear, buy,
// refill, end the day — goes through here, and the renderer only reads.

import {
  CAN, COMPOST, CROPS, CROP_IDS, DAY_LENGTH, DAYS_PER_SEASON, DAYS_PER_YEAR,
  DRY_RATE, GARDEN, MASTER_TARGET, PEST_CHANCE_PER_DAY, POND,
  QUESTS, SEASONS, START_COINS, START_SEEDS, WEATHER, WEED_CHANCE_PER_PLOT,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_TILL = 1;
export const EVENT_PLANT = 2;
export const EVENT_WATER = 4;
export const EVENT_HARVEST = 8;
export const EVENT_COIN = 16;
export const EVENT_ERROR = 32;
export const EVENT_DAY = 64;
export const EVENT_OVER = 128;
export const EVENT_QUEST = 256;
export const EVENT_WEED = 512;
export const EVENT_REFILL = 1024;

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  return Math.min(4, Math.floor(plot.growth * 5));
}

export function plotRect(bed, col) {
  return {
    x: GARDEN.x0 + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y0 + bed * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function createWorld(random) {
  const state = {
    plots: [],
    tool: 'hoe',
    seed: 'tomato',
    seeds: {},
    harvest: {},
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    questBonus: 0,
    score: 0,
    canWater: CAN.capacity,
    day: 1,
    dayTime: 0,
    weather: 'sunny',
    questIndex: 0,
    questProgress: 0,
    questDone: false,
    compostDay: 0,
    over: false,
    won: false,
    toasts: [],
    floats: [],
    particles: [],
    bees: [],
    clouds: [],
    rain: [],
    time: 0,
    actions: 0,
  };

  function rollWeather() {
    const r = random.next();
    if (r < WEATHER.sunny) return 'sunny';
    if (r < WEATHER.sunny + WEATHER.rainy) return 'rainy';
    return 'cloudy';
  }

  function toast(text, ms = 2600) {
    state.toasts.push({ text, t: ms / 1000 });
    if (state.toasts.length > 4) state.toasts.shift();
  }

  function floatText(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 1.4 });
  }

  function burst(x, y, color, n = 10) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x, y,
        vx: random.range(-50, 50), vy: random.range(-90, -20),
        life: random.range(0.5, 0.9), max: 0.9, color,
        size: random.range(2, 5),
      });
    }
  }

  function updateScore() {
    state.score = state.earned + state.harvested * 5 + state.questBonus;
  }

  function quest() {
    return QUESTS[state.questIndex % QUESTS.length];
  }

  function checkQuest(cropId) {
    const q = quest();
    if (state.questDone || cropId !== q.crop) return EVENT_NONE;
    state.questProgress += 1;
    if (state.questProgress >= q.count) {
      state.questDone = true;
      state.coins += q.bonus;
      state.earned += q.bonus;
      state.questBonus += q.bonus;
      updateScore();
      toast(`Quest complete: ${q.text}! +${q.bonus} coins`, 3600);
      return EVENT_QUEST;
    }
    return EVENT_NONE;
  }

  function reset() {
    state.plots = [];
    for (let bed = 0; bed < GARDEN.beds; bed += 1) {
      for (let col = 0; col < GARDEN.cols; col += 1) {
        state.plots.push({ bed, col, tilled: false, crop: null, growth: 0, water: 0, weed: false, pest: false });
      }
    }
    state.tool = 'hoe';
    state.seed = 'tomato';
    state.seeds = { ...START_SEEDS };
    state.harvest = {};
    for (const id of CROP_IDS) state.harvest[id] = 0;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.questBonus = 0;
    state.score = 0;
    state.canWater = CAN.capacity;
    state.day = 1;
    state.dayTime = 0;
    state.weather = rollWeather();
    state.questIndex = 0;
    state.questProgress = 0;
    state.questDone = false;
    state.compostDay = 0;
    state.over = false;
    state.won = false;
    state.toasts = [];
    state.floats = [];
    state.particles = [];
    state.time = 0;
    state.actions = 0;
    state.bees = [];
    for (let i = 0; i < 3; i += 1) {
      state.bees.push({ x: random.range(200, 1000), y: random.range(120, 300), ph: random.range(0, 6.28), sp: random.range(0.5, 0.9) });
    }
    state.clouds = [];
    for (let i = 0; i < 5; i += 1) {
      state.clouds.push({ x: random.range(0, 1280), y: random.range(30, 130), s: random.range(0.7, 1.4), v: random.range(6, 14) });
    }
    state.rain = [];
    for (let i = 0; i < 90; i += 1) {
      state.rain.push({ x: random.range(0, 1280), y: random.range(0, 720), v: random.range(420, 620) });
    }
    toast('Welcome to Verdant Vale! Till soil, plant, water, harvest.', 4200);
  }

  function plotAt(x, y) {
    for (let i = 0; i < state.plots.length; i += 1) {
      const p = state.plots[i];
      const r = plotRect(p.bed, p.col);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  function inRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function applyTool(index) {
    const plot = state.plots[index];
    const r = plotRect(plot.bed, plot.col);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    state.actions += 1;
    if (state.tool === 'hoe') {
      if (plot.tilled) return EVENT_ERROR;
      plot.tilled = true;
      plot.water = 0.25;
      burst(cx, cy, '#a9805a', 8);
      return EVENT_TILL;
    }
    if (state.tool === 'seed') {
      if (!plot.tilled) { toast('Till the soil first (Hoe, key 1).'); return EVENT_ERROR; }
      if (plot.crop) { toast('Something already grows here.'); return EVENT_ERROR; }
      if ((state.seeds[state.seed] ?? 0) <= 0) { toast(`No ${CROPS[state.seed].name} seeds left — buy more below.`); return EVENT_ERROR; }
      state.seeds[state.seed] -= 1;
      plot.crop = state.seed;
      plot.growth = 0;
      burst(cx, cy, CROPS[state.seed].sprout, 10);
      return EVENT_PLANT;
    }
    if (state.tool === 'can') {
      if (!plot.tilled) { toast('Nothing to water here — till first.'); return EVENT_ERROR; }
      if (state.canWater < CAN.perWater) { toast('The can is empty! Click the pond to refill (or press R).'); return EVENT_ERROR; }
      state.canWater -= CAN.perWater;
      plot.water = 1;
      for (let i = 0; i < 12; i += 1) {
        state.particles.push({
          x: cx + random.range(-30, 30), y: cy - 26,
          vx: random.range(-8, 8), vy: random.range(60, 120),
          life: random.range(0.3, 0.55), max: 0.55, color: '#7cc4f2', size: random.range(2, 4),
        });
      }
      return EVENT_WATER;
    }
    if (state.tool === 'hand') {
      if (!plot.crop) { toast('Nothing to harvest here.'); return EVENT_ERROR; }
      if (plot.growth < 1) {
        const pct = Math.floor(plot.growth * 100);
        toast(`${CROPS[plot.crop].name} is only ${pct}% grown — keep watering!`);
        return EVENT_ERROR;
      }
      const crop = CROPS[plot.crop];
      state.harvest[plot.crop] += 1;
      state.harvested += 1;
      state.coins += crop.sellPrice;
      state.earned += crop.sellPrice;
      updateScore();
      floatText(cx, cy - 10, `+${crop.sellPrice} coins`, '#f2c94c');
      burst(cx, cy, crop.fruit, 14);
      const id = plot.crop;
      plot.crop = null;
      plot.growth = 0;
      plot.water = 0.4;
      return EVENT_HARVEST | EVENT_COIN | checkQuest(id);
    }
    if (state.tool === 'shovel') {
      if (!plot.weed && !plot.pest) { toast('Nothing to clear here.'); return EVENT_ERROR; }
      plot.weed = false;
      plot.pest = false;
      burst(cx, cy, '#8a9a7a', 8);
      return EVENT_WEED;
    }
    return EVENT_NONE;
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.coins < crop.seedCost) {
      toast(`Not enough coins for ${crop.name} seeds (${crop.seedCost} coins).`);
      return EVENT_ERROR;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    state.seed = cropId;
    state.tool = 'seed';
    return EVENT_COIN;
  }

  function refillCan() {
    if (state.canWater >= CAN.capacity) return EVENT_NONE;
    state.canWater = CAN.capacity;
    toast('Watering can refilled at the pond.');
    return EVENT_REFILL;
  }

  function useCompost() {
    if (state.compostDay === state.day) {
      toast('The compost needs a day to brew again.');
      return EVENT_ERROR;
    }
    state.compostDay = state.day;
    let cleared = 0;
    for (const p of state.plots) if (p.weed) { p.weed = false; cleared += 1; }
    const gift = CROP_IDS[Math.floor(random.next() * CROP_IDS.length)];
    state.seeds[gift] = (state.seeds[gift] ?? 0) + 1;
    toast(cleared > 0
      ? `Compost cleared ${cleared} weed${cleared > 1 ? 's' : ''} and gave 1 ${CROPS[gift].name} seed!`
      : `The compost gave you 1 ${CROPS[gift].name} seed!`, 3400);
    return EVENT_WEED;
  }

  function endDay() {
    if (state.over) return EVENT_NONE;
    let events = EVENT_DAY;
    state.day += 1;
    state.dayTime = 0;
    if (state.day > DAYS_PER_YEAR) {
      state.over = true;
      state.won = state.earned >= MASTER_TARGET;
      return events | EVENT_OVER;
    }
    state.weather = rollWeather();
    if (state.weather === 'rainy') {
      for (const p of state.plots) if (p.tilled) p.water = 1;
      toast(`Day ${state.day}: rain waters every bed for free!`);
    } else {
      toast(`Day ${state.day} — ${SEASONS[seasonOf(state.day)].name}.`);
    }
    for (const p of state.plots) {
      if (p.tilled && !p.crop && random.next() < WEED_CHANCE_PER_PLOT) p.weed = true;
      if (p.crop && p.growth < 1 && random.next() < 0.04) p.weed = true;
    }
    if (random.next() < PEST_CHANCE_PER_DAY) {
      const grown = state.plots.filter((p) => p.crop && p.growth < 1);
      if (grown.length > 0) {
        const victim = grown[Math.floor(random.next() * grown.length)];
        victim.pest = true;
        toast(`Aphids on the ${CROPS[victim.crop].name}! Clear them with the shovel.`, 3600);
      }
    }
    if ((state.day - 1) % DAYS_PER_SEASON === 0 && state.day > 1) {
      if (!state.questDone) toast(`New season, new quest: ${quest().text}.`, 3600);
      state.questIndex += 1;
      state.questProgress = 0;
      state.questDone = false;
    }
    return events;
  }

  /** Advance the garden by dt seconds: drying, growing, drifting, dripping. */
  function step(dt) {
    state.time += dt;
    if (state.over) return EVENT_NONE;
    state.dayTime += dt;
    for (const p of state.plots) {
      if (p.water > 0) p.water = Math.max(0, p.water - DRY_RATE * dt);
      if (p.crop && p.growth < 1 && p.water > 0.05 && !p.weed) {
        // A wet plot grows a full life in its crop's daysToGrow days.
        const crop = CROPS[p.crop];
        p.growth = Math.min(1, p.growth + (dt / (DAY_LENGTH * crop.daysToGrow)) * (p.pest ? 0.45 : 1));
      }
    }
    for (const c of state.clouds) {
      c.x += c.v * dt;
      if (c.x > 1360) c.x = -160;
    }
    for (const b of state.bees) {
      b.ph += dt * b.sp;
      b.x += Math.cos(b.ph) * 26 * dt;
      b.y += Math.sin(b.ph * 1.7) * 18 * dt;
      if (b.x < 120) b.x = 120;
      if (b.x > 1160) b.x = 1160;
      if (b.y < 110) b.y = 110;
      if (b.y > 320) b.y = 320;
    }
    if (state.weather === 'rainy') {
      for (const d of state.rain) {
        d.y += d.v * dt;
        d.x -= 60 * dt;
        if (d.y > 720) { d.y = -10; d.x = random.range(0, 1280); }
      }
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.life -= dt;
      f.y -= 26 * dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
    for (let i = state.toasts.length - 1; i >= 0; i -= 1) {
      state.toasts[i].t -= dt;
      if (state.toasts[i].t <= 0) state.toasts.splice(i, 1);
    }
    if (state.dayTime >= DAY_LENGTH) return endDay();
    return EVENT_NONE;
  }

  /** Drift the scenery without advancing the day: clouds, bees, rain, sparkles.
   *  Used on the title and paused screens, where the garden should feel alive
   *  but no crop should grow and no day should pass. */
  function idle(dt) {
    state.time += dt;
    for (const c of state.clouds) {
      c.x += c.v * dt;
      if (c.x > 1360) c.x = -160;
    }
    for (const b of state.bees) {
      b.ph += dt * b.sp;
      b.x += Math.cos(b.ph) * 26 * dt;
      b.y += Math.sin(b.ph * 1.7) * 18 * dt;
      if (b.x < 120) b.x = 120;
      if (b.x > 1160) b.x = 1160;
      if (b.y < 110) b.y = 110;
      if (b.y > 320) b.y = 320;
    }
    if (state.weather === 'rainy') {
      for (const d of state.rain) {
        d.y += d.v * dt;
        d.x -= 60 * dt;
        if (d.y > 720) { d.y = -10; d.x = random.range(0, 1280); }
      }
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.life -= dt;
      f.y -= 26 * dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
  }

  reset();

  return {
    state,
    reset,
    step,
    idle,
    plotAt,
    inRect,
    applyTool,
    buySeed,
    refillCan,
    useCompost,
    endDay,
    quest,
    seasonOf: () => seasonOf(state.day),
    stageOf,
    plotRect,
    pond: POND,
    compost: COMPOST,
  };
}
