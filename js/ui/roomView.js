import { CONFIG } from '../config/gameConfig.js';
import { TOP_BAR_HEIGHT } from './topBar.js';
import { getItemStyle } from './itemView.js';
import { addImage } from './assetImage.js';

// 우리 집 방(벽, 바닥)을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 벽지·바닥의 색과 무늬는 상점 아이콘(itemView)과 같은 정보를 쓴다.
const FLOOR_Y = 360;
// 벽에 거는 창문 그림(입양소 배경에서 떼어 냄). 벽지는 창문 둘레로 그대로 보인다. 왼쪽 상태 판을 피해 오른쪽에 둔다
const WINDOW = { x: 760, y: FLOOR_Y - 16, width: 440, height: 226 };

// room: { wallpaper: 벽지 아이템 id, floor: 바닥 아이템 id }. 돌려받은 것은 바꿀 때 destroy 후 다시 그린다.
// 벽지·바닥 그림(파일 이름 = 아이템 id, 1280×256 / 1280×360)이 있으면 그림, 없으면 도형
export function drawRoom(scene, room) {
  const { width, height } = CONFIG;
  const layer = scene.add.container(0, 0).setDepth(-1);
  const addPart = (itemId, y, h) => {
    const image = addImage(scene, itemId, 0, y, width, h, 0, 0);
    if (image) {
      layer.add(image);
      return;
    }
    const g = scene.add.graphics();
    drawArea(g, getItemStyle(itemId), 0, y, width, h);
    layer.add(g);
  };
  addPart(room.wallpaper, TOP_BAR_HEIGHT, FLOOR_Y - TOP_BAR_HEIGHT);
  addPart(room.floor, FLOOR_Y, height - FLOOR_Y);
  const windowImage = addImage(scene, 'room_window', WINDOW.x, WINDOW.y, WINDOW.width, WINDOW.height, 0.5, 1);
  if (windowImage) layer.add(windowImage);
  return layer;
}

// (x, y, w, h) 영역을 바탕색으로 칠하고 무늬를 반복해서 그린다
function drawArea(g, style, x, y, w, h) {
  g.fillStyle(style.color, 1).fillRect(x, y, w, h);
  g.fillStyle(style.accent ?? style.color, 1);
  switch (style.pattern) {
    case 'stripe':
      for (let px = x + 18; px < x + w; px += 60) g.fillRect(px, y, 24, h);
      break;
    case 'dot':
      for (let py = y + 30; py < y + h; py += 60) for (let px = x + 30; px < x + w; px += 60) g.fillCircle(px, py, 9);
      break;
    case 'star':
      for (let py = y + 50; py < y + h; py += 100) {
        for (let px = x + 60; px < x + w; px += 120) {
          g.fillTriangle(px - 14, py + 5, px + 14, py + 5, px, py - 16).fillTriangle(px - 14, py - 7, px + 14, py - 7, px, py + 14);
        }
      }
      break;
    case 'plank':
      g.lineStyle(3, style.accent, 1);
      for (let py = y + 40; py < y + h; py += 40) g.lineBetween(x, py, x + w, py);
      break;
    case 'check':
      for (let py = y, j = 0; py < y + h; py += 60, j++) {
        for (let px = x, i = 0; px < x + w; px += 60, i++) if ((i + j) % 2) g.fillRect(px, py, 60, 60);
      }
      break;
    case 'border':
      // 카펫: 바닥 가운데에 테두리 있는 깔개
      g.fillStyle(getItemStyle('floor_basic').color, 1).fillRect(x, y, w, h);
      g.fillStyle(style.color, 1).fillRoundedRect(x + 200, y + 30, w - 400, h - 60, 24);
      g.lineStyle(10, style.accent, 1).strokeRoundedRect(x + 220, y + 50, w - 440, h - 100, 16);
      break;
    default:
      break;
  }
}
