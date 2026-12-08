// 생일파티 (spec.md "생일파티"). 동물 친구가 원하는 파티 모습을 잠깐 보여 주면, 기억한 대로 소품을 자리에 놓는다.

// 시작할 때 동물 친구의 한마디 (스페이스바나 화면을 누르면 시작)
export const INTRO_LINES = [
  '오늘은 내 생일이야!\n내가 원하는 파티 모습대로 꾸며 줄래?',
];

// 소품. kind: 종류, color: 색이 있는 소품의 색 이름 (3라운드는 색까지 맞춰야 한다)
const COLORS = { red: { name: '빨강', value: 0xe8505b }, blue: { name: '파랑', value: 0x5aa9d6 }, yellow: { name: '노랑', value: 0xf6c94a } };
export const PROPS = [
  { id: 'cake', kind: 'cake', name: '케이크' },
  { id: 'garland', kind: 'garland', name: '가랜드' },
  { id: 'hat', kind: 'hat', name: '고깔모자' },
  ...Object.entries(COLORS).flatMap(([color, { name, value }]) => [
    { id: `balloon_${color}`, kind: 'balloon', name: `${name} 풍선`, color: value },
    { id: `gift_${color}`, kind: 'gift', name: `${name} 선물`, color: value },
  ]),
];

// 방의 자리. type에 따라 정답 모습에 어울리는 소품만 놓인다 (플레이어는 어느 자리에나 놓을 수 있다)
export const SPOTS = [
  { id: 'wall1', type: 'wall', x: 220, y: 200 },
  { id: 'wall2', type: 'wall', x: 470, y: 200 },
  { id: 'wall3', type: 'wall', x: 720, y: 200 },
  { id: 'table1', type: 'table', x: 390, y: 350 },
  { id: 'table2', type: 'table', x: 550, y: 350 },
  { id: 'floor1', type: 'floor', x: 170, y: 500 },
  { id: 'floor2', type: 'floor', x: 470, y: 510 },
  { id: 'floor3', type: 'floor', x: 770, y: 500 },
];
const FITS = { wall: ['garland', 'balloon'], table: ['cake', 'hat', 'gift'], floor: ['gift', 'balloon'] };

// 라운드: 놓을 소품 수, 쓰는 소품(선반에도 이것만 나온다), 보여 주는 시간(초)
export const ROUNDS = [
  { count: 3, props: ['cake', 'balloon_red', 'gift_blue'], showTime: 5 },
  { count: 4, props: ['cake', 'balloon_red', 'gift_blue', 'garland'], showTime: 5 },
  { count: 6, props: ['cake', 'garland', 'hat', 'balloon_red', 'balloon_blue', 'balloon_yellow', 'gift_red', 'gift_blue', 'gift_yellow'], showTime: 6 },
];
// 튜토리얼(연습): 소품 2개짜리 1라운드
export const TUTORIAL_ROUNDS = [
  { count: 2, props: ['cake', 'balloon_red'], showTime: 4 },
];

export function getProp(id) {
  return PROPS.find((p) => p.id === id);
}

// 라운드(ROUNDS의 한 항목)의 정답 모습 { 자리 id: 소품 id }. 쓰는 소품이 고루(되도록 겹치지 않게) 나오고, 소품마다 어울리는 자리에 놓인다.
export function makeTarget({ count, props }) {
  const { Shuffle, GetRandom } = Phaser.Utils.Array;
  const fitsSpot = (id, spot) => FITS[spot.type].includes(getProp(id).kind);
  for (;;) { // 자리가 모자라 못 놓으면 다시 고른다 (자리 8곳이라 몇 번 안에 된다)
    const picks = Shuffle([...props]).slice(0, count);
    while (picks.length < count) picks.push(GetRandom(props));
    picks.sort((a, b) => SPOTS.filter((s) => fitsSpot(a, s)).length - SPOTS.filter((s) => fitsSpot(b, s)).length); // 놓을 곳이 적은 소품부터
    const target = {};
    const ok = picks.every((id) => {
      const free = SPOTS.filter((s) => !target[s.id] && fitsSpot(id, s));
      if (free.length === 0) return false;
      target[GetRandom(free).id] = id;
      return true;
    });
    if (ok) return target;
  }
}
