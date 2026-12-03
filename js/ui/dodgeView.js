import { COLORS } from './theme.js';

// 장애물 피하기의 맵, 장애물, 아이템, 목적지를 도형으로 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 화면 좌표의 바닥 높이. 스테이지 데이터의 y(바닥 위 높이)는 GROUND_Y - y로 바꿔 그린다.
export const GROUND_Y = 600;
const OUTLINE = COLORS.brown;

// 장애물 종류별 크기 (충돌 범위로도 쓴다)
const OBSTACLE_SIZE = {
  rock: { width: 70, height: 50 },
  bee: { width: 56, height: 44 },
};

export function drawGround(scene, length) {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.green, 1).fillRect(0, GROUND_Y, length, 720 - GROUND_Y);
  g.lineStyle(4, OUTLINE, 1).lineBetween(0, GROUND_Y, length, GROUND_Y);
  // 거리감이 느껴지도록 풀포기를 반복해서 그린다
  g.fillStyle(0x86b87a, 1);
  for (let x = 60; x < length; x += 180) g.fillTriangle(x - 10, GROUND_Y, x + 10, GROUND_Y, x, GROUND_Y - 18);
  return g;
}

// 장애물 하나. 돌려받은 컨테이너의 위치가 장애물 가운데이고, width/height가 충돌 범위다.
export function createObstacle(scene, type, x, y) {
  const { width, height } = OBSTACLE_SIZE[type];
  const piece = scene.add.container(x, y).setSize(width, height);
  const g = scene.add.graphics();
  if (type === 'rock') {
    g.fillStyle(0xa7a29a, 1).fillEllipse(0, 4, width, height + 8);
    g.lineStyle(3, OUTLINE, 1).strokeEllipse(0, 4, width, height + 8);
    g.fillStyle(0xc8c3bb, 1).fillEllipse(-12, -6, 20, 10);
  } else {
    g.fillStyle(0xffffff, 0.8).fillEllipse(-8, -22, 24, 18).fillEllipse(10, -22, 24, 18);
    g.fillStyle(0xf6b53d, 1).fillEllipse(0, 0, width, height - 6);
    g.fillStyle(OUTLINE, 1).fillRect(-8, -18, 7, 36).fillRect(8, -18, 7, 36);
    g.lineStyle(3, OUTLINE, 1).strokeEllipse(0, 0, width, height - 6);
  }
  piece.add(g);
  return piece;
}

export function createItem(scene, x, y) {
  const g = scene.add.graphics({ x, y });
  const points = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 9 : 22;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  g.fillStyle(0xfff2a8, 1).fillPoints(points, true);
  g.lineStyle(3, 0xf6b53d, 1).strokePoints(points, true);
  return g;
}

// 목적지 깃발 (x: 깃대 위치)
export function createGoalFlag(scene, x) {
  const g = scene.add.graphics({ x, y: GROUND_Y });
  g.lineStyle(6, OUTLINE, 1).lineBetween(0, 0, 0, -170);
  g.fillStyle(COLORS.pink, 1).fillTriangle(3, -170, 3, -120, 70, -145);
  g.lineStyle(3, OUTLINE, 1).strokeTriangle(3, -170, 3, -120, 70, -145);
  return g;
}
