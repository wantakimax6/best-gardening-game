// Verdant Vale's painter: everything on screen is drawn on one canvas —
// sky, hills, beds, crops at five growth stages, the gardener with her
// watering can, the pond, the shop, the calendar and every screen.

import {
  CAN, COMPOST, CROPS, CROP_IDS, DAY_LENGTH, DAYS_PER_YEAR, FIELD, GARDEN,
  MASTER_TARGET, PALETTE, POND, SEASONS, TOOLS,
} from './config.js';
import { plotRect, seasonOf, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOOL_ORDER = ['hoe', 'seed', 'can', 'hand', 'shovel'];
const TOOL_ICON = { hoe: '⛏', seed: '🌱', can: '🚿', hand: '✋', shovel: '🪏' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ellipse(ctx, x, y, 42 * s, 20 * s);
  ellipse(ctx, x - 30 * s, y + 6 * s, 28 * s, 15 * s);
  ellipse(ctx, x + 32 * s, y + 6 * s, 30 * s, 16 * s);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawSky(state) {
    const season = SEASONS[seasonOf(state.day)];
    const g = ctx.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, season.skyTop);
    g.addColorStop(1, season.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, 420);
    // Sun with soft halo, drifting with the day.
    const sunX = 150 + (state.dayTime / DAY_LENGTH) * 980;
    const sunY = 86 - Math.sin((state.dayTime / DAY_LENGTH) * Math.PI) * 34;
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 70);
    halo.addColorStop(0, 'rgba(255, 236, 160, 0.9)');
    halo.addColorStop(1, 'rgba(255, 236, 160, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 70, sunY - 70, 140, 140);
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, sunX, sunY, 30, 30);
    for (const c of state.clouds) cloud(ctx, c.x, c.y, c.s, 'rgba(255,255,255,0.85)');
    // Rolling hills and a fence behind the garden.
    ctx.fillStyle = season.ground;
    ctx.beginPath();
    ctx.moveTo(0, 400);
    ctx.quadraticCurveTo(320, 330, 640, 392);
    ctx.quadraticCurveTo(960, 440, 1280, 372);
    ctx.lineTo(1280, 560);
    ctx.lineTo(0, 560);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d4128';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 168);
    ctx.lineTo(1280, 168);
    ctx.moveTo(0, 184);
    ctx.lineTo(1280, 184);
    ctx.stroke();
    ctx.fillStyle = '#7a5233';
    for (let x = 40; x < 1280; x += 110) ctx.fillRect(x, 148, 10, 52);
    if (state.weather === 'rainy') {
      ctx.strokeStyle = 'rgba(174, 214, 241, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const d of state.rain) {
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 6, d.y + 16);
      }
      ctx.stroke();
    }
  }

  function drawPondAndCompost(state) {
    // Pond: the watering can's refill, bottom right.
    ctx.fillStyle = '#4a7a3f';
    ellipse(ctx, POND.x + POND.w / 2, POND.y + POND.h / 2 + 6, POND.w / 2 + 8, POND.h / 2 + 6);
    ctx.fillStyle = '#6fc3ef';
    ellipse(ctx, POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2, POND.h / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ellipse(ctx, POND.x + 52, POND.y + 30, 34, 8);
    ellipse(ctx, POND.x + 108, POND.y + 58, 26, 6);
    ctx.fillStyle = '#2e6ea8';
    ctx.font = 'bold 15px ' + '"Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POND — click to refill can', POND.x + POND.w / 2, POND.y + POND.h + 20);
    // Compost corner.
    ctx.fillStyle = '#6d4c2f';
    roundRect(ctx, COMPOST.x, COMPOST.y, COMPOST.w, COMPOST.h, 10);
    ctx.fill();
    ctx.fillStyle = '#8a6242';
    ctx.beginPath();
    ctx.moveTo(COMPOST.x + 12, COMPOST.y + 18);
    ctx.quadraticCurveTo(COMPOST.x + 84, COMPOST.y - 6, COMPOST.x + 156, COMPOST.y + 18);
    ctx.lineTo(COMPOST.x + 156, COMPOST.y + 34);
    ctx.lineTo(COMPOST.x + 12, COMPOST.y + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7bc96f';
    leaf(ctx, COMPOST.x + 60, COMPOST.y + 26, 22, -0.5, '#7bc96f');
    leaf(ctx, COMPOST.x + 100, COMPOST.y + 24, 22, 0.4, '#5da24e');
    ctx.fillStyle = '#f4f1e4';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillText('COMPOST', COMPOST.x + COMPOST.w / 2, COMPOST.y + 20);
    ctx.fillStyle = '#33502a';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.fillText('click: clear weeds + 1 seed/day', COMPOST.x + COMPOST.w / 2, COMPOST.y + COMPOST.h + 18);
  }

  function drawCrop(plot, r) {
    const crop = CROPS[plot.crop];
    const cx = r.x + r.w / 2;
    const base = r.y + r.h - 8;
    const stage = stageOf(plot);
    const t = plot.growth;
    const sway = Math.sin(plot.col * 1.3 + plot.bed * 2.1 + t * 9) * 1.5;
    if (stage === 0) {
      ctx.strokeStyle = crop.sprout;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.lineTo(cx, base - 10);
      ctx.stroke();
      leaf(ctx, cx, base - 10, 12, -0.7, crop.sprout);
      leaf(ctx, cx, base - 10, 12, 0.7, crop.sprout);
      return;
    }
    const h = crop.height * (0.35 + 0.65 * Math.min(1, t * 1.4));
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = stage >= 3 ? 5 : 4;
    if (plot.crop === 'sunflower' || plot.crop === 'corn') {
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + sway, base - h / 2, cx + sway * 1.4, base - h);
      ctx.stroke();
      leaf(ctx, cx, base - h * 0.45, 26, -0.8, crop.leaf);
      leaf(ctx, cx, base - h * 0.6, 26, 0.8, crop.leaf);
      if (plot.crop === 'sunflower') {
        const hx = cx + sway * 1.4;
        const hy = base - h;
        ctx.fillStyle = '#f7c948';
        for (let i = 0; i < 10; i += 1) {
          const a = (i / 10) * Math.PI * 2;
          ellipse(ctx, hx + Math.cos(a) * 15, hy + Math.sin(a) * 15, 8, 5);
        }
        ctx.fillStyle = stage >= 4 ? '#6b4423' : '#8a6d3b';
        ellipse(ctx, hx, hy, 12, 12);
      } else {
        const cobX = cx + sway;
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, cobX, base - h * 0.55, 9, 16);
        ctx.fillStyle = '#fff3b0';
        ellipse(ctx, cobX, base - h * 0.55, 5, 12);
      }
      return;
    }
    if (plot.crop === 'pumpkin') {
      leaf(ctx, cx - 8, base - 8, 30, -0.4, crop.leaf);
      leaf(ctx, cx + 10, base - 10, 30, 0.5, crop.leaf);
      leaf(ctx, cx, base - 16, 26, -1.2, crop.leaf);
      if (stage >= 3) {
        const pr = stage >= 4 ? 20 : 11;
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, cx + 12, base - pr + 2, pr, pr * 0.85);
        ctx.strokeStyle = '#c85f0e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + 12, base - pr * 2 + 4);
        ctx.lineTo(cx + 12, base + 2);
        ctx.stroke();
      }
      return;
    }
    // Bushy crops: carrot, strawberry, tomato.
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 6, base - h * 0.6, cx - 2 + sway, base - h);
    ctx.stroke();
    leaf(ctx, cx, base - h * 0.35, 24, -0.9, crop.leaf);
    leaf(ctx, cx, base - h * 0.55, 24, 0.9, crop.leaf);
    leaf(ctx, cx, base - h * 0.75, 20, -0.3, crop.leaf);
    if (stage >= 3) {
      const fruitY = base - h * (stage >= 4 ? 0.55 : 0.8);
      ctx.fillStyle = crop.fruit;
      if (plot.crop === 'carrot') {
        ctx.beginPath();
        ctx.moveTo(cx - 7, base - 4);
        ctx.lineTo(cx + 7, base - 4);
        ctx.lineTo(cx, base + 8);
        ctx.closePath();
        ctx.fill();
      } else if (plot.crop === 'strawberry') {
        ellipse(ctx, cx - 10, fruitY, 6, 7);
        ellipse(ctx, cx + 9, fruitY + 4, 6, 7);
        ellipse(ctx, cx, fruitY + 10, 6, 7);
      } else {
        ellipse(ctx, cx - 11, fruitY, 8, 8);
        ellipse(ctx, cx + 10, fruitY + 3, 8, 8);
        ellipse(ctx, cx, fruitY - 8, 8, 8);
      }
      if (stage >= 4) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ellipse(ctx, cx - 13, fruitY - 3, 2, 2);
        ellipse(ctx, cx + 8, fruitY, 2, 2);
      }
    }
  }

  function drawBeds(state, mouse) {
    for (let bed = 0; bed < GARDEN.beds; bed += 1) {
      const first = plotRect(bed, 0);
      const last = plotRect(bed, GARDEN.cols - 1);
      ctx.fillStyle = PALETTE.bedWood;
      roundRect(ctx, first.x - 10, first.y - 10, last.x + last.w - first.x + 20, GARDEN.plotH + 20, 12);
      ctx.fill();
      ctx.fillStyle = '#8a6242';
      ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`BED ${bed + 1}`, last.x + last.w + 16, first.y + GARDEN.plotH / 2 + 5);
    }
    for (const plot of state.plots) {
      const r = plotRect(plot.bed, plot.col);
      const wet = plot.water > 0.35;
      ctx.fillStyle = plot.tilled ? (wet ? PALETTE.soilWet : PALETTE.soilTilled) : PALETTE.soilDry;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      if (plot.tilled) {
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 2;
        for (let i = 1; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(r.x + 8, r.y + (r.h / 3) * i);
          ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * i);
          ctx.stroke();
        }
      }
      if (plot.water > 0.05 && plot.tilled) {
        ctx.fillStyle = `rgba(95, 178, 232, ${0.25 + plot.water * 0.3})`;
        roundRect(ctx, r.x + 4, r.y + r.h - 12, r.w - 8, 7, 3);
        ctx.fill();
      }
      if (plot.crop) drawCrop(plot, r);
      if (plot.weed) {
        ctx.strokeStyle = '#2f5d23';
        ctx.lineWidth = 3;
        const wx = r.x + 14;
        const wy = r.y + r.h - 10;
        for (const [dx, lean] of [[0, -0.5], [8, 0], [16, 0.5]]) {
          ctx.beginPath();
          ctx.moveTo(wx + dx, wy);
          ctx.quadraticCurveTo(wx + dx + lean * 10, wy - 14, wx + dx + lean * 16, wy - 22);
          ctx.stroke();
        }
      }
      if (plot.pest) {
        ctx.fillStyle = '#3a2b1f';
        ellipse(ctx, r.x + r.w - 16, r.y + 14, 4, 3);
        ellipse(ctx, r.x + r.w - 26, r.y + 20, 4, 3);
        ctx.fillStyle = '#e5534b';
        ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', r.x + r.w - 12, r.y + 34);
      }
      if (plot.crop && plot.growth >= 1) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 4 + plot.col);
        ctx.strokeStyle = `rgba(242, 201, 76, ${0.5 + pulse * 0.5})`;
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 7);
        ctx.stroke();
        ctx.fillStyle = '#f2c94c';
        ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('READY!', r.x + r.w / 2, r.y + 14);
      }
      const hovered = mouse && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
      if (hovered) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2;
        roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 7);
        ctx.stroke();
      }
    }
  }

  function drawGardener(state, mouse) {
    if (!mouse) return;
    const gx = Math.max(150, Math.min(1000, mouse.x));
    const gy = 540;
    const canSelected = state.tool === 'can';
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, gx, gy + 34, 34, 8);
    // Legs, dress, arms.
    ctx.fillStyle = '#5b4636';
    ctx.fillRect(gx - 12, gy + 8, 9, 24);
    ctx.fillRect(gx + 3, gy + 8, 9, 24);
    ctx.fillStyle = '#3f7d3a';
    ctx.beginPath();
    ctx.moveTo(gx - 16, gy + 12);
    ctx.lineTo(gx + 16, gy + 12);
    ctx.lineTo(gx + 10, gy - 14);
    ctx.lineTo(gx - 10, gy - 14);
    ctx.closePath();
    ctx.fill();
    // Head, hair, straw hat.
    ctx.fillStyle = '#f2c9a0';
    ellipse(ctx, gx, gy - 22, 11, 12);
    ctx.fillStyle = '#6b4423';
    ellipse(ctx, gx, gy - 30, 11, 5);
    ctx.fillStyle = '#e8c96a';
    ellipse(ctx, gx, gy - 30, 20, 6);
    ctx.fillStyle = '#e8c96a';
    ctx.fillRect(gx - 6, gy - 42, 12, 12);
    // Arm + tool in hand.
    ctx.strokeStyle = '#f2c9a0';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gx + 8, gy - 8);
    ctx.lineTo(gx + 26, gy + 2);
    ctx.stroke();
    if (canSelected) {
      ctx.fillStyle = '#5fb2e8';
      roundRect(ctx, gx + 22, gy - 6, 30, 20, 6);
      ctx.fill();
      ctx.strokeStyle = '#3a7ca8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx + 52, gy + 2);
      ctx.lineTo(gx + 66, gy + 12);
      ctx.stroke();
      ctx.fillStyle = '#3a7ca8';
      ellipse(ctx, gx + 68, gy + 13, 6, 4);
      if (mouse.down) {
        ctx.fillStyle = 'rgba(124, 196, 242, 0.9)';
        for (let i = 0; i < 5; i += 1) ellipse(ctx, gx + 66 + i * 3, gy + 22 + i * 9, 2.5, 4);
      }
    } else if (state.tool === 'hoe' || state.tool === 'shovel') {
      ctx.strokeStyle = '#8a6242';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gx + 26, gy + 2);
      ctx.lineTo(gx + 40, gy + 22);
      ctx.stroke();
      ctx.fillStyle = '#b9c4c9';
      ctx.beginPath();
      ctx.moveTo(gx + 40, gy + 22);
      ctx.lineTo(gx + 52, gy + 18);
      ctx.lineTo(gx + 46, gy + 30);
      ctx.closePath();
      ctx.fill();
    } else if (state.tool === 'seed') {
      ctx.fillStyle = CROPS[state.seed].sprout;
      ellipse(ctx, gx + 30, gy + 4, 7, 5);
    }
    // Name tag.
    ctx.fillStyle = 'rgba(24,34,22,0.8)';
    roundRect(ctx, gx - 34, gy + 40, 68, 18, 8);
    ctx.fill();
    ctx.fillStyle = '#f4f1e4';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MIRA', gx, gy + 53);
  }

  function drawBees(state) {
    for (const b of state.bees) {
      ctx.fillStyle = '#f7c948';
      ellipse(ctx, b.x, b.y, 6, 4);
      ctx.strokeStyle = '#3a2b1f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x - 2, b.y - 4);
      ctx.lineTo(b.x - 2, b.y + 4);
      ctx.moveTo(b.x + 2, b.y - 4);
      ctx.lineTo(b.x + 2, b.y + 4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ellipse(ctx, b.x - 3, b.y - 6, 4, 2.5);
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawTopBar(state, muted, best) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 58);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 58, FIELD.width, 2);
    // Title.
    ctx.fillStyle = '#8fd97a';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🌿 Verdant Vale', 14, 36);
    // Season calendar: all 28 days, coloured by season, today ringed in gold.
    // The year ends on day 28, so a finished game still shows day 28.
    const showDay = Math.min(state.day, DAYS_PER_YEAR);
    const calX = 268;
    const calW = 560;
    const cellW = calW / DAYS_PER_YEAR;
    for (let d = 1; d <= DAYS_PER_YEAR; d += 1) {
      const x = calX + (d - 1) * cellW;
      ctx.fillStyle = SEASONS[seasonOf(d)].color;
      ctx.globalAlpha = d < showDay ? 0.35 : 0.95;
      ctx.fillRect(x + 1, 12, cellW - 2, 20);
      ctx.globalAlpha = 1;
      if (d === showDay) {
        ctx.strokeStyle = '#f2c94c';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 10, cellW, 24);
      }
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    const season = SEASONS[seasonOf(state.day)];
    const weatherIcon = state.weather === 'rainy' ? '🌧' : state.weather === 'cloudy' ? '⛅' : '☀️';
    ctx.fillText(`Day ${showDay} / ${DAYS_PER_YEAR}  ·  ${season.name}  ${weatherIcon} ${state.weather}`, calX + calW / 2, 50);
    // Coins: a drawn gold coin (emoji coins render as empty boxes in headless
    // browsers), then the number, right-aligned with the score below it.
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    const coinText = String(state.coins);
    const coinW = ctx.measureText(coinText).width;
    ellipse(ctx, 1090 - coinW - 16, 19, 10, 10);
    ctx.fillStyle = '#8a6d1f';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('c', 1090 - coinW - 16, 23);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(coinText, 1090, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText(`Score ${state.score}  ·  Best ${best}`, 1090, 48);
    // Day progress + mute.
    const dayPct = state.over ? 1 : state.dayTime / DAY_LENGTH;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 1110, 14, 130, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#8fd97a';
    roundRect(ctx, 1110, 14, 130 * dayPct, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillText(state.over ? 'Year done!' : 'day ends soon →', 1175, 40);
    ctx.fillText(muted ? 'Sound OFF [M]' : 'Sound ON [M]', 1230, 54);
    // Watering-can gauge, top right of the garden.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 1020, 66, 200, 46, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🚿 Water in can', 1032, 82);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 1032, 88, 176, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#5fb2e8';
    roundRect(ctx, 1032, 88, 176 * (state.canWater / CAN.capacity), 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'right';
    ctx.fillText(`${state.canWater}/${CAN.capacity}`, 1210, 82);
  }

  function drawToolPanel(state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 10, 120, 104, 330, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOOLS', 62, 142);
    TOOL_ORDER.forEach((id, i) => {
      const y = 154 + i * 58;
      const selected = state.tool === id;
      ctx.fillStyle = selected ? '#4a7a3f' : 'rgba(255,255,255,0.08)';
      roundRect(ctx, 18, y, 88, 50, 9);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#f2c94c';
        ctx.lineWidth = 2;
        roundRect(ctx, 18, y, 88, 50, 9);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.font = '20px "Trebuchet MS", sans-serif';
      ctx.fillText(TOOL_ICON[id], 62, y + 24);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
      ctx.fillText(`${TOOLS[id].name} [${TOOLS[id].key}]`, 62, y + 42);
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px "Trebuchet MS", sans-serif';
    ctx.fillText('Click a bed,', 62, 452);
    ctx.fillText('or press 1–5', 62, 466);
    ctx.fillText('Space: start', 62, 482);
    ctx.fillText('N: end day', 62, 496);
    ctx.fillText('P: pause', 62, 510);
    ctx.fillText('R: refill can', 62, 524);
  }

  function drawQuestPanel(state, quest) {
    const x = 1020;
    const y = 122;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, 200, 116, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🎯 SEASON QUEST', x + 12, y + 22);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillText(quest.text, x + 12, y + 44);
    ctx.fillText(`Progress: ${Math.min(state.questProgress, quest.count)} / ${quest.count}`, x + 12, y + 64);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, x + 12, y + 74, 176, 9, 4);
    ctx.fill();
    ctx.fillStyle = state.questDone ? '#8fd97a' : PALETTE.gold;
    roundRect(ctx, x + 12, y + 74, 176 * Math.min(1, state.questProgress / quest.count), 9, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.fillText(state.questDone ? 'Done! Bonus paid ✓' : `Reward: +${quest.bonus} coins`, x + 12, y + 102);
  }

  function drawShopBar(state) {
    const y = 596;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 10, y, 1260, 114, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🌱 SEED SHOP — click to buy (also selects it) · Keys 6–9,0 switch seed', 24, y + 22);
    ctx.fillText('🧺 HARVEST BASKET', 900, y + 22);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Harvested: ${state.harvested}  ·  Earned: ${state.earned} coins`, 1262, y + 22);
    CROP_IDS.forEach((id, i) => {
      const x = 24 + i * 140;
      const crop = CROPS[id];
      const selected = state.tool === 'seed' && state.seed === id;
      ctx.fillStyle = selected ? '#4a7a3f' : 'rgba(255,255,255,0.07)';
      roundRect(ctx, x, y + 30, 130, 72, 9);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#f2c94c';
        ctx.lineWidth = 2;
        roundRect(ctx, x, y + 30, 130, 72, 9);
        ctx.stroke();
      }
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, x + 18, y + 52, 9, 9);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(crop.name, x + 32, y + 48);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '12px "Trebuchet MS", sans-serif';
      ctx.fillText(`c ${crop.seedCost}  →  sells ${crop.sellPrice}c`, x + 32, y + 66);
      ctx.fillStyle = '#8fd97a';
      ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
      ctx.fillText(`Owned: ${state.seeds[id] ?? 0}`, x + 12, y + 90);
    });
    CROP_IDS.forEach((id, i) => {
      const x = 900 + i * 58;
      const crop = CROPS[id];
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, x + 14, y + 56, 10, 10);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(state.harvest[id] ?? 0), x + 14, y + 84);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '10px "Trebuchet MS", sans-serif';
      ctx.fillText(crop.name.slice(0, 6), x + 14, y + 98);
    });
  }

  function drawToasts(state) {
    ctx.textAlign = 'center';
    state.toasts.forEach((t, i) => {
      const y = 566 - i * 30;
      ctx.globalAlpha = Math.min(1, t.t);
      ctx.fillStyle = 'rgba(24,34,22,0.9)';
      const w = ctx.measureText(t.text).width + 28;
      roundRect(ctx, FIELD.width / 2 - w / 2, y, w, 26, 12);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
      ctx.fillText(t.text, FIELD.width / 2, y + 19);
    });
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 32, 18, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(24, 34, 22, 0.92)';
    roundRect(ctx, 290, 110, 700, 470, 18);
    ctx.fill();
    ctx.strokeStyle = '#8fd97a';
    ctx.lineWidth = 3;
    roundRect(ctx, 290, 110, 700, 470, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fd97a';
    ctx.font = 'bold 52px "Trebuchet MS", sans-serif';
    ctx.fillText('🌿 Verdant Vale', 640, 180);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillText('A gardening game — grow a valley, one seed at a time', 640, 214);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillText('Mira inherited her grandmother’s hillside garden. Four beds,', 640, 258);
    ctx.fillText('six crops, four seasons and 28 days to become a Master Gardener.', 640, 282);
    ctx.fillText('Till the soil, plant seeds, keep them watered, harvest at the', 640, 306);
    ctx.fillText('right moment — and sell the harvest to buy more seeds.', 640, 330);
    ctx.fillStyle = '#8fd97a';
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText('Mouse: choose tools & click beds  ·  1–5 tools  ·  6–0 seeds', 640, 372);
    ctx.fillText('Space: start  ·  N: end day  ·  R: refill can at the pond', 640, 396);
    ctx.fillText('P: pause  ·  M: mute  ·  Rain waters free  ·  Weeds & aphids slow growth', 640, 420);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillText(`Earn ${MASTER_TARGET} coins in 28 days to win. Best score: ${best}`, 640, 460);
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.fillStyle = `rgba(242, 201, 76, ${pulse})`;
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('▶  Click or press Space to start', 640, 516);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillText('Original art, music and story — drawn and played live in your browser.', 640, 552);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 32, 18, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
    ctx.fillText('Paused', 640, 330);
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('Press P or click to keep gardening.', 640, 368);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20, 32, 18, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(24, 34, 22, 0.95)';
    roundRect(ctx, 330, 130, 620, 440, 18);
    ctx.fill();
    ctx.strokeStyle = state.won ? '#f2c94c' : '#8fd97a';
    ctx.lineWidth = 3;
    roundRect(ctx, 330, 130, 620, 440, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = state.won ? PALETTE.gold : '#8fd97a';
    ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
    ctx.fillText(state.won ? '🏆 Master Gardener!' : '🌻 The Year Is Done', 640, 196);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillText(state.won
      ? 'The valley sings your name. Every bed bloomed under your care.'
      : 'Winter settles over the vale. The beds rest — and so do you.', 640, 232);
    const rows = [
      ['Coins earned', `${state.earned} / ${MASTER_TARGET}`],
      ['Crops harvested', `${state.harvested}`],
      ['Quests completed', `${state.questBonus > 0 ? 'yes' : '—'} (+${state.questBonus} coins)`],
      ['Final score', `${state.score}`],
      ['Best score', `${best}`],
    ];
    rows.forEach(([label, value], i) => {
      const y = 282 + i * 36;
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '16px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, 400, y);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(value, 880, y);
    });
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.fillStyle = `rgba(242, 201, 76, ${pulse})`;
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press R or click to plant a new year', 640, 500);
  }

  function draw(state, screen, best, mouse, muted, quest) {
    drawSky(state);
    drawPondAndCompost(state);
    drawBeds(state, screen === SCREEN_PLAY ? mouse : null);
    drawBees(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawGardener(state, mouse);
    drawParticles(state);
    drawTopBar(state, muted, best);
    drawToolPanel(state);
    drawQuestPanel(state, quest);
    drawShopBar(state);
    drawToasts(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    // Screen-reader status lives in the DOM; the canvas stays purely visual.
  }

  return { draw };
}
