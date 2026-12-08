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
  // 하늘 (지평선 쪽이 밝다)
  g.fillStyle(COLORS.sky, 1).fillRect(0, 0, width, height);
  g.fillStyle(0xd6effa, 1).fillRect(0, 270, width, 120);
  // 구름
  [[260, 175, 1], [700, 150, 0.8], [1060, 200, 1.1]].forEach(([x, y, s]) => {
    g.fillStyle(0xffffff, 0.95);
    g.fillEllipse(x, y, 160 * s, 50 * s);
    g.fillEllipse(x - 40 * s, y - 15 * s, 80 * s, 60 * s);
    g.fillEllipse(x + 30 * s, y - 22 * s, 90 * s, 70 * s);
  });
  // 먼 언덕과 풀밭
  g.fillStyle(0x8cc97e, 1);
  g.fillEllipse(200, 395, 640, 150);
  g.fillEllipse(760, 405, 700, 130);
  g.fillEllipse(1200, 390, 560, 160);
  g.fillStyle(COLORS.green, 1).fillRect(0, 400, width, height - 400);
  g.fillStyle(0xbfe3af, 1);
  g.fillEllipse(330, 470, 360, 60);
  g.fillEllipse(960, 650, 420, 70);
  // 흙길: 아래쪽 큰길과 건물 앞으로 이어지는 갈림길
  const PATH = 0xf3e2c0;
  g.lineStyle(44, PATH, 1);
  g.beginPath();
  g.moveTo(-20, 690);
  g.lineTo(340, 660);
  g.lineTo(640, 690);
  g.lineTo(940, 660);
  g.lineTo(width + 20, 690);
  g.strokePath();
  [[190, 500, 250, 670], [490, 580, 460, 670], [790, 500, 820, 670], [1090, 580, 1110, 680]].forEach(([x1, y1, x2, y2]) => {
    g.lineStyle(32, PATH, 1).lineBetween(x1, y1, x2, y2);
    g.fillStyle(PATH, 1).fillCircle(x1, y1, 16).fillCircle(x2, y2, 16);
  });
  // 양 끝 나무
  [[40, 360, 1], [1240, 350, 1.1], [640, 360, 0.7]].forEach(([x, y, s]) => {
    g.fillStyle(0xa87a52, 1).fillRoundedRect(x - 10 * s, y, 20 * s, 60 * s, 6);
    g.fillStyle(0x7cc35a, 1);
    g.fillCircle(x, y - 10 * s, 46 * s);
    g.fillCircle(x - 32 * s, y + 10 * s, 32 * s);
    g.fillCircle(x + 32 * s, y + 10 * s, 32 * s);
    g.fillStyle(0x9fd77f, 1).fillCircle(x - 14 * s, y - 26 * s, 16 * s);
  });
  // 꽃 (분홍·노랑·흰색 점)
  const FLOWERS = [0xf5afbd, 0xffd86b, 0xffffff];
  [[60, 470], [330, 440], [600, 470], [660, 560], [960, 450], [1230, 470], [40, 620], [1240, 610], [640, 610], [330, 610]]
    .forEach(([x, y], i) => {
      g.fillStyle(FLOWERS[i % FLOWERS.length], 1);
      [[-6, 0], [6, 0], [0, -6], [0, 6]].forEach(([dx, dy]) => g.fillCircle(x + dx, y + dy, 5));
      g.fillStyle(0xf2a93b, 1).fillCircle(x, y, 4);
    });
  return g;
}

// 건물(지붕, 벽, 문)과 이름표. 기준점(0, 0)은 건물 그림의 가운데, size는 그림 한 변의 크기이다.
// 그림(정사각형, 아래 5% 여백)의 바닥 선(0.45 × size)에 나무 이름판을 걸친다.
const SIGN_HEIGHT = 44;
export function createBuildingView(scene, x, y, id, name, size = 300) {
  const building = scene.add.container(x, y);
  const foot = size * 0.45;

  const image = addImage(scene, `building_${id}`, 0, 0, size, size);
  if (image) {
    building.add(image);
  } else {
    // 도형 건물(바닥 y = 70)을 그림 크기에 맞춰 줄이고 바닥 선에 맞춘다
    const shape = drawBuildingShape(scene, id);
    const s = size / 300;
    building.add(shape.setScale(s).setPosition(0, foot - 70 * s));
  }

  // 나무 이름판 (그림자, 밝은 나무색, 윗면 빛, 갈색 테두리)
  const top = foot - 10;
  const sign = scene.add.graphics();
  sign.fillStyle(0x000000, 0.15).fillRoundedRect(-93, top + 4, 190, SIGN_HEIGHT, 22);
  sign.fillStyle(0xf0c48a, 1).fillRoundedRect(-95, top, 190, SIGN_HEIGHT, 22);
  sign.fillStyle(0xffffff, 0.35).fillRoundedRect(-85, top + 4, 170, 12, 6);
  sign.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(-95, top, 190, SIGN_HEIGHT, 22);
  building.add(sign);
  building.add(addText(scene, 0, top + SIGN_HEIGHT / 2, name, 'body'));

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
