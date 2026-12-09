import { brass, midiToFreq, noise, pad, tone } from './synth.js';

// 배경음악: 악보 파일 없이 그때그때 만들어 연주한다 (같은 곡이 계속 반복되는 느낌을 줄이려고).
// 4마디 구절 4개(A A B A')로 16마디를 만들고, 다 치면 화음 진행과 멜로디를 새로 만든다.
// 두 번째 16마디마다 조를 바꾸고(완전4도 위), 구간 사이에 멜로디 없이 쉬어 가는 마디를 둔다.

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const CHORDS = { I: 0, ii: 1, iii: 2, IV: 3, V: 4, vi: 5 }; // 음계에서 화음 뿌리음의 자리
const PROGRESSIONS = [
  ['I', 'V', 'vi', 'IV'], ['I', 'vi', 'IV', 'V'], ['IV', 'V', 'iii', 'vi'], ['I', 'IV', 'I', 'V'],
  ['vi', 'IV', 'I', 'V'], ['ii', 'V', 'I', 'vi'], ['I', 'iii', 'IV', 'V'], ['IV', 'I', 'ii', 'V'],
  ['I', 'vi', 'ii', 'V'], ['I', 'IV', 'ii', 'V'],
];

// 곡 두 개: village(마을·우리 집·상점 등, 동화 속 왈츠), game(미니게임, 축제 행진곡)
// beats: 한 마디 박 수, rhythms: 한 마디(8분음표 beats×2칸)를 나누는 길이(음수는 쉼표),
// strong: 이 칸마다 화음 구성음을 고른다(센박)
export const TRACKS = {
  village: {
    bpm: 138,
    beats: 3,
    root: 65, // F
    lead: 'celesta',
    strong: 2,
    rhythms: [[2, 2, 2], [4, 2], [3, 1, 2], [2, 1, 1, 2], [1, 1, 2, 2], [2, 4], [4, 1, 1], [2, -2, 2]],
    endings: [[4, 2], [6], [2, 4]],
    groove: 'waltz',
  },
  game: {
    bpm: 126,
    beats: 4,
    root: 58, // B♭ (취주악대가 즐겨 쓰는 조)
    lead: 'brass',
    strong: 4,
    rhythms: [[3, 1, 2, 2], [2, 2, 3, 1], [1, 1, 2, 2, 2], [3, 1, 3, 1], [2, 1, 1, 4], [4, 2, 2], [2, 2, 1, 1, 2], [2, -1, 1, 2, 2]],
    endings: [[2, 2, 4], [3, 1, 4], [4, 4]],
    groove: 'march',
  },
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// 음계 자리(0 = 으뜸음, 7 = 한 옥타브 위) → MIDI 음 높이
function scaleMidi(root, index) {
  const octave = Math.floor(index / 7);
  return root + octave * 12 + MAJOR[((index % 7) + 7) % 7];
}

// 화음 구성음의 음계 자리 (뿌리음, 3음, 5음)
const chordTones = (chord) => [0, 2, 4].map((k) => CHORDS[chord] + k);

// 한 마디 멜로디: [{ slot, len, index }] (slot·len은 8분음표 칸, index는 음계 자리)
function makeBar(track, chord, from, ending) {
  const rhythm = ending ? pick(track.endings) : pick(track.rhythms);
  const notes = [];
  let slot = 0;
  let current = from;
  rhythm.forEach((len, i) => {
    const length = Math.abs(len);
    if (len > 0) {
      const strong = slot % track.strong === 0;
      const last = ending && i === rhythm.length - 1;
      let index;
      if (strong || last) {
        // 센박과 구절 끝은 화음 구성음 중 가까운 음 (구절 끝은 화음의 뿌리음·3음만)
        const tones = chordTones(chord).flatMap((t) => [t + 7, t + 14]);
        const settle = [CHORDS[chord] % 7, (CHORDS[chord] + 2) % 7];
        const choices = last ? tones.filter((t) => settle.includes(t % 7)) : tones;
        // 가끔은 가장 가까운 음 대신 한 단계 먼 화음 음으로 뛰어 노래가 더 신나게 오르내리게 한다
        const sorted = [...choices].sort((p, q) => Math.abs(p - current) - Math.abs(q - current));
        index = !last && sorted.length > 1 && Math.random() < 0.3 ? sorted[1] : sorted[0];
      } else {
        // 여린박은 한두 칸 옮겨 가는 음. 4음·7음은 피해 부드럽게
        index = current + pick([-2, -1, -1, 1, 1, 2]);
        if (index % 7 === 3 || index % 7 === 6) index += index > current ? 1 : -1;
      }
      current = Phaser.Math.Clamp(index, 7, 16);
      notes.push({ slot, len: length, index: current });
    }
    slot += length;
  });
  return { notes, end: current };
}

function makePhrase(track, progression, from) {
  const bars = [];
  let current = from;
  progression.forEach((chord, i) => {
    const bar = makeBar(track, chord, current, i === progression.length - 1);
    bars.push({ chord, notes: bar.notes });
    current = bar.end;
  });
  return bars;
}

// A' 구절: A와 같되 마지막 마디를 뺀 곳의 음 한두 개를 한 칸씩 바꾼다
function vary(track, phrase) {
  const copy = phrase.map((bar) => ({ chord: bar.chord, notes: bar.notes.map((n) => ({ ...n })) }));
  for (let k = 0; k < 2; k += 1) {
    const bar = copy[Math.floor(Math.random() * (copy.length - 1))];
    const note = bar.notes.length ? pick(bar.notes) : null;
    if (note && note.slot % track.strong !== 0) note.index = Phaser.Math.Clamp(note.index + pick([-1, 1]), 7, 16);
  }
  return copy;
}

// 16마디(+ 쉬어 가는 2마디) 한 구간의 악보. 첫 마디는 심벌로 열고, 16번째 마디는 작은북으로 넘어간다
function makeSection(track, keyShift, rest) {
  const progA = pick(PROGRESSIONS);
  let progB = pick(PROGRESSIONS);
  while (progB === progA) progB = pick(PROGRESSIONS);
  const a = makePhrase(track, progA, 9);
  const b = makePhrase(track, progB, 11);
  const bars = [...a, ...vary(track, a), ...b, ...vary(track, a)];
  bars[0].open = true;
  bars[bars.length - 1].fill = true;
  if (rest) bars.push({ chord: 'IV', notes: [], rest: true }, { chord: 'V', notes: [], rest: true });
  return bars.map((bar) => ({ ...bar, root: track.root + keyShift }));
}

// ── 악기 ──
const LEAD = {
  // 첼레스타(맑은 종소리) + 같은 음을 부드럽게 받쳐 주는 플루트
  celesta: (ctx, out, freq, t, len) => {
    tone(ctx, out, { freq, start: t, dur: len + 0.7, vol: 0.07, attack: 0.003, harmonics: [[2, 0.35], [3, 0.1], [5.04, 0.04]] });
    tone(ctx, out, { freq: freq / 2, start: t, dur: len * 0.95 + 0.15, vol: 0.03, attack: 0.06, harmonics: [[2, 0.2], [3, 0.05]] });
  },
  // 금관 멜로디 + 한 옥타브 위 글로켄슈필이 반짝이게 겹친다
  brass: (ctx, out, freq, t, len) => {
    brass(ctx, out, { freq, start: t, dur: Math.max(0.1, len * 0.9), vol: 0.032 });
    tone(ctx, out, { freq: freq * 2, start: t, dur: 0.5, vol: 0.022, attack: 0.002, harmonics: [[2.76, 0.12], [5.4, 0.04]] });
  },
};

function bass(ctx, out, midi, t, dur, vol) {
  tone(ctx, out, { freq: midiToFreq(midi), start: t, dur, vol, type: 'triangle', attack: 0.01 });
}

// 심벌: 밝게 퍼지는 잡음
function cymbal(ctx, out, t, vol = 0.05) {
  noise(ctx, out, { start: t, dur: 1.4, vol, filter: 'highpass', freq: 6000 });
}

// 하프처럼 화음을 아래에서 위로 펼쳐 친다
function harp(ctx, out, triad, t, step) {
  triad.concat(triad[0] + 12, triad[1] + 12).forEach((m, i) => tone(ctx, out, {
    freq: midiToFreq(m + 12), start: t + i * step, dur: 1.2, vol: 0.03, harmonics: [[2, 0.15]],
  }));
}

// 쿵-짝-짝 왈츠: 1박 피치카토 베이스, 2·3박 가벼운 화음, 뒤에 현악 화음이 길게 깔린다
function playWaltz(ctx, out, track, bar, t, beat, triad, bassRoot, fifth) {
  triad.forEach((m) => pad(ctx, out, { freq: midiToFreq(m), start: t, dur: beat * 3, vol: 0.022, cutoff: 1500 }));
  bass(ctx, out, Math.random() < 0.7 ? bassRoot : fifth, t, beat * 0.9, 0.12);
  [1, 2].forEach((b) => triad.forEach((m) => tone(ctx, out, {
    freq: midiToFreq(m + 12), start: t + beat * b, dur: 0.22, vol: 0.016, type: 'triangle', attack: 0.004,
  })));
  if (bar.open) harp(ctx, out, triad, t, 0.06);
  if (bar.rest || bar.notes.length <= 2) harp(ctx, out, triad, t + beat, beat / 3);
}

// 축제 행진: 1·3박 큰북과 튜바, 2·4박 작은북과 금관 화음, 8분음표 찰랑이는 소리
function playMarch(ctx, out, track, bar, t, beat, triad, bassRoot, fifth) {
  const eighth = beat / 2;
  triad.forEach((m) => pad(ctx, out, { freq: midiToFreq(m), start: t, dur: beat * 4, vol: 0.012, cutoff: 1800 }));
  [[0, bassRoot], [4, fifth]].forEach(([slot, m]) => {
    tone(ctx, out, { freq: 110, slide: 45, start: t + slot * eighth, dur: 0.18, vol: 0.16 }); // 큰북
    tone(ctx, out, { freq: midiToFreq(m), start: t + slot * eighth, dur: eighth * 1.5, vol: 0.11, type: 'triangle', attack: 0.01, harmonics: [[2, 0.25]] }); // 튜바
  });
  [2, 6].forEach((slot) => {
    noise(ctx, out, { start: t + slot * eighth, dur: 0.12, vol: 0.07, filter: 'bandpass', freq: 1800, q: 0.7 }); // 작은북
    triad.forEach((m) => brass(ctx, out, { freq: midiToFreq(m + 12), start: t + slot * eighth, dur: 0.12, vol: 0.011 })); // 금관 화음
  });
  for (let slot = 1; slot < 8; slot += 2) noise(ctx, out, { start: t + slot * eighth, dur: 0.03, vol: 0.012, filter: 'highpass', freq: 8000 });
  if (bar.open) cymbal(ctx, out, t);
  if (bar.fill) {
    // 다음 구간으로 넘어가는 작은북 연타
    for (let k = 0; k < 4; k += 1) noise(ctx, out, { start: t + beat * 3 + k * (beat / 4), dur: 0.08, vol: 0.04 + k * 0.012, filter: 'bandpass', freq: 1800, q: 0.7 });
  }
  if (bar.rest) harp(ctx, out, triad, t, eighth / 2);
}

// 한 마디를 시각 t부터 연주하도록 예약한다
function playBar(ctx, out, track, bar, t) {
  const beat = 60 / track.bpm;
  const eighth = beat / 2;
  const chordRoot = scaleMidi(bar.root, CHORDS[bar.chord]);
  const triad = chordTones(bar.chord).map((i) => scaleMidi(bar.root - 12, i));
  const bassRoot = chordRoot - 24;
  const fifth = scaleMidi(bar.root - 24, CHORDS[bar.chord] + 4);

  if (track.groove === 'waltz') playWaltz(ctx, out, track, bar, t, beat, triad, bassRoot, fifth);
  else playMarch(ctx, out, track, bar, t, beat, triad, bassRoot, fifth);

  bar.notes.forEach((n) => {
    LEAD[track.lead](ctx, out, midiToFreq(scaleMidi(bar.root, n.index)), t + n.slot * eighth, n.len * eighth);
  });
}

// 한 곡을 연주하는 사람. 마디를 조금씩 미리 예약하고, stop()이면 천천히 소리를 줄이고 멈춘다.
// out: 마른 소리, send: 잔향으로 보낼 곳
export class MusicPlayer {
  constructor(ctx, out, send, trackId) {
    this.ctx = ctx;
    this.track = TRACKS[trackId];
    this.gain = ctx.createGain();
    this.gain.gain.value = 0.0001;
    this.gain.connect(out);
    if (send) this.gain.connect(send);
    this.bars = [];
    this.sectionCount = 0;
    this.timer = null;
  }

  nextBar() {
    if (this.bars.length === 0) {
      const keyShift = this.sectionCount % 2 === 1 ? 5 : 0;
      this.bars = makeSection(this.track, keyShift, this.sectionCount % 2 === 1);
      this.sectionCount += 1;
    }
    return this.bars.shift();
  }

  // until(초)까지의 마디를 예약한다
  scheduleUntil(until) {
    const barLength = (60 / this.track.bpm) * this.track.beats;
    while (this.nextTime < until) {
      playBar(this.ctx, this.gain, this.track, this.nextBar(), this.nextTime);
      this.nextTime += barLength;
    }
  }

  start() {
    const now = this.ctx.currentTime;
    this.nextTime = now + 0.1;
    this.gain.gain.setValueAtTime(0.0001, now);
    this.gain.gain.exponentialRampToValueAtTime(1, now + 1.5);
    const loop = () => {
      this.scheduleUntil(this.ctx.currentTime + 1.5);
      this.timer = setTimeout(loop, 300);
    };
    loop();
  }

  stop(fade = 0.8) {
    clearTimeout(this.timer);
    const now = this.ctx.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(Math.max(0.0001, this.gain.gain.value), now);
    this.gain.gain.exponentialRampToValueAtTime(0.0001, now + fade);
    setTimeout(() => this.gain.disconnect(), (fade + 0.2) * 1000);
  }
}

// 테스트용: 곡 seconds초를 소리 없이 미리 만들어 본다 (OfflineAudioContext)
export function renderOffline(trackId, seconds, sampleRate = 22050) {
  const ctx = new OfflineAudioContext(2, Math.floor(seconds * sampleRate), sampleRate);
  const player = new MusicPlayer(ctx, ctx.destination, null, trackId);
  player.gain.gain.value = 1;
  player.nextTime = 0;
  player.scheduleUntil(seconds);
  return ctx.startRendering();
}
