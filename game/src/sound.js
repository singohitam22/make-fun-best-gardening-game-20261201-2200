// Tiny WebAudio synth: every sound is an oscillator, no audio files.
// plant = soft pluck, water = falling drops, harvest = bright chime,
// coin = two-note ding, day = a low bell. Mute is a single flag.
export function createSound() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(frequency, startAt, duration, type, volume) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, ctx.currentTime + startAt);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + startAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startAt + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + startAt);
    oscillator.stop(ctx.currentTime + startAt + duration + 0.05);
  }

  return {
    plant() {
      tone(392, 0, 0.18, 'triangle', 0.16);
      tone(523, 0.07, 0.22, 'triangle', 0.12);
    },
    water() {
      tone(880, 0, 0.08, 'sine', 0.1);
      tone(660, 0.09, 0.08, 'sine', 0.1);
      tone(520, 0.18, 0.1, 'sine', 0.1);
      tone(392, 0.27, 0.14, 'sine', 0.08);
    },
    harvest() {
      tone(523, 0, 0.12, 'triangle', 0.16);
      tone(659, 0.08, 0.12, 'triangle', 0.16);
      tone(784, 0.16, 0.24, 'triangle', 0.18);
    },
    coin() {
      tone(988, 0, 0.1, 'sine', 0.12);
      tone(1319, 0.07, 0.22, 'sine', 0.12);
    },
    day() {
      tone(262, 0, 0.4, 'sine', 0.12);
      tone(392, 0.12, 0.4, 'sine', 0.08);
    },
    click() {
      tone(700, 0, 0.06, 'triangle', 0.08);
    },
    rain() {
      tone(1200, 0, 0.06, 'sine', 0.05);
      tone(1000, 0.1, 0.06, 'sine', 0.05);
      tone(1400, 0.2, 0.06, 'sine', 0.05);
    },
    error() {
      tone(180, 0, 0.15, 'square', 0.06);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
