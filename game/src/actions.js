// The rules: planting, watering, harvesting, hoeing, buying and ending the
// day. Every function takes the state and returns true when it did something
// (so the caller knows whether to play a sound). No DOM here.
import {
  COMPOST_COST,
  COMPOST_FERTILITY,
  CROPS,
  FERTILITY_LOSS_ON_HARVEST,
  LOW_FERTILITY,
  RAIN_CHANCE,
  TOTAL_DAYS,
  WATER_MIN_TO_GROW,
  WATER_PER_DAY,
  seasonBonus,
  seasonIndexForDay,
} from './config.js';
import { randomChance } from './random.js';
import { bedReady, bedStage, yearFinished } from './state.js';

/** Plant the selected seed in an empty bed. */
export function plantBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop !== null) return false;
  const cropId = state.selectedSeed;
  if ((state.seeds[cropId] ?? 0) <= 0) {
    state.message = `Tidak ada benih ${CROPS[cropId].name}. Beli dulu di panel benih.`;
    return false;
  }
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.progress = 0;
  bed.water = 50;
  state.message = `${CROPS[cropId].name} ditanam di bedeng ${bedIndex + 1}. Siram agar tumbuh!`;
  return true;
}

/** Water a bed (only useful while it holds a crop). */
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop === null) return false;
  if (bed.water >= 100) {
    state.message = `Bedeng ${bedIndex + 1} sudah basah kuyup.`;
    return false;
  }
  bed.water = 100;
  state.message = `Bedeng ${bedIndex + 1} disiram sampai basah.`;
  return true;
}

/** Harvest a ready crop: fav-season crops pay double, fertility drops. */
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bedReady(bed)) return false;
  const crop = CROPS[bed.crop];
  const seasonId = ['semi', 'panas', 'gugur', 'dingin'][seasonIndexForDay(state.day)];
  const bonus = seasonBonus(bed.crop, seasonId);
  const units = bonus === 'fav' ? 2 : 1;
  const coins = units * crop.sellPrice;
  state.coins += coins;
  state.earned += coins;
  state.harvest[bed.crop] += units;
  state.harvestedCount += units;
  state.message =
    bonus === 'fav'
      ? `Panen ${crop.name} +${units} (musim favorit!) +${coins} koin.`
      : `Panen ${crop.name} +${units}, +${coins} koin.`;
  bed.crop = null;
  bed.progress = 0;
  bed.fertility = Math.max(0, bed.fertility - FERTILITY_LOSS_ON_HARVEST);
  return true;
}

/** Hoe a bed: clear it and till the soil back a little. */
export function hoeBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || (bed.crop === null && bed.fertility >= 100)) return false;
  const hadCrop = bed.crop !== null;
  bed.crop = null;
  bed.progress = 0;
  bed.fertility = Math.min(100, bed.fertility + 10);
  state.message = hadCrop
    ? `Bedeng ${bedIndex + 1} dibersihkan. Tanahnya kembali gembur.`
    : `Bedeng ${bedIndex + 1} dicangkul. Kesuburan +10.`;
  return true;
}

/** Buy one seed of a crop, if the player can afford it. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  if (state.coins < crop.seedPrice) {
    state.message = `Koin kurang untuk benih ${crop.name} (${crop.seedPrice} koin).`;
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.message = `Beli benih ${crop.name} (${crop.seedPrice} koin).`;
  return true;
}

/** Buy compost: restores fertility on every bed. */
export function buyCompost(state) {
  if (state.coins < COMPOST_COST) {
    state.message = `Koin kurang untuk kompos (${COMPOST_COST} koin).`;
    return false;
  }
  state.coins -= COMPOST_COST;
  for (const bed of state.beds) bed.fertility = Math.min(100, bed.fertility + COMPOST_FERTILITY);
  state.message = `Kompos ditabur ke semua bedeng. Kesuburan +${COMPOST_FERTILITY}.`;
  return true;
}

/** Grow one planted bed for a day: needs water, half speed in a bad season or poor soil. */
function growBed(state, bed, seasonId) {
  if (bed.crop === null) return;
  if (bed.water < WATER_MIN_TO_GROW) return; // too dry to grow today
  let rate = 1;
  if (seasonBonus(bed.crop, seasonId) === 'bad') rate *= 0.5;
  if (bed.fertility < LOW_FERTILITY) rate *= 0.5;
  bed.progress = Math.min(CROPS[bed.crop].growDays, bed.progress + rate);
  bed.water = Math.max(0, bed.water - WATER_PER_DAY);
}

/**
 * End the day: grow every watered crop, dry the soil, maybe rain, advance the
 * calendar. Returns 'rain', 'done' or 'over' (the year ended).
 */
export function endDay(state, rng) {
  if (yearFinished(state)) return 'over';
  const seasonId = ['semi', 'panas', 'gugur', 'dingin'][seasonIndexForDay(state.day)];
  const rained = randomChance(rng, RAIN_CHANCE);
  state.rainedToday = rained;
  if (rained) {
    for (const bed of state.beds) bed.water = 100;
  }
  for (const bed of state.beds) growBed(state, bed, seasonId);
  state.day += 1;
  if (yearFinished(state)) {
    state.over = true;
    state.message = `Tahun berakhir! Total panen ${state.harvestedCount} buah, ${state.earned} koin diraih.`;
    return 'over';
  }
  const ready = state.beds.filter((bed) => bedReady(bed)).length;
  const thirsty = state.beds.filter((bed) => bed.crop !== null && bed.water < WATER_MIN_TO_GROW).length;
  const seasonName = ['Semi', 'Panas', 'Gugur', 'Dingin'][seasonIndexForDay(state.day)];
  state.message =
    (rained ? 'Hujan turun! Semua bedeng tersiram. ' : '') +
    `Hari ${state.day} — Musim ${seasonName}. ${ready} tanaman siap panen, ${thirsty} bedeng haus.`;
  return rained ? 'rain' : 'done';
}

/** True when the player owns at least one seed of the crop. */
export function ownsSeed(state, cropId) {
  return (state.seeds[cropId] ?? 0) > 0;
}

/** Growth stage label for a bed, for the status line. */
export function stageLabel(bed) {
  const stage = bedStage(bed);
  return ['Benih', 'Kecambah', 'Muda', 'Dewasa', 'Siap panen'][stage] ?? 'Kosong';
}
