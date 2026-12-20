// 音樂和音效：全部用瀏覽器即時合成，不需要音樂檔，也不用連網。
// 旋律是自己寫的簡單小曲。

const MUTE_KEY = 'claw.v1.muted';

// 每首歌：每格是八分音符；null 是休止。和弦每小節換一次（8 格）。
const SONGS = {
  // 夜市：五聲音階，輕快熱鬧
  school: {
    bpm: 132,
    wave: 'square',
    melody: [
      74, null, 76, null, 79, null, 76, 74, 71, null, 74, null, 76, null, null, null,
      79, null, 81, null, 79, 76, 74, null, 76, null, 74, 71, 74, null, null, null,
      81, null, 79, 81, 83, null, 81, 79, 76, null, 79, null, 81, null, null, null,
      79, 76, 74, null, 76, 74, 71, null, 69, null, 71, null, 74, null, null, null,
    ],
    bass: [50, 47, 43, 45, 50, 47, 43, 45],
    melodyGain: 0.05,
  },
  // 芝麻街：明亮、跳躍
  sesame: {
    bpm: 120,
    wave: 'triangle',
    melody: [
      72, null, 76, 79, null, 76, 72, null, 74, null, 77, 81, null, 77, 74, null,
      76, 79, 84, null, 81, 79, 76, null, 74, 76, 74, 71, 72, null, null, null,
      79, null, 77, 76, null, 74, 72, null, 77, null, 76, 74, null, 72, 71, null,
      72, 76, 79, null, 77, 74, 71, null, 72, null, 79, null, 72, null, null, null,
    ],
    bass: [48, 50, 52, 43, 48, 53, 43, 48],
    melodyGain: 0.09,
  },
};

const midiHz = (n) => 440 * 2 ** ((n - 69) / 12);

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let noiseBuf = null;
  let muted = localStorage.getItem(MUTE_KEY) === '1';

  let song = null;
  let step = 0;
  let nextTime = 0;
  let timer = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.8;
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 1;
    sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  /** 瀏覽器規定要使用者先點一下才能出聲音 */
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, start, dur, { type = 'sine', gain = 0.1, bus = sfxBus, slideTo = null, attack = 0.01, filter = null } = {}) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filter;
      osc.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(bus);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noise(start, dur, { gain = 0.05, bus = sfxBus, freq = 6000 } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  // ---------- 音樂 ----------

  function scheduleStep(time) {
    const s = song;
    const eighth = 60 / s.bpm / 2;
    const note = s.melody[step % s.melody.length];
    if (note != null) {
      tone(midiHz(note), time, eighth * 1.6, { type: s.wave, gain: s.melodyGain, bus: musicBus, filter: 2600 });
    }
    // 低音：每小節第 1、3、5、7 格
    const bar = Math.floor(step / 8) % s.bass.length;
    const inBar = step % 8;
    if (inBar % 2 === 0) {
      const root = s.bass[bar] - (inBar === 4 ? 0 : 12);
      tone(midiHz(root), time, eighth * 1.7, { type: 'triangle', gain: 0.12, bus: musicBus });
    }
    // 輕輕的節奏
    if (inBar % 2 === 1) noise(time, 0.05, { gain: 0.025, bus: musicBus, freq: 7000 });
    if (inBar === 0 || inBar === 4) tone(110, time, 0.12, { type: 'sine', gain: 0.12, bus: musicBus, slideTo: 50 });
  }

  function tick() {
    if (!ctx || !song) return;
    const eighth = 60 / song.bpm / 2;
    while (nextTime < ctx.currentTime + 0.15) {
      scheduleStep(nextTime);
      nextTime += eighth;
      step++;
    }
  }

  function startMusic(name) {
    stopMusic();
    if (!ensure()) return;
    song = SONGS[name];
    step = 0;
    nextTime = ctx.currentTime + 0.1;
    timer = setInterval(tick, 40);
  }

  function stopMusic() {
    clearInterval(timer);
    timer = 0;
    song = null;
  }

  // ---------- 音效 ----------

  const SFX = {
    // 爪子往下：馬達聲
    down(t) {
      tone(140, t, 1.5, { type: 'sawtooth', gain: 0.04, slideTo: 95, filter: 700, attack: 0.05 });
    },
    close(t) {
      noise(t, 0.06, { gain: 0.08, freq: 2000 });
      tone(330, t, 0.08, { type: 'square', gain: 0.04 });
    },
    up(t) {
      tone(95, t, 1.3, { type: 'sawtooth', gain: 0.04, slideTo: 150, filter: 700, attack: 0.05 });
    },
    slip(t) {
      tone(900, t, 0.45, { type: 'sine', gain: 0.09, slideTo: 260 });
    },
    release(t) {
      noise(t, 0.05, { gain: 0.07, freq: 2500 });
    },
    win(t) {
      [72, 76, 79, 84].forEach((n, i) => tone(midiHz(n), t + i * 0.09, 0.22, { type: 'square', gain: 0.06, filter: 3500 }));
      [88, 91, 96].forEach((n, i) => tone(midiHz(n), t + 0.4 + i * 0.07, 0.3, { type: 'sine', gain: 0.05 }));
    },
    miss(t) {
      tone(392, t, 0.3, { type: 'triangle', gain: 0.12, slideTo: 370 });
      tone(330, t + 0.32, 0.5, { type: 'triangle', gain: 0.12, slideTo: 294 });
    },
    almost(t) {
      tone(midiHz(76), t, 0.15, { type: 'triangle', gain: 0.12 });
      tone(midiHz(72), t + 0.16, 0.25, { type: 'triangle', gain: 0.12 });
      SFX.coin(t + 0.5);
    },
    coin(t) {
      tone(midiHz(95), t, 0.1, { type: 'square', gain: 0.04, filter: 5000 });
      tone(midiHz(100), t + 0.08, 0.35, { type: 'square', gain: 0.04, filter: 5000 });
    },
    complete(t) {
      [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => tone(midiHz(n), t + i * 0.12, 0.3, { type: 'square', gain: 0.06, filter: 3500 }));
    },
    // 代幣掉進投幣口
    insert(t) {
      tone(midiHz(88), t, 0.08, { type: 'square', gain: 0.05, filter: 6000 });
      tone(midiHz(93), t + 0.07, 0.12, { type: 'square', gain: 0.045, filter: 6000 });
      noise(t + 0.12, 0.08, { gain: 0.04, freq: 4000 });
      tone(midiHz(84), t + 0.2, 0.25, { type: 'triangle', gain: 0.08 });
    },
    click(t) {
      tone(1200, t, 0.04, { type: 'sine', gain: 0.04 });
    },
  };

  function sfx(name) {
    if (!ensure() || !SFX[name]) return;
    if (ctx.state === 'suspended') ctx.resume();
    SFX[name](ctx.currentTime + 0.01);
  }

  function setMuted(b) {
    muted = !!b;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* 忽略 */ }
    if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
  }

  return { unlock, startMusic, stopMusic, sfx, setMuted, isMuted: () => muted };
}
