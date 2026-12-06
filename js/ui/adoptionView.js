import { CONFIG } from '../config/gameConfig.js';
import { COLORS } from './theme.js';
import { addImage } from './assetImage.js';

// 입양소 배경과 동물 카드 (design.md "입양소"). 배경 그림 bg_adoption이 있으면 그림, 없으면 도형으로 그린다.
const WALL = 0xfde7ee;
const WALL_STRIPE = 0xfbd6e2;
const WOOD = 0xe0b07a;
const WOOD_DARK = 0xb98552;
const FLOOR_Y = 560;
const FLAG_COLORS = [COLORS.pink, 0xffd86b, COLORS.sky, COLORS.green];

export function drawAdoptionBackground(scene) {
  const image = addImage(scene, 'bg_adoption', 0, 0, CONFIG.width, CONFIG.height, 0, 0);
  if (image) return image;
  const { width, height } = CONFIG;
  const g = scene.add.graphics();
  // 줄무늬 벽
  g.fillStyle(WALL, 1).fillRect(0, 0, width, FLOOR_Y);
  g.fillStyle(WALL_STRIPE, 1);
  for (let x = 0; x < width; x += 80) g.fillRect(x, 0, 40, FLOOR_Y);
  // 벽 아래 나무 판
  g.fillStyle(WOOD, 1).fillRect(0, FLOOR_Y - 40, width, 40);
  g.fillStyle(WOOD_DARK, 1).fillRect(0, FLOOR_Y - 4, width, 4);
  // 나무 바닥
  g.fillStyle(0xeec495, 1).fillRect(0, FLOOR_Y, width, height - FLOOR_Y);
  g.lineStyle(3, WOOD_DARK, 0.5);
  for (let y = FLOOR_Y + 40; y < height; y += 40) g.lineBetween(0, y, width, y);
  for (let x = 120; x < width; x += 240) g.lineBetween(x, FLOOR_Y, x, FLOOR_Y + 40);
  // 위쪽 삼각 깃발 줄
  g.lineStyle(3, COLORS.brown, 1).lineBetween(0, 118, width, 118);
  for (let i = 0, x = 20; x < width; i += 1, x += 70) {
    g.fillStyle(FLAG_COLORS[i % FLAG_COLORS.length], 1).fillTriangle(x, 118, x + 50, 118, x + 25, 156);
  }
  return g;
}

// 동물 카드 틀: 크림 카드, 안쪽 흰 선, 아래 이름 판. 고르면 연두 굵은 테두리 (글자 "✓ 선택"은 장면이 함께 보여 준다)
export function drawAdoptionCard(g, width, height, selected) {
  const left = -width / 2;
  const top = -height / 2;
  g.clear();
  g.fillStyle(0x000000, 0.15).fillRoundedRect(left + 3, top + 7, width, height, 22);
  g.fillStyle(COLORS.cream, 1).fillRoundedRect(left, top, width, height, 22);
  g.fillStyle(0xffffff, 0.7).fillRoundedRect(left + 12, height / 2 - 72, width - 24, 58, 18); // 이름 판
  g.lineStyle(2, 0xffffff, 1).strokeRoundedRect(left + 7, top + 7, width - 14, height - 14, 17);
  g.lineStyle(selected ? 8 : 4, selected ? COLORS.green : COLORS.brown, 1).strokeRoundedRect(left, top, width, height, 22);
}
