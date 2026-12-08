import { CONFIG } from '../config/gameConfig.js';
import { COLORS, addText, drawLock } from './theme.js';
import { addImage } from './assetImage.js';
import { MAP_ROWS, MAP_COLUMNS } from '../data/minigameMapData.js';

// 미니게임 센터 지도 (design.md "미니게임 센터 지도"). 그림(bg_minigame_map, location_{게임 id})이 있으면 그림,
// 없으면 도형으로 그린다. 장소 자리는 data/minigameMapData.js
const TOP = 104; // 상단 바 아래
const PATH = 0xf3e2c0;
const PATH_WIDTH = 30;
const PATH_DROP = 20; // 길은 장소 가운데보다 조금 아래로 지나간다
const LEFT_TURN = 70;
const RIGHT_TURN = 1210;
const ICON = { width: 130, height: 110, y: -12 };
const ROOF_COLORS = { 1: 0xf283a9, 2: 0x7fb8e0, 3: 0xf6b53d }; // 해금 레벨별 지붕 색 (도형일 때)

export function drawMapBackground(scene) {
  const { width, height } = CONFIG;
  const image = addImage(scene, 'bg_minigame_map', 0, TOP, width, height - TOP, 0, 0);
  if (image) return image;
  const g = scene.add.graphics();
  // 위 언덕, 가운데 호숫가, 아래 들판
  g.fillStyle(0xc4e6b4, 1).fillRect(0, TOP, width, 200);
  g.fillStyle(0xb2dcb0, 1).fillEllipse(300, 140, 700, 120).fillEllipse(1000, 130, 760, 110);
  g.fillStyle(0xbfe6c8, 1).fillRect(0, 300, width, 195);
  g.fillStyle(COLORS.green, 1).fillRect(0, 495, width, height - 495);
  // 호숫가의 작은 연못 (장소 사이)
  [340, 620, 900].forEach((x) => {
    g.fillStyle(0x9fd3ef, 1).fillEllipse(x, 350, 120, 46);
    g.fillStyle(0xffffff, 0.6).fillEllipse(x - 22, 343, 30, 8);
  });
  // 길: 줄마다 가로로, 왼쪽(들판↔호숫가)과 오른쪽(호숫가↔언덕) 끝에서 위 줄로 이어진다. 아래 왼쪽이 입구
  const field = MAP_ROWS.field + PATH_DROP;
  const lake = MAP_ROWS.lake + PATH_DROP;
  const hill = MAP_ROWS.hill + PATH_DROP;
  const first = MAP_COLUMNS[0];
  const last = MAP_COLUMNS[MAP_COLUMNS.length - 1];
  const route = [
    [[first, height], [first, field]], // 입구
    [[LEFT_TURN, field], [last, field]],
    [[LEFT_TURN, field], [LEFT_TURN, lake]],
    [[LEFT_TURN, lake], [RIGHT_TURN, lake]],
    [[RIGHT_TURN, lake], [RIGHT_TURN, hill]],
    [[first, hill], [RIGHT_TURN, hill]],
  ];
  route.forEach(([[x1, y1], [x2, y2]]) => {
    g.lineStyle(PATH_WIDTH, PATH, 1).lineBetween(x1, y1, x2, y2);
    g.fillStyle(PATH, 1).fillCircle(x1, y1, PATH_WIDTH / 2).fillCircle(x2, y2, PATH_WIDTH / 2);
  });
  // 작은 나무와 꽃
  [[40, 180], [640, 150], [1240, 520], [40, 700]].forEach(([x, y]) => {
    g.fillStyle(0xa87a52, 1).fillRect(x - 6, y, 12, 26);
    g.fillStyle(0x7cc35a, 1).fillCircle(x, y - 4, 24);
  });
  [[340, 520], [620, 690], [900, 520], [1180, 690], [340, 270], [900, 270]].forEach(([x, y], i) => {
    g.fillStyle([COLORS.pink, 0xffd86b, 0xffffff][i % 3], 1);
    [[-5, 0], [5, 0], [0, -5], [0, 5]].forEach(([dx, dy]) => g.fillCircle(x + dx, y + dy, 4));
  });
  return g;
}

// 장소 하나: 장소 그림(없으면 작은 집 도형) + 나무 이름판. 잠기면 반투명 + 자물쇠 + 해금 조건
export function createMapPlace(scene, x, y, game, lockText = null) {
  const place = scene.add.container(x, y);
  const image = addImage(scene, `location_${game.id}`, 0, ICON.y, ICON.width, ICON.height);
  place.add(image ?? drawPlaceShape(scene, ROOF_COLORS[game.unlockLevel] ?? COLORS.pink));

  const sign = scene.add.graphics();
  sign.fillStyle(0x000000, 0.15).fillRoundedRect(-88, 52, 180, 38, 19);
  sign.fillStyle(0xf0c48a, 1).fillRoundedRect(-90, 48, 180, 38, 19);
  sign.fillStyle(0xffffff, 0.35).fillRoundedRect(-80, 52, 160, 10, 5);
  sign.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(-90, 48, 180, 38, 19);
  place.add([sign, addText(scene, 0, 67, game.name, 'small')]);

  if (lockText) {
    place.add(drawLock(scene, 0, ICON.y));
    place.add(addText(scene, 0, 104, lockText, 'small').setStroke('#FFFFFF', 4));
    place.setAlpha(0.6);
  }
  return place;
}

// 그림이 없을 때의 장소 도형: 둥근 창이 있는 작은 집
function drawPlaceShape(scene, roofColor) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.12).fillEllipse(0, 44, 130, 18);
  g.fillStyle(COLORS.cream, 1).fillRoundedRect(-50, -20, 100, 62, 10);
  g.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(-50, -20, 100, 62, 10);
  g.fillStyle(roofColor, 1).fillTriangle(-64, -16, 64, -16, 0, -66);
  g.lineStyle(3, COLORS.brown, 1).strokeTriangle(-64, -16, 64, -16, 0, -66);
  g.fillStyle(COLORS.brown, 1).fillRoundedRect(-14, 10, 28, 32, { tl: 12, tr: 12, bl: 0, br: 0 });
  g.fillStyle(COLORS.sky, 1).fillCircle(-30, 6, 9).fillCircle(30, 6, 9);
  g.lineStyle(2, COLORS.brown, 1).strokeCircle(-30, 6, 9).strokeCircle(30, 6, 9);
  return g;
}
