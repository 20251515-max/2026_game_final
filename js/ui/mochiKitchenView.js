import { DOUGHS, TOPPINGS } from '../data/mochiData.js';
import { COLORS } from './theme.js';
import { addImage } from './assetImage.js';
import { drawFruitShape } from './mochiView.js';

// 모찌 공장 주방 도구와 만드는 중인 재료를 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/mochi/)이 있으면 그림, 없으면 도형. 모두 (x, y)가 가운데인 컨테이너를 돌려준다.
// 컨테이너 크기(setSize)는 끌기 판정 범위로 쓴다.
// 반죽 그림(mochi_dough_ball, mochi_dough_flap)은 흰색으로 그리고 게임이 반죽 색을 입힌다(tint).
const OUTLINE = COLORS.brown;
const FRUIT_CENTER_Y = -42; // drawFruitShape 도형의 가운데

function doughColor(doughId) {
  return DOUGHS.find((d) => d.id === doughId).color;
}

// 그림 또는 도형 한 장을 담은 컨테이너
function piece(scene, x, y, key, width, height, drawShape, tint = null, flipX = false) {
  const container = scene.add.container(x, y).setSize(width, height);
  const image = addImage(scene, key, 0, 0, width, height);
  if (image) {
    if (tint !== null) image.setTint(tint);
    image.setFlipX(flipX);
    container.add(image);
  } else {
    const g = scene.add.graphics();
    drawShape(g);
    container.add(g);
  }
  return container;
}

// 반죽 그릇 (그릇 + 동그란 반죽)
export function createDoughBowl(scene, x, y, doughId) {
  const container = scene.add.container(x, y).setSize(130, 110);
  const bowl = addImage(scene, 'mochi_tool_bowl', 0, 10, 130, 90);
  if (bowl) {
    container.add(bowl);
  } else {
    const g = scene.add.graphics();
    g.fillStyle(0xbfe0f2, 1).slice(0, 0, 62, 0, Math.PI, false).fillPath();
    g.lineStyle(3, OUTLINE, 1).slice(0, 0, 62, 0, Math.PI, false).strokePath();
    container.add(g);
  }
  const ball = createDoughBall(scene, 0, -8, doughId).setScale(0.6);
  container.add(ball);
  return container;
}

// 동그란 반죽 (밀기 전)
export function createDoughBall(scene, x, y, doughId) {
  const color = doughColor(doughId);
  return piece(scene, x, y, 'mochi_dough_ball', 120, 96, (g) => {
    g.fillStyle(color, 1).fillEllipse(0, 0, 120, 96);
    g.lineStyle(4, OUTLINE, 1).strokeEllipse(0, 0, 120, 96);
  }, color);
}

// 납작하게 민 반죽의 반쪽 자락. side -1: 왼쪽 반쪽, 1: 오른쪽 반쪽.
// 컨테이너 가운데는 자락의 가운데이고, 평평한 쪽(가운데를 보는 쪽)은 x = -side × FLAP.width / 2 이다.
export const FLAP = { width: 140, height: 160 };
export function createDoughFlap(scene, x, y, doughId, side) {
  const color = doughColor(doughId);
  return piece(scene, x, y, 'mochi_dough_flap', FLAP.width, FLAP.height, (g) => {
    const cx = -side * FLAP.width / 2; // 반죽(타원) 가운데 = 평평한 쪽
    const start = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    const points = [];
    for (let i = 0; i <= 24; i++) {
      const angle = start + (Math.PI * i) / 24;
      points.push({ x: cx + Math.cos(angle) * FLAP.width, y: Math.sin(angle) * FLAP.height / 2 });
    }
    g.fillStyle(color, 1).fillPoints(points, true);
    g.lineStyle(4, OUTLINE, 1).strokePoints(points, true);
  }, color, side === 1);
}

// 밀대 (가로)
export function createRollingPin(scene, x, y) {
  return piece(scene, x, y, 'mochi_tool_pin', 280, 56, (g) => {
    g.fillStyle(0xc98a55, 1).fillRoundedRect(-140, -10, 50, 20, 8).fillRoundedRect(90, -10, 50, 20, 8);
    g.fillStyle(0xf0c99a, 1).fillRoundedRect(-95, -24, 190, 48, 20);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-95, -24, 190, 48, 20)
      .strokeRoundedRect(-140, -10, 50, 20, 8).strokeRoundedRect(90, -10, 50, 20, 8);
  });
}

// 도마
export function createCuttingBoard(scene, x, y) {
  return piece(scene, x, y, 'mochi_tool_board', 320, 210, (g) => {
    g.fillStyle(0xe6b980, 1).fillRoundedRect(-160, -105, 320, 210, 24);
    g.lineStyle(4, OUTLINE, 1).strokeRoundedRect(-160, -105, 320, 210, 24);
    g.lineStyle(2, 0xc98a55, 0.6).lineBetween(-120, -60, 120, -60).lineBetween(-130, 50, 110, 50);
  });
}

// 과일. cut: true면 손질한 과일(조각 3개)
export function createFruit(scene, x, y, fruitId, { cut = false } = {}) {
  const key = cut ? `mochi_fruit_cut_${fruitId}` : `mochi_fruit_whole_${fruitId}`;
  return piece(scene, x, y, key, 120, 120, (g) => {
    const pieces = cut ? [[-36, 0.85], [0, 0.85], [36, 0.85]] : [[0, 2]]; // [가로 위치, 크기]
    pieces.forEach(([dx, scale]) => {
      g.save();
      g.translateCanvas(dx, 0);
      g.scaleCanvas(scale, scale);
      g.translateCanvas(0, -FRUIT_CENTER_Y);
      drawFruitShape(g, fruitId);
      g.restore();
    });
  });
}

// 토핑 통 (초콜릿, 설탕가루)
export function createShaker(scene, x, y, toppingId) {
  const color = TOPPINGS.find((t) => t.id === toppingId).color;
  return piece(scene, x, y, `mochi_tool_shaker_${toppingId}`, 80, 120, (g) => {
    g.fillStyle(0xf7f1e6, 1).fillRoundedRect(-34, -30, 68, 86, 14);
    g.fillStyle(color, 1).fillRoundedRect(-26, -6, 52, 54, 10);
    g.fillStyle(0xd9a3b0, 1).fillRoundedRect(-30, -58, 60, 30, 10);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-34, -30, 68, 86, 14).strokeRoundedRect(-30, -58, 60, 30, 10);
    g.fillStyle(OUTLINE, 1).fillCircle(-12, -48, 3).fillCircle(0, -48, 3).fillCircle(12, -48, 3);
  });
}

// 뿌린 토핑 한 알 (흔드는 동안 모찌 위에 쌓인다)
export function drawSprinkle(g, toppingId, x, y) {
  const color = TOPPINGS.find((t) => t.id === toppingId).color;
  g.fillStyle(color, 1).fillCircle(x, y, 5);
  g.lineStyle(1, OUTLINE, 0.5).strokeCircle(x, y, 5);
}

// 진행 막대. gauge.setValue(0~1)
export function createGauge(scene, x, y, width = 300) {
  const container = scene.add.container(x, y);
  const g = scene.add.graphics();
  container.add(g);
  container.setValue = (value) => {
    const v = Phaser.Math.Clamp(value, 0, 1);
    g.clear();
    g.fillStyle(0xffffff, 1).fillRoundedRect(-width / 2, -12, width, 24, 12);
    if (v > 0) g.fillStyle(COLORS.green, 1).fillRoundedRect(-width / 2, -12, Math.max(24, width * v), 24, 12);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-width / 2, -12, width, 24, 12);
  };
  container.setValue(0);
  return container;
}
