import { CONFIG } from '../config/gameConfig.js';
import { COLORS, addText } from './theme.js';
import { addImage, hasImage } from './assetImage.js';

// 장애물 피하기의 맵, 장애물, 아이템, 목적지를 그린다. 그림(dodge_…)이 있으면 그림, 없으면 도형.
// 화면 좌표의 바닥 높이. 스테이지 데이터의 y(바닥 위 높이)는 GROUND_Y - y로 바꿔 그린다.
export const GROUND_Y = 600;
const OUTLINE = COLORS.brown;

// 장애물 종류별 크기 (충돌 범위로도 쓴다)
const OBSTACLE_SIZE = {
  rock: { width: 70, height: 50 },
  bee: { width: 56, height: 44 },
};
// 장애물 그림 크기 (design.md). 충돌 범위는 위의 크기를 그대로 쓴다.
const OBSTACLE_IMAGE_SIZE = {
  rock: { width: 96, height: 72 },
  bee: { width: 80, height: 64 },
};

// 움직이지 않는 하늘 배경. 그림이 없으면 게임 바탕색(하늘색)이 보이므로 아무것도 그리지 않는다.
export function drawSky(scene) {
  return addImage(scene, 'dodge_sky', 0, 0, CONFIG.width, CONFIG.height, 0, 0);
}

export function drawGround(scene, length) {
  if (hasImage(scene, 'dodge_ground')) {
    // 바닥 그림을 높이 120에 맞춰 줄이거나 키운 뒤 맵 길이만큼 가로로 이어 붙인다 (고해상도 그림도 같은 크기로 보인다)
    const height = 720 - GROUND_Y;
    const scale = height / scene.textures.get('dodge_ground').getSourceImage().height;
    return scene.add.tileSprite(0, GROUND_Y, length, height, 'dodge_ground').setOrigin(0, 0).setTileScale(scale);
  }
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
  // 바닥에 놓인 돌은 그림 아래 끝을 바닥에, 벌은 그림 가운데를 장애물 가운데에 맞춘다
  const imageSize = OBSTACLE_IMAGE_SIZE[type];
  const onGround = type === 'rock';
  const image = addImage(scene, `dodge_${type}`, 0, onGround ? height / 2 : 0, imageSize.width, imageSize.height, 0.5, onGround ? 1 : 0.5);
  if (image) {
    piece.add(image);
    return piece;
  }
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
  const image = addImage(scene, 'dodge_star', x, y, 64, 64);
  if (image) return image;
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
  const image = addImage(scene, 'dodge_flag', x, GROUND_Y, 128, 192, 0.5, 1);
  if (image) return image;
  const g = scene.add.graphics({ x, y: GROUND_Y });
  g.lineStyle(6, OUTLINE, 1).lineBetween(0, 0, 0, -170);
  g.fillStyle(COLORS.pink, 1).fillTriangle(3, -170, 3, -120, 70, -145);
  g.lineStyle(3, OUTLINE, 1).strokeTriangle(3, -170, 3, -120, 70, -145);
  return g;
}

// 생명력 표시. 하트 그림(icon_heart_full / icon_heart_empty)이 둘 다 있으면 그림, 없으면 글자(♥ ♡).
// 돌려받은 것의 setLives(남은 수)로 바꾼다.
export function createLivesView(scene, x, y, max) {
  const view = scene.add.container(x, y).setDepth(450);
  const useImage = hasImage(scene, 'icon_heart_full') && hasImage(scene, 'icon_heart_empty');
  const label = addText(scene, useImage ? -50 : 0, 0, '', 'body');
  view.add(label);
  const hearts = useImage
    ? Array.from({ length: max }, (_, i) => scene.add.image(20 + i * 44, 0, 'icon_heart_full').setDisplaySize(40, 40))
    : [];
  view.add(hearts);
  view.setLives = (lives) => {
    if (useImage) {
      label.setText('생명력');
      hearts.forEach((heart, i) => heart.setTexture(i < lives ? 'icon_heart_full' : 'icon_heart_empty').setDisplaySize(40, 40));
    } else {
      label.setText(`생명력 ${'♥'.repeat(lives)}${'♡'.repeat(max - lives)}`);
    }
  };
  return view;
}
