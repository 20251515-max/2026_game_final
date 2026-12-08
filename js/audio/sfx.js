import { midiToFreq, noise, tone } from './synth.js';

// 효과음 목록. 이름 → (ctx, out, t, options) 로 시각 t부터 소리를 합성한다.
// 장면은 sound.play('이름')만 부른다 (systems/sound.js). options.pitch: 반음 단위로 높이기 (콤보 등)
const bell = (ctx, out, t, midi, { dur = 0.5, vol = 0.14 } = {}) => tone(ctx, out, {
  freq: midiToFreq(midi), start: t, dur, vol, harmonics: [[2, 0.35], [3, 0.12], [4.2, 0.06]],
});
const soft = (ctx, out, t, midi, { dur = 0.2, vol = 0.14, type = 'triangle' } = {}) => tone(ctx, out, {
  freq: midiToFreq(midi), start: t, dur, vol, type,
});
const arpeggio = (ctx, out, t, notes, gap, options) => notes.forEach((m, i) => bell(ctx, out, t + i * gap, m, options));
const thud = (ctx, out, t, vol = 0.2) => {
  tone(ctx, out, { freq: 260, slide: 120, start: t, dur: 0.12, vol });
  noise(ctx, out, { start: t, dur: 0.05, vol: vol * 0.6, filter: 'lowpass', freq: 700 });
};

export const SFX = {
  // ── 공통 UI ──
  click: (ctx, out, t) => {
    tone(ctx, out, { freq: 620, slide: 940, start: t, dur: 0.08, vol: 0.16 });
    tone(ctx, out, { freq: 1240, start: t + 0.01, dur: 0.05, vol: 0.04, type: 'triangle' });
  },
  error: (ctx, out, t) => {
    soft(ctx, out, t, 64, { dur: 0.14, vol: 0.13 });
    soft(ctx, out, t + 0.13, 60, { dur: 0.22, vol: 0.13 });
  },

  // ── 상점·돌봄·성장 ──
  buy: (ctx, out, t) => {
    bell(ctx, out, t, 83, { dur: 0.12, vol: 0.13 });
    bell(ctx, out, t + 0.08, 88, { dur: 0.6, vol: 0.15 });
    noise(ctx, out, { start: t + 0.08, dur: 0.3, vol: 0.03, filter: 'highpass', freq: 7000 });
  },
  eat: (ctx, out, t) => {
    [0, 0.13, 0.26].forEach((d) => noise(ctx, out, { start: t + d, dur: 0.07, vol: 0.22, filter: 'lowpass', freq: 1100 }));
    tone(ctx, out, { freq: 700, slide: 1050, start: t + 0.42, dur: 0.18, vol: 0.12 });
  },
  wash: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.5, vol: 0.05, filter: 'highpass', freq: 3000, attack: 0.1 });
    for (let i = 0; i < 7; i += 1) {
      const f = 600 + Math.random() * 900;
      tone(ctx, out, { freq: f, slide: f * 1.7, start: t + i * 0.07, dur: 0.06, vol: 0.09 });
    }
  },
  play: (ctx, out, t) => {
    tone(ctx, out, { freq: 220, slide: 620, start: t, dur: 0.22, vol: 0.18 });
    tone(ctx, out, { freq: 330, slide: 880, start: t + 0.22, dur: 0.22, vol: 0.16 });
  },
  grow: (ctx, out, t) => {
    arpeggio(ctx, out, t, [72, 76, 79, 84, 88], 0.08, { dur: 0.6, vol: 0.12 });
    noise(ctx, out, { start: t, dur: 1.0, vol: 0.03, filter: 'highpass', freq: 6000, attack: 0.3 });
    [72, 76, 79].forEach((m) => soft(ctx, out, t + 0.45, m, { dur: 1.1, vol: 0.06 }));
  },
  levelup: (ctx, out, t) => {
    [67, 72, 76, 79].forEach((m, i) => soft(ctx, out, t + i * 0.1, m, { dur: 0.16, vol: 0.13 }));
    [72, 76, 79, 84].forEach((m) => soft(ctx, out, t + 0.42, m, { dur: 0.9, vol: 0.08 }));
    bell(ctx, out, t + 0.42, 96, { dur: 0.9, vol: 0.06 });
  },
  adopt: (ctx, out, t) => arpeggio(ctx, out, t, [76, 79, 84, 88], 0.1, { dur: 0.7, vol: 0.12 }),

  // ── 미니게임 결과 ──
  win: (ctx, out, t) => {
    [72, 76, 79].forEach((m, i) => soft(ctx, out, t + i * 0.12, m, { dur: 0.16, vol: 0.13 }));
    [79, 84].forEach((m) => soft(ctx, out, t + 0.38, m, { dur: 0.8, vol: 0.1 }));
    bell(ctx, out, t + 0.38, 88, { dur: 0.9, vol: 0.08 });
  },
  lose: (ctx, out, t) => {
    [67, 64, 60].forEach((m, i) => soft(ctx, out, t + i * 0.18, m, { dur: 0.24, vol: 0.12 }));
    tone(ctx, out, { freq: midiToFreq(59), slide: midiToFreq(55), start: t + 0.56, dur: 0.5, vol: 0.1, type: 'triangle' });
  },

  // ── 미니게임 공통 조작 ──
  pick: (ctx, out, t) => tone(ctx, out, { freq: 480, slide: 720, start: t, dur: 0.06, vol: 0.1 }),
  drop: (ctx, out, t) => thud(ctx, out, t, 0.16),
  place: (ctx, out, t) => {
    tone(ctx, out, { freq: 540, slide: 420, start: t, dur: 0.07, vol: 0.14, type: 'triangle' });
    noise(ctx, out, { start: t, dur: 0.04, vol: 0.08, freq: 1800 });
  },
  step: (ctx, out, t) => {
    bell(ctx, out, t, 88, { dur: 0.35, vol: 0.1 });
    bell(ctx, out, t + 0.08, 95, { dur: 0.45, vol: 0.08 });
  },
  correct: (ctx, out, t, { pitch = 0 } = {}) => bell(ctx, out, t, 84 + pitch, { dur: 0.4, vol: 0.13 }),
  wrong: (ctx, out, t) => {
    tone(ctx, out, { freq: 250, slide: 200, start: t, dur: 0.14, vol: 0.16, type: 'triangle' });
    tone(ctx, out, { freq: 210, slide: 160, start: t + 0.13, dur: 0.2, vol: 0.16, type: 'triangle' });
  },
  sell: (ctx, out, t) => {
    arpeggio(ctx, out, t, [79, 84, 88], 0.07, { dur: 0.4, vol: 0.11 });
    noise(ctx, out, { start: t + 0.15, dur: 0.25, vol: 0.03, filter: 'highpass', freq: 7000 });
  },
  pop: (ctx, out, t) => tone(ctx, out, { freq: 380, slide: 900, start: t, dur: 0.07, vol: 0.16 }),
  // 요리: 자르기, 밀기·펴기, 흔들기
  chop: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.05, vol: 0.18, filter: 'highpass', freq: 2500 });
    tone(ctx, out, { freq: 190, slide: 90, start: t, dur: 0.07, vol: 0.2 });
  },
  rub: (ctx, out, t) => noise(ctx, out, { start: t, dur: 0.14, vol: 0.06, freq: 900, sweep: 1500, q: 0.7, attack: 0.04 }),
  shake: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.04, vol: 0.07, filter: 'highpass', freq: 5000 });
    noise(ctx, out, { start: t + 0.06, dur: 0.04, vol: 0.05, filter: 'highpass', freq: 5500 });
  },
  // 딸기 농장
  plant: (ctx, out, t) => {
    thud(ctx, out, t, 0.14);
    tone(ctx, out, { freq: 600, slide: 900, start: t + 0.1, dur: 0.08, vol: 0.08 });
  },
  water: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.16, vol: 0.06, freq: 2600, sweep: 1600, q: 1.2, attack: 0.03 });
    const f = 900 + Math.random() * 500;
    tone(ctx, out, { freq: f, slide: f * 1.5, start: t + 0.05, dur: 0.05, vol: 0.05 });
  },
  ripe: (ctx, out, t) => bell(ctx, out, t, 91, { dur: 0.3, vol: 0.07 }),
  harvest: (ctx, out, t) => {
    tone(ctx, out, { freq: 420, slide: 900, start: t, dur: 0.07, vol: 0.15 });
    bell(ctx, out, t + 0.06, 84, { dur: 0.4, vol: 0.11 });
  },
  // 낚시터
  cast: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.3, vol: 0.09, freq: 700, sweep: 2800, q: 0.8, attack: 0.05 });
    tone(ctx, out, { freq: 520, slide: 160, start: t + 0.45, dur: 0.12, vol: 0.14 });
    noise(ctx, out, { start: t + 0.45, dur: 0.15, vol: 0.08, filter: 'lowpass', freq: 1500 });
  },
  nibble: (ctx, out, t) => tone(ctx, out, { freq: 1100, start: t, dur: 0.05, vol: 0.07 }),
  bite: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.25, vol: 0.18, filter: 'lowpass', freq: 1800, sweep: 500 });
    bell(ctx, out, t + 0.02, 81, { dur: 0.25, vol: 0.12 });
  },
  reel: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.025, vol: 0.07, filter: 'highpass', freq: 3500 });
    tone(ctx, out, { freq: 1500, start: t, dur: 0.02, vol: 0.03, type: 'square' });
  },
  catch: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.35, vol: 0.16, filter: 'lowpass', freq: 2200, sweep: 600 });
    arpeggio(ctx, out, t + 0.12, [76, 79, 84], 0.08, { dur: 0.5, vol: 0.11 });
  },
  miss: (ctx, out, t) => tone(ctx, out, { freq: 440, slide: 300, start: t, dur: 0.35, vol: 0.12, type: 'triangle' }),
  // 구름 바구니
  collect: (ctx, out, t) => bell(ctx, out, t, [79, 81, 84, 86, 88][Math.floor(Math.random() * 5)], { dur: 0.5, vol: 0.12 }),
  thunder: (ctx, out, t) => {
    noise(ctx, out, { start: t, dur: 0.8, vol: 0.28, filter: 'lowpass', freq: 500, sweep: 120, attack: 0.02 });
    tone(ctx, out, { freq: 80, slide: 50, start: t, dur: 0.5, vol: 0.15 });
  },
  // 짝꿍 카드
  flip: (ctx, out, t) => noise(ctx, out, { start: t, dur: 0.07, vol: 0.12, freq: 2500, sweep: 5000, q: 0.8 }),
  match: (ctx, out, t) => {
    bell(ctx, out, t, 79, { dur: 0.35, vol: 0.11 });
    bell(ctx, out, t + 0.1, 84, { dur: 0.5, vol: 0.12 });
  },
  clear: (ctx, out, t) => arpeggio(ctx, out, t, [72, 76, 79, 84], 0.09, { dur: 0.6, vol: 0.11 }),
  // 택배 배달
  parcel: (ctx, out, t) => {
    thud(ctx, out, t, 0.15);
    tone(ctx, out, { freq: 500, slide: 800, start: t + 0.08, dur: 0.08, vol: 0.1 });
  },
  deliver: (ctx, out, t) => {
    bell(ctx, out, t, 76, { dur: 0.5, vol: 0.13 });
    bell(ctx, out, t + 0.28, 72, { dur: 0.7, vol: 0.13 });
  },
  // 장애물 피하기
  jump: (ctx, out, t) => tone(ctx, out, { freq: 300, slide: 640, start: t, dur: 0.15, vol: 0.14, type: 'triangle' }),
  star: (ctx, out, t) => {
    bell(ctx, out, t, 91, { dur: 0.25, vol: 0.1 });
    bell(ctx, out, t + 0.06, 96, { dur: 0.35, vol: 0.09 });
  },
  hurt: (ctx, out, t) => {
    tone(ctx, out, { freq: 330, slide: 150, start: t, dur: 0.22, vol: 0.16, type: 'triangle' });
    noise(ctx, out, { start: t, dur: 0.08, vol: 0.12, filter: 'lowpass', freq: 900 });
  },
  // 생일파티
  party: (ctx, out, t) => {
    [0, 0.12, 0.2, 0.35].forEach((d) => noise(ctx, out, { start: t + d, dur: 0.06, vol: 0.14, filter: 'highpass', freq: 1500 }));
    SFX.win(ctx, out, t + 0.3);
  },
};
