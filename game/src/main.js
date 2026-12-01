// Boot and the one loop: input is read on every click and key, the day
// advances only when the player ends it, and the renderer paints what is
// there. The game moves between three screens: title, play and game over.
//
// ?seed=N fixes the rain pattern. ?shot=cover|plant|harvest|season (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createGameState, finalScore, gardenSummary, resetGameState } from './state.js';
import { buyCompost, buySeed, endDay, harvestBed, hoeBed, plantBed, waterBed } from './actions.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

// Surface any script error in the status line, so a headless play-test can
// read it back with --dump-dom instead of failing silently.
window.addEventListener('error', (event) => {
  status.textContent = `ERROR: ${event.message}`;
});
const rng = createRandom(seed);
const state = createGameState(seed);
const renderer = createRenderer(canvas);
const sound = createSound();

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

function runShot(name) {
  const scene = stageShot(name, state, rng);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.mouse);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  // Read-only handle for play-tests and debugging (no network, no writes).
  window.__kebunState = state;

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and the garden's state.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetGameState(state);
    state.started = true;
    screen = SCREEN_PLAY;
    announce(`Bermain. ${gardenSummary(state)}`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = finalScore(state);
    if (score.coins > best) {
      best = score.coins;
      saveBest(best);
    }
    announce(`Tahun selesai. Koin ${score.coins}. Terbaik ${best}.`);
  }

  function finishDay() {
    const result = endDay(state, rng);
    if (result === 'rain') sound.rain();
    else if (result !== 'over') sound.day();
    if (state.over) endGame();
    else announce(state.message);
  }

  function useToolOnBed(index) {
    let done = false;
    if (state.tool === 'plant') {
      done = plantBed(state, index);
      if (done) sound.plant();
    } else if (state.tool === 'water') {
      done = waterBed(state, index);
      if (done) sound.water();
    } else if (state.tool === 'harvest') {
      done = harvestBed(state, index);
      if (done) {
        sound.harvest();
        sound.coin();
      }
    } else if (state.tool === 'hoe') {
      done = hoeBed(state, index);
      if (done) sound.click();
    }
    if (!done) sound.error();
    announce(state.message);
  }

  const input = createInput(canvas, {
    onBed(index) {
      if (screen !== SCREEN_PLAY) return;
      useToolOnBed(index);
    },
    onTool(toolId) {
      if (screen !== SCREEN_PLAY) return;
      state.tool = toolId;
      state.message = `Alat: ${toolId === 'plant' ? 'Tanam' : toolId === 'water' ? 'Siram' : toolId === 'harvest' ? 'Panen' : 'Cangkul'}.`;
      sound.click();
      announce(state.message);
    },
    onSeed(cropId) {
      if (screen !== SCREEN_PLAY) return;
      state.selectedSeed = cropId;
      state.tool = 'plant';
      state.message = `Benih dipilih. Klik bedeng kosong untuk menanam.`;
      sound.click();
      announce(state.message);
    },
    onBuySeed(cropId) {
      if (screen !== SCREEN_PLAY) return;
      if (buySeed(state, cropId)) sound.coin();
      else sound.error();
      announce(state.message);
    },
    onCompost() {
      if (screen !== SCREEN_PLAY) return;
      if (buyCompost(state)) sound.plant();
      else sound.error();
      announce(state.message);
    },
    onEndDay() {
      if (screen !== SCREEN_PLAY) return;
      finishDay();
    },
    onMute() {
      state.muted = sound.toggleMute();
      announce(state.muted ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    },
    onConfirm() {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) startGame();
      else finishDay();
    },
  }, () => screen === SCREEN_PLAY);

  // Leaving the tab pauses nothing (days only pass on End Day), but the
  // status line still says where the garden stands.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && screen === SCREEN_PLAY) announce(state.message);
  });

  function frame() {
    requestAnimationFrame(frame);
    renderer.draw(state, screen, input.mouse);
  }

  announce('Kebun Embun. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
