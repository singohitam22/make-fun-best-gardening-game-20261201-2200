// Input: mouse position and clicks, keyboard tools. Hit-testing uses the same
// layout the renderer draws, so a click lands where the button looks. The
// handler reports what happened; main.js decides the sound and the screen.
import { CROP_ORDER, TOOLS, TOOL_ORDER, layout } from './config.js';

const L = layout();

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

/** Canvas coordinates of a pointer event, scaled to the 1280x860 drawing. */
function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

/**
 * Wire the canvas and keyboard. `handlers` gets:
 * onBed(index), onTool(toolId), onSeed(cropId), onBuySeed(cropId),
 * onCompost(), onEndDay(), onMute(), onConfirm(), onSelectSeed(cropId).
 * `isPlaying` tells whether the game is on the play screen: anywhere else
 * (title, game over) a click is a confirm, so the big start button works
 * even where it overlaps a bed. Returns { mouse, destroy } — mouse is live
 * {x, y, inside} for the cursor can.
 */
export function createInput(canvas, handlers, isPlaying) {
  const mouse = { x: 0, y: 0, inside: false };
  const listeners = [];

  function on(target, type, fn, options) {
    target.addEventListener(type, fn, options);
    listeners.push([target, type, fn, options]);
  }

  on(canvas, 'mousemove', (event) => {
    const point = canvasPoint(canvas, event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  });
  on(canvas, 'mouseleave', () => {
    mouse.inside = false;
  });

  on(canvas, 'click', (event) => {
    const point = canvasPoint(canvas, event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
    // Off the play screen the overlay owns the whole canvas: any click is
    // a confirm (start / play again), never a bed or button underneath it.
    if (!isPlaying()) {
      handlers.onConfirm();
      return;
    }
    // Beds first: the hero of the screen.
    for (let i = 0; i < L.beds.length; i += 1) {
      if (inside(point, L.beds[i])) {
        handlers.onBed(i);
        return;
      }
    }
    for (let i = 0; i < L.toolButtons.length; i += 1) {
      if (inside(point, L.toolButtons[i])) {
        handlers.onTool(TOOL_ORDER[i]);
        return;
      }
    }
    for (let i = 0; i < L.seedRows.length; i += 1) {
      if (inside(point, L.seedRows[i])) {
        // Right third of the row is the Buy button; the rest selects the seed.
        const row = L.seedRows[i];
        if (point.x >= row.x + row.w - 108) handlers.onBuySeed(CROP_ORDER[i]);
        else handlers.onSeed(CROP_ORDER[i]);
        return;
      }
    }
    if (inside(point, L.compostButton)) {
      handlers.onCompost();
      return;
    }
    if (inside(point, L.endDayButton)) {
      handlers.onEndDay();
      return;
    }
    if (inside(point, L.muteButton)) {
      handlers.onMute();
      return;
    }
    handlers.onConfirm();
  });

  on(window, 'keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    for (const tool of Object.values(TOOLS)) {
      if (key === tool.key) {
        handlers.onTool(tool.id);
        return;
      }
    }
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      handlers.onConfirm();
    } else if (key === 'm') {
      handlers.onMute();
    } else if (key === 'q' || key === 'w' || key === 'e' || key === 'r') {
      // Quick seed pick: Q/W/E/R select the four crops in panel order.
      const index = { q: 0, w: 1, e: 2, r: 3 }[key];
      handlers.onSeed(CROP_ORDER[index]);
    }
  });

  return {
    mouse,
    destroy() {
      for (const [target, type, fn, options] of listeners) target.removeEventListener(type, fn, options);
    },
  };
}
