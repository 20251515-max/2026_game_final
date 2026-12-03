import { CONFIG } from '../config/gameConfig.js';
import { COLORS, addText } from './theme.js';
import { addImage } from './assetImage.js';

// 마을과 시작 화면의 배경, 건물을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.

const ROOF_COLORS = {
  adoption: COLORS.pink,
  home: COLORS.brown,
  center: COLORS.green,
  shop: COLORS.pink,
};

// 배경 그림(1280×720)이 있으면 그림, 없으면 도형
function addBackground(scene, key) {
  return addImage(scene, key, 0, 0, CONFIG.width, CONFIG.height, 0, 0);
}

export function drawTitleBackground(scene) {
  const image = addBackground(scene, 'bg_title');
  if (image) return image;
  const { width, height } = CONFIG;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.green, 1);
  g.fillEllipse(width / 2, height + 40, width * 1.4, 360);
  return g;
}

export function drawVillageBackground(scene) {
  const image = addBackground(scene, 'bg_village');
  if (image) return image;
  const { width, height } = CONFIG;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.cream, 0.9);
  g.fillEllipse(300, 190, 180, 60);
  g.fillEllipse(980, 170, 220, 70);
  g.fillStyle(COLORS.green, 1);
  g.fillRect(0, 380, width, height - 380);
  g.fillEllipse(260, 390, 700, 120);
  g.fillEllipse(1000, 390, 760, 120);
  return g;
}

// 건물(지붕, 벽, 문)과 이름표. 기준점(0, 0)은 건물 벽 위쪽 가운데 근처이다.
export function createBuildingView(scene, x, y, id, name) {
  const building = scene.add.container(x, y);

  // 건물 그림(300×300)이 있으면 바닥 가운데를 도형 건물의 바닥(y = 70)에 맞춰 놓는다
  const image = addImage(scene, `building_${id}`, 0, 76, 300, 300, 0.5, 1);
  building.add(image ?? drawBuildingShape(scene, id));

  const sign = scene.add.graphics();
  sign.fillStyle(COLORS.cream, 1);
  sign.fillRoundedRect(-95, 84, 190, 44, 22);
  sign.lineStyle(3, COLORS.brown, 1);
  sign.strokeRoundedRect(-95, 84, 190, 44, 22);
  building.add(sign);
  building.add(addText(scene, 0, 106, name, 'body'));

  return building;
}

// 그림이 없을 때의 건물 도형 (지붕, 벽, 문)
function drawBuildingShape(scene, id) {
  const g = scene.add.graphics();
  g.fillStyle(ROOF_COLORS[id], 1);
  g.fillTriangle(-125, -50, 125, -50, 0, -140);
  g.lineStyle(4, COLORS.brown, 1);
  g.strokeTriangle(-125, -50, 125, -50, 0, -140);
  g.fillStyle(COLORS.cream, 1);
  g.fillRoundedRect(-100, -50, 200, 120, 12);
  g.strokeRoundedRect(-100, -50, 200, 120, 12);
  g.fillStyle(COLORS.brown, 1);
  g.fillRoundedRect(-24, 10, 48, 60, { tl: 20, tr: 20, bl: 0, br: 0 });
  return g;
}
