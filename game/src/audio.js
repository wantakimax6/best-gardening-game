// Every sound in Verdant Vale is synthesised with WebAudio — no audio files,
// no network. Short blips for actions, a soft pentatonic melody that drifts
// over the garden while you play. Audio starts on the first user gesture.

const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
const BASS = [130.81, 146.83, 164.81, 196.0];

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let melodyStep = 0;
  let bassStep = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, lowpass) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function startMusic() {
    if (!ctx || musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (muted || !ctx) return;
      const note = MELODY[melodyStep % MELODY.length];
      melodyStep += 1;
      tone(note, 0.9, 'sine', 0.5, 0);
      if (melodyStep % 4 === 1) {
        tone(BASS[bassStep % BASS.length], 1.6, 'triangle', 0.35, 0);
        bassStep += 1;
      }
      if (melodyStep % 8 === 0) tone(note * 2, 0.5, 'sine', 0.18, 0.1);
    }, 620);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() {
      return muted;
    },
    till() {
      tone(140, 0.12, 'square', 0.12, 0, 90);
      noise(0.08, 0.1, 900);
    },
    plant() {
      tone(420, 0.14, 'sine', 0.22, 0, 640);
      tone(640, 0.1, 'sine', 0.14, 0.06);
    },
    water() {
      noise(0.35, 0.16, 1600);
      tone(300, 0.25, 'sine', 0.08, 0, 180);
    },
    harvest() {
      tone(660, 0.12, 'sine', 0.22, 0);
      tone(880, 0.14, 'sine', 0.22, 0.08);
      tone(1174, 0.2, 'sine', 0.2, 0.16);
    },
    coin() {
      tone(988, 0.1, 'triangle', 0.2, 0);
      tone(1319, 0.18, 'triangle', 0.18, 0.07);
    },
    error() {
      tone(180, 0.16, 'sawtooth', 0.1, 0, 120);
    },
    weed() {
      noise(0.12, 0.14, 700);
      tone(220, 0.1, 'square', 0.08, 0, 160);
    },
    dawn() {
      tone(523, 0.3, 'sine', 0.18, 0);
      tone(659, 0.3, 'sine', 0.18, 0.12);
      tone(784, 0.45, 'sine', 0.18, 0.24);
    },
    quest() {
      tone(784, 0.12, 'sine', 0.2, 0);
      tone(988, 0.12, 'sine', 0.2, 0.1);
      tone(1174, 0.25, 'sine', 0.2, 0.2);
    },
  };
}
