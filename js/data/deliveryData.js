import { ANIMALS } from './animalData.js';

// 택배 배달 (spec.md "택배 배달"). 한 화면 마을 지도: 동물 친구 집 6채(동물마다 한 채), 우체국, 나무·돌 장애물.
// 좌표는 화면 좌표(1280×720), 지도는 MAP 안. 건물·장애물은 가운데 기준 크기(width, height)로 막힌다.
export const MAP = { left: 20, top: 100, right: 990, bottom: 710 };
export const HOUSE = { width: 150, height: 110 };
export const POST_OFFICE = { x: 505, y: 390, width: 170, height: 110 };
export const DOOR = { width: 70, height: 46 }; // 건물 아래쪽 문 앞: 여기에 들어가면 배달·택배 받기
export const START = { x: 505, y: 515 }; // 우체국 문 앞에서 시작

const HOUSE_SPOTS = [
  { x: 150, y: 170 }, { x: 505, y: 170 }, { x: 860, y: 170 },
  { x: 150, y: 580 }, { x: 505, y: 600 }, { x: 860, y: 580 },
];
// 집마다 사는 동물 (판마다 섞어서 집과 동물의 짝이 바뀐다)
export function makeHouses() {
  const species = Phaser.Utils.Array.Shuffle(ANIMALS.map((a) => a.id));
  return HOUSE_SPOTS.map((spot, i) => ({ ...spot, species: species[i] }));
}

export const OBSTACLES = [
  { type: 'tree', x: 320, y: 300 },
  { type: 'tree', x: 690, y: 300 },
  { type: 'tree', x: 60, y: 400 },
  { type: 'tree', x: 950, y: 400 },
  { type: 'rock', x: 300, y: 470 },
  { type: 'rock', x: 710, y: 470 },
  { type: 'tree', x: 330, y: 640 },
  { type: 'rock', x: 680, y: 655 },
];
export const OBSTACLE_SIZE = { tree: { width: 60, height: 60 }, rock: { width: 56, height: 42 } };

// 우체국에서 한 번에 받는 택배: 서로 다른 동물 count마리
export function makeParcels(count) {
  return Phaser.Utils.Array.Shuffle(ANIMALS.map((a) => a.id)).slice(0, count);
}
