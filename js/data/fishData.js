// 낚시터 물고기 (spec.md "낚시터"). 클수록 점수가 높고 잡기 어렵다.
// size: 크기 이름, length: 잡았을 때 보여 주는 길이(px), points: 점수
// biteWindow: 진짜 입질 뒤 당기기 시작해야 하는 시간(초), reelTime: 끌어올릴 때까지 계속 눌러야 하는 시간(초)
export const FISHES = [
  { id: 'minnow', name: '피라미', size: '작음', length: 70, color: 0xa9c4d6, points: 5, biteWindow: 1.1, reelTime: 0.6 },
  { id: 'crucian', name: '붕어', size: '보통', length: 100, color: 0xc9a46b, points: 10, biteWindow: 0.9, reelTime: 1.0 },
  { id: 'carp', name: '잉어', size: '큼', length: 140, color: 0xd9824a, points: 20, biteWindow: 0.75, reelTime: 1.5 },
  { id: 'golden', name: '황금잉어', size: '아주 큼', length: 160, color: 0xf2c230, points: 40, biteWindow: 0.6, reelTime: 2.0 },
];

// 물의 깊이 구역 (화면 위쪽이 물가에서 멀고 깊다). weights: 구역에서 물고기가 나올 비율
export const ZONES = [
  { id: 'far', name: '깊은 곳', weights: { minnow: 0, crucian: 2, carp: 5, golden: 1.5 } },
  { id: 'middle', name: '중간', weights: { minnow: 2, crucian: 5, carp: 3, golden: 0.5 } },
  { id: 'near', name: '물가', weights: { minnow: 6, crucian: 3, carp: 1, golden: 0 } },
];

export function getFish(id) {
  return FISHES.find((f) => f.id === id);
}

// 구역의 비율대로 물고기 하나를 고른다
export function pickFish(zoneId) {
  const { weights } = ZONES.find((z) => z.id === zoneId);
  const total = FISHES.reduce((sum, f) => sum + weights[f.id], 0);
  let roll = Math.random() * total;
  return FISHES.find((f) => (roll -= weights[f.id]) < 0) || FISHES[0];
}
