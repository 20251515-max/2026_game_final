// 소리를 그때그때 합성하는 악기 함수 (음원 파일 없음, 저작권 걱정 없음. CREDITS.md).
// 모든 함수는 (ctx, out, 옵션)을 받는다. ctx는 AudioContext 또는 OfflineAudioContext, out은 소리를 보낼 노드.

export function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

// 소리 크기 조절 노드. 처음 값을 0으로 두어 소리가 시작되기 직전에 한 샘플이라도 크게 새지 않게 한다
function startGain(ctx, start) {
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.setValueAtTime(0.0001, start);
  return gain;
}

// 음 하나: 오실레이터 + 소리 크기 곡선(빠르게 올라갔다가 천천히 사라짐)
// harmonics: [[배수, 크기], ...] 맑은 종소리처럼 배음을 더할 때, slide: 끝날 때의 주파수(미끄러지는 소리)
export function tone(ctx, out, {
  freq, start, dur = 0.2, type = 'sine', vol = 0.3, attack = 0.005, slide = null, detune = 0, harmonics = null,
}) {
  const gain = startGain(ctx, start);
  gain.gain.linearRampToValueAtTime(vol, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  gain.connect(out);
  const parts = [[1, 1], ...(harmonics || [])];
  parts.forEach(([ratio, level]) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * ratio, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide * ratio, start + dur);
    osc.detune.value = detune;
    let node = osc;
    if (level !== 1) {
      node = ctx.createGain();
      node.gain.value = level;
      osc.connect(node);
    }
    node.connect(gain);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  });
}

// 천천히 올라오고 천천히 사라지는 부드러운 음 (배경음악의 화음 깔개)
export function pad(ctx, out, { freq, start, dur, vol = 0.05, cutoff = 1200 }) {
  const gain = startGain(ctx, start);
  const fade = Math.min(0.6, dur / 3);
  gain.gain.linearRampToValueAtTime(vol, start + fade);
  gain.gain.setValueAtTime(vol, start + dur - fade);
  gain.gain.linearRampToValueAtTime(0.0001, start + dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  filter.connect(gain);
  gain.connect(out);
  [-6, 6].forEach((cents) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    osc.detune.value = cents;
    osc.connect(filter);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  });
}

const noiseBuffers = new WeakMap();
function noiseBuffer(ctx) {
  if (!noiseBuffers.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return noiseBuffers.get(ctx);
}

// 바스락·찰싹·쉭 같은 잡음 소리. filter 종류와 주파수로 소리 색을 정하고, sweep이면 끝 주파수까지 미끄러진다
export function noise(ctx, out, {
  start, dur = 0.1, vol = 0.2, filter = 'bandpass', freq = 2000, q = 1, sweep = null, attack = 0.003,
}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, start);
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, start + dur);
  f.Q.value = q;
  const gain = startGain(ctx, start);
  gain.gain.linearRampToValueAtTime(vol, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f);
  f.connect(gain);
  gain.connect(out);
  src.start(start, Math.random() * 0.5);
  src.stop(start + dur + 0.05);
}

// 방 안에서 울리는 듯한 잔향 (짧게 사라지는 잡음으로 만든 울림)
export function createReverb(ctx, seconds = 2, decay = 3) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const data = impulse.getChannelData(c);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** decay;
  }
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;
  return convolver;
}

// 금관(트럼펫·호른) 느낌의 음: 톱니파 두 개를 살짝 어긋나게 겹치고, 소리 시작에 필터를 열었다 닫아 "빠-" 하고 부는 느낌을 낸다
export function brass(ctx, out, { freq, start, dur, vol = 0.05 }) {
  const gain = startGain(ctx, start);
  const release = 0.08;
  gain.gain.linearRampToValueAtTime(vol, start + 0.03);
  gain.gain.setValueAtTime(vol * 0.8, start + Math.max(0.04, dur - release));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur + release);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(freq * 1.5, start);
  filter.frequency.linearRampToValueAtTime(Math.min(freq * 6, 9000), start + 0.04);
  filter.frequency.exponentialRampToValueAtTime(Math.min(freq * 3, 6000), start + 0.25);
  filter.connect(gain);
  gain.connect(out);
  [-5, 5].forEach((cents) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    osc.detune.value = cents;
    osc.connect(filter);
    osc.start(start);
    osc.stop(start + dur + release + 0.05);
  });
}
