// 초콜릿 공장 (spec.md "초콜릿 공장"). 초콜릿 종류마다 모양·색과 눌러야 하는 키가 정해져 있다.
// 부서진 초콜릿은 종류와 상관없이 SPACE(버리기)로 버린다.
export const CHOCOLATES = [
  { id: 'strawberry', name: '딸기', shape: 'heart', key: 'left', label: '←', color: 0xf28da0 },
  { id: 'milk', name: '밀크', shape: 'square', key: 'up', label: '↑', color: 0x9a6640 },
  { id: 'white', name: '화이트', shape: 'circle', key: 'right', label: '→', color: 0xfaf1df },
  { id: 'matcha', name: '말차', shape: 'star', key: 'down', label: '↓', color: 0x8fbf6a },
];
export const DISCARD = { key: 'space', label: 'SPACE', name: '버리기' };

export function getChocolate(id) {
  return CHOCOLATES.find((c) => c.id === id);
}

// 벨트에 올릴 초콜릿 하나: { id, broken }
export function pickChocolate(brokenChance) {
  return { id: Phaser.Utils.Array.GetRandom(CHOCOLATES).id, broken: Math.random() < brokenChance };
}
