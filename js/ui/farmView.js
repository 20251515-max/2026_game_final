import { COLORS } from './theme.js';
import { createPiece } from './assetImage.js';

// 딸기 농장의 밭, 도구, 자라는 딸기를 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/farm/)이 있으면 그림, 없으면 도형. 모두 (x, y)가 가운데인 컨테이너를 돌려준다.
const OUTLINE = COLORS.brown;
const LEAF = 0x5fae4a;
const BERRY = 0xe8505b;

// 크기 (그림을 넣어도 이 크기로 보인다)
export const PLOT = { width: 200, height: 150 }; // 밭 한 칸
export const PLANT = { width: 140, height: 130 }; // 밭 위의 딸기 포기
export const BERRY_SIZE = { width: 64, height: 70 }; // 따는 딸기 한 알
export const BASKET = { width: 200, height: 150 };

// 흙 밭 한 칸. watered: 물을 준 밭(조금 더 짙은 흙)
export function createSoil(scene, x, y, watered = false) {
  const key = watered ? 'farm_soil_wet' : 'farm_soil';
  return createPiece(scene, x, y, key, PLOT.width, PLOT.height, (g) => {
    g.fillStyle(watered ? 0x8a5a3b : 0xb07a52, 1).fillRoundedRect(-PLOT.width / 2, -PLOT.height / 2, PLOT.width, PLOT.height, 18);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-PLOT.width / 2, -PLOT.height / 2, PLOT.width, PLOT.height, 18);
    g.lineStyle(3, watered ? 0x6e4329 : 0x93633f, 1);
    [-40, 0, 40].forEach((dy) => g.lineBetween(-PLOT.width / 2 + 20, dy, PLOT.width / 2 - 20, dy)); // 이랑
  });
}

// 자라는 단계별 딸기 포기. stage: 'seed'(심은 씨앗) | 'sprout'(새싹) | 'flower'(꽃) | 'green'(초록 딸기) | 'ripe'(익은 포기, 딸기는 따로)
export const PLANT_STAGES = ['seed', 'sprout', 'flower', 'green', 'ripe'];
export function createPlant(scene, x, y, stage) {
  return createPiece(scene, x, y, `farm_plant_${stage}`, PLANT.width, PLANT.height, (g) => {
    if (stage === 'seed') {
      g.fillStyle(0x7a4e31, 1).fillEllipse(0, 30, 60, 22); // 덮은 흙
      g.fillStyle(0xf5e6c4, 1).fillEllipse(-10, 24, 8, 5).fillEllipse(8, 28, 8, 5);
      return;
    }
    // 줄기와 잎 (자랄수록 크게)
    const size = { sprout: 0.5, flower: 0.8, green: 1, ripe: 1 }[stage];
    g.lineStyle(5, 0x4c8a3a, 1).lineBetween(0, 40, 0, 40 - 60 * size);
    g.fillStyle(LEAF, 1);
    g.fillEllipse(-26 * size, 40 - 34 * size, 46 * size, 26 * size).fillEllipse(26 * size, 40 - 34 * size, 46 * size, 26 * size);
    if (stage !== 'sprout') g.fillEllipse(0, 40 - 62 * size, 40 * size, 24 * size);
    if (stage === 'flower') {
      g.fillStyle(0xffffff, 1);
      [0, 72, 144, 216, 288].forEach((deg) => {
        const a = Phaser.Math.DegToRad(deg);
        g.fillCircle(Math.cos(a) * 10, -22 + Math.sin(a) * 10, 8);
      });
      g.fillStyle(0xf6c94a, 1).fillCircle(0, -22, 6);
    }
    if (stage === 'green') {
      g.fillStyle(0x9fd36a, 1).fillTriangle(-14, -14, 14, -14, 0, 14).fillCircle(-7, -14, 8).fillCircle(7, -14, 8);
      g.lineStyle(2, OUTLINE, 0.7).strokeTriangle(-14, -14, 14, -14, 0, 14);
    }
  });
}

// 익은 딸기 한 알 (끌어서 바구니에 담는다)
export function createStrawberry(scene, x, y) {
  return createPiece(scene, x, y, 'farm_strawberry', BERRY_SIZE.width, BERRY_SIZE.height, (g) => drawBerry(g, 0, 0, 1));
}

function drawBerry(g, x, y, scale) {
  g.fillStyle(BERRY, 1).fillTriangle(x - 26 * scale, y - 12 * scale, x + 26 * scale, y - 12 * scale, x, y + 30 * scale);
  g.fillCircle(x - 13 * scale, y - 12 * scale, 14 * scale).fillCircle(x + 13 * scale, y - 12 * scale, 14 * scale);
  g.fillStyle(0xfff2b0, 1);
  [[-10, -6], [8, -8], [0, 6], [-6, 16], [10, 10]].forEach(([dx, dy]) => g.fillEllipse(x + dx * scale, y + dy * scale, 4 * scale, 6 * scale));
  g.fillStyle(LEAF, 1).fillTriangle(x - 14 * scale, y - 26 * scale, x + 14 * scale, y - 26 * scale, x, y - 14 * scale);
}

// 씨앗 봉투
export function createSeedBag(scene, x, y) {
  return createPiece(scene, x, y, 'farm_seed_bag', 90, 110, (g) => {
    g.fillStyle(0xf3dcae, 1).fillRoundedRect(-40, -50, 80, 100, 8);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-40, -50, 80, 100, 8);
    g.lineStyle(2, OUTLINE, 0.6).lineBetween(-40, -36, 40, -36);
    drawBerry(g, 0, 8, 0.8);
  });
}

// 물뿌리개
export function createWateringCan(scene, x, y) {
  return createPiece(scene, x, y, 'farm_watering_can', 140, 100, (g) => {
    g.lineStyle(10, 0x5aa9d6, 1).lineBetween(28, 0, 64, -30); // 물 나오는 대롱
    g.fillStyle(0x5aa9d6, 1).fillCircle(64, -30, 10);
    g.lineStyle(6, 0x3f86b0, 1).beginPath().arc(-8, -30, 26, Math.PI, 0).strokePath(); // 손잡이
    g.fillStyle(0x7fc4ea, 1).fillRoundedRect(-44, -24, 76, 62, 12);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-44, -24, 76, 62, 12);
  });
}

// 물방울 한 개 (물을 주는 동안 밭 위에 잠깐 보인다)
export function drawWaterDrop(g, x, y) {
  g.fillStyle(0x7fc4ea, 0.9).fillEllipse(x, y, 7, 11);
}

// 바구니. basket.setCount(n): 담은 딸기 수만큼 위에 딸기를 보여 준다 (최대 10알)
export function createBasket(scene, x, y) {
  const container = createPiece(scene, x, y, 'farm_basket', BASKET.width, BASKET.height, (g) => {
    g.fillStyle(0xc98a55, 1).fillRoundedRect(-90, -20, 180, 80, 16);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-90, -20, 180, 80, 16);
    g.lineStyle(2, 0xa86d3e, 1);
    for (let xx = -70; xx <= 70; xx += 20) g.lineBetween(xx, -18, xx, 58);
    g.lineStyle(6, 0xa86d3e, 1).beginPath().arc(0, -20, 70, Math.PI, 0).strokePath(); // 손잡이
  });
  const berries = scene.add.graphics();
  container.add(berries);
  container.setCount = (count) => {
    berries.clear();
    for (let i = 0; i < Math.min(count, 10); i++) {
      drawBerry(berries, -64 + (i % 5) * 32, -22 - Math.floor(i / 5) * 18, 0.55);
    }
  };
  container.setCount(0);
  return container;
}
