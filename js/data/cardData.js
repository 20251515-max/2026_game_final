import { ANIMALS } from './animalData.js';
import { ITEMS } from './itemData.js';

// 짝꿍 카드 (spec.md "짝꿍 카드"). 카드 그림은 동물과 상점 아이템(음식·비누·장난감·가구)을 섞어 쓴다.
// picture: { type: 'animal' | 'item', id }
const ITEM_CATEGORIES = ['food', 'soap', 'toy', 'furniture'];
export const CARD_PICTURES = [
  ...ANIMALS.map((a) => ({ type: 'animal', id: a.id })),
  ...ITEMS.filter((i) => ITEM_CATEGORIES.includes(i.category)).map((i) => ({ type: 'item', id: i.id })),
];

// 라운드: 카드 수, 한 줄의 카드 수, 틀릴 수 있는 횟수(짝이 안 맞은 두 장 = 1번)
export const CARD_ROUNDS = [
  { cards: 8, columns: 4, mistakes: 6 },
  { cards: 12, columns: 4, mistakes: 10 },
  { cards: 16, columns: 4, mistakes: 14 },
];

// 라운드의 카드 그림을 무작위로 골라 두 장씩 만들고 섞는다 (매번 그림과 배치가 달라진다)
export function makeDeck(round) {
  const { Shuffle } = Phaser.Utils.Array;
  const pairs = Shuffle([...CARD_PICTURES]).slice(0, CARD_ROUNDS[round].cards / 2);
  return Shuffle([...pairs, ...pairs]);
}
