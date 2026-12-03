import { CONFIG } from '../config/gameConfig.js';
import { TOP_BAR_HEIGHT } from './topBar.js';
import { drawItemIcon } from './itemView.js';

// 우리 집에 놓은 가구를 그린다. 지금은 상점 아이콘을 크게 그리고, 나중에 이미지로 바꿀 때는 이 파일만 고친다.
const SCALE = 1.4;
const SIZE = 100 * SCALE; // 누르고 끌 수 있는 범위

// 가구를 둘 수 있는 범위 (가구 가운데 기준). 위쪽 바 아래, 화면 안
const BOUNDS = {
  left: SIZE / 2,
  right: CONFIG.width - SIZE / 2,
  top: TOP_BAR_HEIGHT + SIZE / 2,
  bottom: CONFIG.height - SIZE / 2,
};

// 새로 놓는 가구가 처음 나타나는 자리 (동물 왼쪽 바닥)
export const FURNITURE_START = { x: 330, y: 470 };

// 벽지·바닥(-1)보다 앞, 동물과 버튼(0)보다 뒤
const DEPTH = -0.5;

export function createFurniture(scene, x, y, itemId) {
  const piece = scene.add.container(x, y, [drawItemIcon(scene, 0, 0, itemId)]).setScale(SCALE).setDepth(DEPTH);
  piece.setSize(100, 100).setInteractive({ useHandCursor: true, draggable: true });
  return piece;
}

// 끌어 놓을 때 화면 밖으로 나가지 않게 위치를 맞춘다
export function clampFurniture(x, y) {
  return {
    x: Math.round(Phaser.Math.Clamp(x, BOUNDS.left, BOUNDS.right)),
    y: Math.round(Phaser.Math.Clamp(y, BOUNDS.top, BOUNDS.bottom)),
  };
}
