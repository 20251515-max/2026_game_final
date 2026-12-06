import { CONFIG } from '../config/gameConfig.js';
import { COLORS } from './theme.js';
import { addImage } from './assetImage.js';

// 상점 배경과 상품 카드 (design.md "상점"). 배경 그림 bg_shop이 있으면 그림, 없으면 도형으로 그린다.
const AWNING_TOP = 104;
const AWNING_HEIGHT = 34;
const STRIPE = 64;
const FLOOR_Y = 640;

export function drawShopBackground(scene) {
  const image = addImage(scene, 'bg_shop', 0, 0, CONFIG.width, CONFIG.height, 0, 0);
  if (image) return image;
  const { width, height } = CONFIG;
  const g = scene.add.graphics();
  // 크림색 벽과 연한 격자무늬
  g.fillStyle(0xfff6e6, 1).fillRect(0, 0, width, FLOOR_Y);
  g.fillStyle(0xfbe9cf, 1);
  for (let x = 0; x < width; x += 60) for (let y = AWNING_TOP; y < FLOOR_Y; y += 60) if ((x + y) % 120 === 0) g.fillRect(x, y, 60, 60);
  // 나무 바닥
  g.fillStyle(0xeec495, 1).fillRect(0, FLOOR_Y, width, height - FLOOR_Y);
  g.lineStyle(3, 0xb98552, 0.6).lineBetween(0, FLOOR_Y, width, FLOOR_Y);
  // 위쪽 분홍·흰 줄무늬 차양 (아래가 물결 모양)
  for (let x = 0, i = 0; x < width; x += STRIPE, i += 1) {
    g.fillStyle(i % 2 === 0 ? COLORS.pink : 0xffffff, 1);
    g.fillRect(x, AWNING_TOP, STRIPE, AWNING_HEIGHT);
    g.fillCircle(x + STRIPE / 2, AWNING_TOP + AWNING_HEIGHT, STRIPE / 2);
  }
  g.lineStyle(3, COLORS.brown, 0.5).lineBetween(0, AWNING_TOP + 2, width, AWNING_TOP + 2);
  return g;
}

// 상품 카드 틀: 크림 카드 + 그림자 + 안쪽 흰 선 + 가격 판. 보유 중이면 연두 굵은 테두리
export function drawShopCard(g, width, height, owned) {
  const left = -width / 2;
  const top = -height / 2;
  g.fillStyle(0x000000, 0.15).fillRoundedRect(left + 3, top + 7, width, height, 22);
  g.fillStyle(COLORS.cream, 1).fillRoundedRect(left, top, width, height, 22);
  g.lineStyle(2, 0xffffff, 1).strokeRoundedRect(left + 7, top + 7, width - 14, height - 14, 17);
  g.fillStyle(0xffffff, 0.85).fillRoundedRect(-60, 37, 120, 28, 14); // 가격 판 (가격 글자 y = 50)
  g.lineStyle(owned ? 8 : 4, owned ? COLORS.green : COLORS.brown, 1).strokeRoundedRect(left, top, width, height, 22);
}
