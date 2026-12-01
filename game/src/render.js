// The painter: everything on the 1280x860 canvas is drawn here with plain
// canvas 2D — season sky, calendar strip, six beds with crops at five growth
// stages, seed and harvest panels, the tool bar and the watering can in the
// player's hand. No images, no fonts from the network.
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CROP_ORDER,
  CROPS,
  LOW_FERTILITY,
  SEASONS,
  TOOLS,
  TOOL_ORDER,
  TOTAL_DAYS,
  layout,
  seasonBonus,
  seasonIndexForDay,
} from './config.js';
import { bedReady, bedStage, bedThirsty, currentSeasonIndex } from './state.js';
import { stageLabel } from './actions.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const L = layout();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** A soft circle of light behind a ready crop. */
function glow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 2.6, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One plant, drawn for its crop and growth stage, rooted at (x, y) on the soil. */
function drawPlant(ctx, cropId, stage, cx, baseY) {
  const crop = CROPS[cropId];
  const height = [14, 34, 58, 82, 96][stage];
  const topY = baseY - height;
  // Stem.
  ctx.strokeStyle = '#2f7d32';
  ctx.lineWidth = stage >= 2 ? 5 : 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 4, baseY - height / 2, cx, topY);
  ctx.stroke();
  // Leaves grow with the stage.
  const leaves = [2, 3, 4, 5, 6][stage];
  for (let i = 0; i < leaves; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const ly = baseY - 12 - i * ((height - 16) / Math.max(1, leaves - 1));
    drawLeaf(ctx, cx, ly, 20 + stage * 2, side * 0.7, crop.leaf);
  }
  if (stage === 0) return; // seed: just a sprout
  if (cropId === 'lumi') {
    // Glowing red tomatoes.
    const fruits = stage >= 4 ? 4 : stage;
    for (let i = 0; i < fruits; i += 1) {
      const fx = cx + (i % 2 === 0 ? -16 : 14) + (i > 1 ? (i % 2 === 0 ? 6 : -6) : 0);
      const fy = topY + 16 + Math.floor(i / 2) * 20;
      if (stage === 4) glow(ctx, fx, fy, 22, 'rgba(255,179,71,0.55)');
      ctx.fillStyle = stage >= 3 ? crop.fruit : '#7cb342';
      ctx.beginPath();
      ctx.arc(fx, fy, stage >= 4 ? 11 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(fx - 3, fy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'bulan') {
    // Pale moon carrot: feathery top, orange shoulder rising from the soil.
    ctx.fillStyle = '#f4a259';
    ctx.beginPath();
    ctx.moveTo(cx - 12, baseY - 2);
    ctx.quadraticCurveTo(cx, baseY - 26 - stage * 4, cx + 12, baseY - 2);
    ctx.closePath();
    ctx.fill();
    if (stage >= 3) {
      ctx.fillStyle = '#ffe9c9';
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 4, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 4) glow(ctx, cx, baseY - 14, 26, 'rgba(219,234,254,0.6)');
  } else if (cropId === 'senja') {
    // One big dusk pumpkin, ridged and purple-veined.
    const r = stage >= 4 ? 30 : stage === 3 ? 20 : 11;
    const py = baseY - r + 4;
    if (stage === 4) glow(ctx, cx, py, 44, 'rgba(168,85,247,0.4)');
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, py, r, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,53,15,0.55)';
    ctx.lineWidth = 2;
    for (const off of [-r * 0.45, 0, r * 0.45]) {
      ctx.beginPath();
      ctx.ellipse(cx, py, Math.abs(off) + 4, r * 0.88, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3f7d44';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, py - r * 0.85);
    ctx.quadraticCurveTo(cx + 4, py - r - 8, cx + 8, py - r - 6);
    ctx.stroke();
  } else if (cropId === 'koin') {
    // Golden coin flowers: a ring of petals around a coin disc.
    const blooms = stage >= 4 ? 3 : stage >= 2 ? 2 : 1;
    for (let i = 0; i < blooms; i += 1) {
      const bx = cx + (i - (blooms - 1) / 2) * 34;
      const by = topY + 10 + (i % 2) * 18;
      if (stage === 4) glow(ctx, bx, by, 24, 'rgba(253,224,71,0.6)');
      ctx.fillStyle = '#fde68a';
      for (let p = 0; p < 6; p += 1) {
        const a = (p / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(bx + Math.cos(a) * 11, by + Math.sin(a) * 11, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('K', bx, by + 4);
    }
  }
}

/** A small watering can, drawn at (x, y), tilted as if pouring. */
function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.25);
  // Body.
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, -26, -14, 52, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#4a7a49';
  roundRect(ctx, -26, -14, 52, 10, 8);
  ctx.fill();
  // Spout.
  ctx.strokeStyle = '#5b8c5a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(24, -6);
  ctx.lineTo(44, -20);
  ctx.stroke();
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.arc(46, -21, 6, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#3e6b3d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-28, 2, 12, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  // Droplets falling from the spout.
  ctx.fillStyle = '#38bdf8';
  for (const [dx, dy, r] of [[52, -8, 3], [58, 2, 2.5], [50, 12, 2]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBasket(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#a16207';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(20, 0);
  ctx.lineTo(15, 16);
  ctx.lineTo(-15, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 10 - 4, 2);
    ctx.lineTo(i * 10 - 3, 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.arc(-8, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(6, -5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHoe(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(0.5);
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-18, 18);
  ctx.lineTo(14, -14);
  ctx.stroke();
  ctx.fillStyle = '#9ca3af';
  ctx.beginPath();
  ctx.moveTo(14, -14);
  ctx.lineTo(30, -6);
  ctx.lineTo(22, 4);
  ctx.lineTo(8, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The top bar: title, coins, day and season, mute button. */
function drawTopBar(ctx, state) {
  const season = SEASONS[currentSeasonIndex(state)];
  ctx.fillStyle = '#1e3a24';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 56);
  text(ctx, '🌿 KEBUN EMBUN', 24, 37, 26, '#fef9c3', '800');
  text(ctx, 'Dew Garden', 268, 37, 15, '#a7f3d0', '600');
  text(ctx, `🪙 ${state.coins} koin`, 560, 37, 22, '#fde047', '800', 'left');
  text(ctx, `Hari ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`, 760, 37, 20, '#ffffff', '700');
  ctx.fillStyle = season.accent;
  roundRect(ctx, 920, 12, 210, 32, 16);
  ctx.fill();
  text(ctx, `${season.icon} Musim ${season.name}`, 1025, 34, 17, '#ffffff', '700', 'center');
  const mute = L.muteButton;
  ctx.fillStyle = '#2d5a33';
  roundRect(ctx, mute.x, mute.y, mute.w, mute.h, 8);
  ctx.fill();
  text(ctx, state.muted ? '🔇 Suara' : '🔊 Suara', mute.x + mute.w / 2, mute.y + 24, 15, '#ffffff', '700', 'center');
}

/** The 28-day season calendar: four season bands, today highlighted. */
function drawCalendar(ctx, state) {
  const cal = L.calendar;
  const cellW = cal.w / TOTAL_DAYS;
  // Season names above their week, with the crop that loves the season.
  for (let s = 0; s < 4; s += 1) {
    const season = SEASONS[s];
    const fav = CROP_ORDER.find((id) => CROPS[id].favSeason === season.id);
    const x = cal.x + s * 7 * cellW;
    text(ctx, `${season.icon} ${season.label}`, x + 4, cal.y + 11, 12, '#3f4a38', '700');
    if (fav) {
      ctx.fillStyle = CROPS[fav].fruit;
      ctx.beginPath();
      ctx.arc(x + 7 * cellW - 14, cal.y + 7, 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, CROPS[fav].short, x + 7 * cellW - 26, cal.y + 11, 11, '#3f4a38', '600', 'right');
    }
  }
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    const season = SEASONS[seasonIndexForDay(day)];
    const x = cal.x + (day - 1) * cellW;
    ctx.fillStyle = season.accent;
    ctx.globalAlpha = day < state.day ? 0.35 : day === state.day ? 1 : 0.85;
    ctx.fillRect(x + 1, cal.y + 16, cellW - 2, 24);
    ctx.globalAlpha = 1;
    text(ctx, String(day), x + cellW / 2, cal.y + 34, 12, '#ffffff', '700', 'center');
    if (day === state.day) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, cal.y + 15, cellW, 26);
    }
  }
}

/** One garden bed: soil, plant, water and fertility bars, status line. */
function drawBed(ctx, state, bed, index, rect) {
  const season = SEASONS[currentSeasonIndex(state)];
  ctx.fillStyle = '#5d4037';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.fillStyle = '#6d4c41';
  roundRect(ctx, rect.x + 8, rect.y + 8, rect.w - 16, rect.h - 16, 10);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const y = rect.y + 40 + i * 34;
    ctx.beginPath();
    ctx.moveTo(rect.x + 16, y);
    ctx.lineTo(rect.x + rect.w - 16, y);
    ctx.stroke();
  }
  text(ctx, `Bedeng ${index + 1}`, rect.x + 16, rect.y + 28, 15, '#ffecb3', '800');
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + 168;
  if (bed.crop) {
    const stage = bedStage(bed);
    drawPlant(ctx, bed.crop, stage, cx, baseY);
    const crop = CROPS[bed.crop];
    text(ctx, crop.name, rect.x + 16, rect.y + 196, 14, '#ffffff', '700');
    if (bedReady(bed)) {
      ctx.fillStyle = '#facc15';
      roundRect(ctx, rect.x + rect.w - 108, rect.y + 178, 96, 24, 12);
      ctx.fill();
      text(ctx, '✦ Siap panen!', rect.x + rect.w - 60, rect.y + 195, 12, '#422006', '800', 'center');
    } else {
      text(ctx, stageLabel(bed), rect.x + rect.w - 16, rect.y + 196, 13, '#d7ccc8', '600', 'right');
    }
    if (bedThirsty(bed)) {
      text(ctx, '💧 Haus!', rect.x + rect.w - 16, rect.y + 28, 14, '#7dd3fc', '800', 'right');
    }
    const bonus = seasonBonus(bed.crop, season.id);
    if (bonus === 'fav') text(ctx, '★ musim favorit ×2', rect.x + 16, rect.y + 216, 12, '#fde047', '700');
    else if (bonus === 'bad') text(ctx, 'musim tidak cocok ½×', rect.x + 16, rect.y + 216, 12, '#fca5a5', '600');
  } else {
    text(ctx, '— kosong —', cx, baseY - 40, 16, '#bcaaa4', '600', 'center');
    text(ctx, 'Pilih benih lalu klik untuk menanam', cx, baseY - 16, 12, '#a1887f', '600', 'center');
  }
  // Water bar (blue) and fertility bar (green).
  const barY = rect.y + rect.h - 20;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, rect.x + 16, barY, 110, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  roundRect(ctx, rect.x + 16, barY, Math.max(4, 110 * (bed.water / 100)), 10, 5);
  ctx.fill();
  text(ctx, '💧', rect.x + 130, barY + 9, 11, '#ffffff', '600');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, rect.x + 150, barY, 90, 10, 5);
  ctx.fill();
  ctx.fillStyle = bed.fertility < LOW_FERTILITY ? '#f59e0b' : '#4ade80';
  roundRect(ctx, rect.x + 150, barY, Math.max(4, 90 * (bed.fertility / 100)), 10, 5);
  ctx.fill();
  text(ctx, '🌱', rect.x + 244, barY + 9, 11, '#ffffff', '600');
}

/** Right panel: seed shop, harvest totals, compost. */
function drawPanel(ctx, state) {
  const p = L.panel;
  ctx.fillStyle = '#f5efe0';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d6c9a8';
  ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.stroke();
  text(ctx, '🌾 BENIH — klik untuk memilih & beli', p.x + 16, p.y + 28, 15, '#3f4a38', '800');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const row = L.seedRows[i];
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? '#fef3c7' : '#ffffff';
    roundRect(ctx, row.x, row.y, row.w, row.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      roundRect(ctx, row.x, row.y, row.w, row.h, 10);
      ctx.stroke();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 20, row.y + 27, 12, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, row.x + 40, row.y + 22, 15, '#1f2937', '700');
    const favSeason = SEASONS.find((s) => s.id === crop.favSeason);
    text(ctx, `★ ${favSeason.name} · ${crop.growDays} hari · jual ${crop.sellPrice}`, row.x + 40, row.y + 42, 12, '#6b7280', '600');
    text(ctx, `×${state.seeds[id]}`, row.x + row.w - 118, row.y + 33, 17, '#1f2937', '800', 'right');
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#2f7d32' : '#9ca3af';
    roundRect(ctx, row.x + row.w - 108, row.y + 10, 96, 34, 8);
    ctx.fill();
    text(ctx, `Beli ${crop.seedPrice} 🪙`, row.x + row.w - 60, row.y + 32, 13, '#ffffff', '700', 'center');
  }
  // Harvest totals.
  const hy = p.y + 316;
  text(ctx, '🧺 PANEN', p.x + 16, hy, 15, '#3f4a38', '800');
  text(ctx, `Total diraih: ${state.earned} koin · ${state.harvestedCount} buah`, p.x + 16, hy + 24, 13, '#6b7280', '600');
  let hx = p.x + 16;
  for (const id of CROP_ORDER) {
    ctx.fillStyle = CROPS[id].fruit;
    ctx.beginPath();
    ctx.arc(hx + 8, hy + 48, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${CROPS[id].short} ×${state.harvest[id]}`, hx + 20, hy + 53, 13, '#1f2937', '700');
    hx += 96;
  }
  // Compost.
  const cb = L.compostButton;
  ctx.fillStyle = state.coins >= 25 ? '#7c5a2e' : '#9ca3af';
  roundRect(ctx, cb.x, cb.y, cb.w, cb.h, 10);
  ctx.fill();
  text(ctx, '🌱 Kompos +30 · 25 🪙', cb.x + cb.w / 2, cb.y + 26, 14, '#ffffff', '700', 'center');
  text(ctx, 'Pulihkan kesuburan semua bedeng', cb.x + 204, cb.y + 26, 12, '#6b7280', '600');
  text(ctx, 'Panen otomatis terjual saat dipetik.', p.x + 16, p.y + p.h - 16, 12, '#6b7280', '600');
}

/** Bottom tool bar and the big End Day button. */
function drawToolbar(ctx, state) {
  const bar = L.toolbar;
  ctx.fillStyle = '#e8e0c8';
  roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 14);
  ctx.fill();
  text(ctx, 'ALAT — tekan 1/2/3/4 atau klik', bar.x + 16, bar.y + 24, 14, '#3f4a38', '800');
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    const tool = TOOLS[TOOL_ORDER[i]];
    const b = L.toolButtons[i];
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#fef3c7' : '#ffffff';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      roundRect(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.stroke();
    }
    const cx = b.x + b.w / 2;
    if (tool.id === 'plant') {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(cx, b.y + 28, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#166534';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✿', cx, b.y + 33);
    } else if (tool.id === 'water') drawWateringCan(ctx, cx, b.y + 30, 0.8);
    else if (tool.id === 'harvest') drawBasket(ctx, cx, b.y + 26, 1.05);
    else drawHoe(ctx, cx, b.y + 26, 1.05);
    text(ctx, `${tool.name} [${tool.key}]`, cx, b.y + 62, 15, '#1f2937', '700', 'center');
    text(ctx, tool.hint, cx, b.y + 78, 10, '#6b7280', '600', 'center');
  }
  const end = L.endDayButton;
  ctx.fillStyle = '#2f7d32';
  roundRect(ctx, end.x, end.y, end.w, end.h, 12);
  ctx.fill();
  text(ctx, '☀️ Akhiri Hari', end.x + end.w / 2, end.y + 32, 20, '#ffffff', '800', 'center');
  text(ctx, 'Spasi — tanaman tumbuh semalam', end.x + end.w / 2, end.y + 56, 12, '#bbf7d0', '600', 'center');
  const msg = L.messageBar;
  ctx.fillStyle = '#1e3a24';
  roundRect(ctx, msg.x, msg.y, msg.w, msg.h, 10);
  ctx.fill();
  text(ctx, state.message, msg.x + 16, msg.y + 30, 15, '#fef9c3', '600');
}

/** Title and game-over overlays. */
function drawOverlay(ctx, state, screen) {
  ctx.fillStyle = 'rgba(20,40,24,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (screen === SCREEN_TITLE) {
    text(ctx, '🌿 KEBUN EMBUN', CANVAS_WIDTH / 2, 250, 64, '#fef9c3', '800', 'center');
    text(ctx, 'Dew Garden — rawat kebunmu selama 28 hari, empat musim', CANVAS_WIDTH / 2, 300, 22, '#a7f3d0', '600', 'center');
    text(ctx, 'Tanam benih · siram dengan watering can · panen saat matang · jual untuk koin', CANVAS_WIDTH / 2, 360, 18, '#ffffff', '600', 'center');
    text(ctx, 'Setiap tanaman punya musim favorit: panen di musimnya dibayar dua kali lipat.', CANVAS_WIDTH / 2, 390, 18, '#ffffff', '600', 'center');
    text(ctx, 'Hujan kadang menyiram semua bedeng gratis. Tanah lelah setelah panen — beri kompos.', CANVAS_WIDTH / 2, 420, 18, '#ffffff', '600', 'center');
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, CANVAS_WIDTH / 2 - 160, 470, 320, 64, 14);
    ctx.fill();
    text(ctx, '▶  Mulai Berkebun', CANVAS_WIDTH / 2, 510, 24, '#422006', '800', 'center');
    text(ctx, 'Klik atau tekan Spasi', CANVAS_WIDTH / 2, 570, 15, '#d1fae5', '600', 'center');
  } else {
    text(ctx, '🎉 Tahun Panen Selesai!', CANVAS_WIDTH / 2, 250, 52, '#fef9c3', '800', 'center');
    text(ctx, `Koin akhir: ${state.coins}  ·  Total diraih: ${state.earned} koin  ·  Panen: ${state.harvestedCount} buah`, CANVAS_WIDTH / 2, 320, 22, '#ffffff', '700', 'center');
    const best = CROP_ORDER.map((id) => `${CROPS[id].short} ×${state.harvest[id]}`).join('   ');
    text(ctx, best, CANVAS_WIDTH / 2, 360, 18, '#fde047', '600', 'center');
    text(ctx, 'Terima kasih sudah merawat Kebun Embun selama empat musim.', CANVAS_WIDTH / 2, 400, 17, '#d1fae5', '600', 'center');
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, CANVAS_WIDTH / 2 - 160, 450, 320, 64, 14);
    ctx.fill();
    text(ctx, '↻  Main Lagi', CANVAS_WIDTH / 2, 490, 24, '#422006', '800', 'center');
    text(ctx, 'Klik atau tekan Spasi', CANVAS_WIDTH / 2, 550, 15, '#d1fae5', '600', 'center');
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  function draw(state, screen, mouse) {
    const season = SEASONS[currentSeasonIndex(state)];
    // Season sky and grass.
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    sky.addColorStop(0, season.sky);
    sky.addColorStop(1, '#fdf6e3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = season.grass;
    ctx.fillRect(0, 116, CANVAS_WIDTH, 528);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.ellipse(140 + i * 260, 132, 60, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.rainedToday && screen === SCREEN_PLAY) {
      text(ctx, '🌧 Hujan hari ini — semua bedeng tersiram!', 640, 140, 16, '#0369a1', '700', 'center');
    }
    drawTopBar(ctx, state);
    drawCalendar(ctx, state);
    for (let i = 0; i < state.beds.length; i += 1) drawBed(ctx, state, state.beds[i], i, L.beds[i]);
    drawPanel(ctx, state);
    drawToolbar(ctx, state);
    // The watering can in the player's hand follows the mouse.
    if (screen === SCREEN_PLAY && state.tool === 'water' && mouse && mouse.inside) {
      drawWateringCan(ctx, mouse.x, mouse.y - 6, 1.05);
    }
    if (screen !== SCREEN_PLAY) drawOverlay(ctx, state, screen);
  }

  return { draw };
}
