import { CONFIG } from '../config/gameConfig.js';
import { COLORS } from './theme.js';
import { TOP_BAR_HEIGHT } from './topBar.js';

// 우리 집 방(벽, 바닥)을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
const FLOOR_Y = 360;
const FLOOR_COLOR = 0xe8c9a0;

export function drawRoom(scene) {
  const { width, height } = CONFIG;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.cream, 1);
  g.fillRect(0, TOP_BAR_HEIGHT, width, FLOOR_Y - TOP_BAR_HEIGHT);
  g.fillStyle(FLOOR_COLOR, 1);
  g.fillRect(0, FLOOR_Y, width, height - FLOOR_Y);
  return g;
}
