// Music and effects are synthesized with the Web Audio API: no audio files.

const note = (semitonesFromA4) => 440 * 2 ** (semitonesFromA4 / 12);

// Eight bars of eighth notes (null = rest), a bouncy island tune in C major.
const MELODY = [
  3, null, 7, 10, null, 7, 3, null, 5, null, 10, 14, null, 10, 5, null,
  7, null, 12, 15, null, 12, 7, 10, 8, null, 12, 8, 7, null, 5, null,
  3, 7, 10, null, 15, null, 10, 7, 5, 10, 14, null, 17, null, 14, 10,
  12, null, 15, 12, null, 8, 12, null, 10, null, 14, 10, 15, null, null, null,
];
const BASS = [-21, -14, -12, -16, -21, -14, -16, -14]; // C G Am F C G F G

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let noise = null;
  let timer = null;
  let nextTime = 0;
  let beat = 0;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.55;
    musicBus.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone(freq, { at = 0, dur = 0.15, type = 'sine', vol = 0.2, slideTo, bus } = {}) {
    if (!ctx) return;
    const t = at || ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(bus || master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function shaker(at, vol) {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = noise;
    filter.type = 'highpass';
    filter.frequency.value = 6000;
    gain.gain.setValueAtTime(vol, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.07);
    src.connect(filter).connect(gain).connect(musicBus);
    src.start(at);
    src.stop(at + 0.1);
  }

  function schedule() {
    const eighth = 60 / 112 / 2;
    // After a background-tab pause, skip ahead so notes don't pile up.
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.25) {
      const step = beat % MELODY.length;
      const n = MELODY[step];
      if (n !== null) {
        tone(note(n), { at: nextTime, dur: 0.32, type: 'triangle', vol: 0.16, bus: musicBus });
        tone(note(n + 24), { at: nextTime, dur: 0.07, vol: 0.035, bus: musicBus });
      }
      const root = BASS[Math.floor(step / 8)];
      if (step % 4 === 0) tone(note(root), { at: nextTime, dur: 0.4, vol: 0.24, bus: musicBus });
      if (step % 4 === 2) tone(note(root + 7), { at: nextTime, dur: 0.25, vol: 0.16, bus: musicBus });
      shaker(nextTime, step % 2 ? 0.07 : 0.03);
      nextTime += eighth;
      beat += 1;
    }
  }

  return {
    unlock: ensure,
    setMuted(value) {
      muted = value;
      if (master) master.gain.setTargetAtTime(value ? 0 : 0.8, ctx.currentTime, 0.03);
    },
    startMusic() {
      if (!ensure() || timer) return;
      nextTime = ctx.currentTime + 0.05;
      beat = 0;
      schedule();
      timer = setInterval(schedule, 80);
    },
    stopMusic() {
      clearInterval(timer);
      timer = null;
    },
    play(name, detail = 1) {
      if (!ensure() || muted) return;
      const now = ctx.currentTime;
      if (name === 'star') {
        const base = 3 + Math.min(detail - 1, 8) * 2;
        tone(note(base + 12), { dur: 0.12, type: 'triangle', vol: 0.25 });
        tone(note(base + 19), { at: now + 0.07, dur: 0.2, type: 'triangle', vol: 0.22 });
      } else if (name === 'gold') {
        [3, 7, 10, 15, 19].forEach((n, i) => tone(note(n + 12), { at: now + i * 0.06, dur: 0.25, type: 'triangle', vol: 0.22 }));
      } else if (name === 'goldSpawn') {
        tone(note(19), { dur: 0.3, vol: 0.12, slideTo: note(31) });
      } else if (name === 'hit') {
        tone(220, { dur: 0.3, type: 'square', vol: 0.14, slideTo: 60 });
      } else if (name === 'warn') {
        tone(note(10), { dur: 0.09, type: 'square', vol: 0.07 });
        tone(note(10), { at: now + 0.14, dur: 0.09, type: 'square', vol: 0.07 });
      } else if (name === 'tick') {
        tone(note(15), { dur: 0.07, type: 'square', vol: 0.09 });
      } else if (name === 'count') {
        tone(note(3), { dur: 0.16, vol: 0.25 });
      } else if (name === 'go') {
        tone(note(15), { dur: 0.35, type: 'triangle', vol: 0.3 });
      } else if (name === 'end') {
        [15, 10, 7, 3].forEach((n, i) => tone(note(n), { at: now + i * 0.14, dur: 0.4, type: 'triangle', vol: 0.25 }));
      } else if (name === 'click') {
        tone(note(10), { dur: 0.08, vol: 0.18, slideTo: note(17) });
      }
    },
    dispose() {
      this.stopMusic();
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}
