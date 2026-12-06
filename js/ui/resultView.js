import { CONFIG } from '../config/gameConfig.js';
import { COLORS } from './theme.js';
import { addImage } from './assetImage.js';

// 결과 화면 배경과 보상 판 (design.md "결과 화면"). 배경 그림 bg_result가 있으면 그림, 없으면 도형으로 그린다.
const CONFETTI_COLORS = [COLORS.pink, 0xffd86b, COLORS.green, 0xffffff];

export function drawResultBackground(scene, success) {
  const image = addImage(scene, 'bg_result', 0, 0, CONFIG.width, CONFIG.height, 0, 0);
  if (image) return image;
  const { width, height } = CONFIG;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.sky, 1).fillRect(0, 0, width, height);
  g.fillStyle(0xd6effa, 1).fillRect(0, 480, width, height - 480);
  // 구름
  [[150, 200], [1130, 230], [1040, 600], [220, 620]].forEach(([x, y]) => {
    g.fillStyle(0xffffff, 0.9);
    g.fillEllipse(x, y, 150, 46);
    g.fillEllipse(x - 30, y - 16, 70, 50);
    g.fillEllipse(x + 26, y - 20, 80, 60);
  });
  // 성공하면 색종이 조각 (위치는 고정 — 화면마다 같은 모양)
  if (success) {
    for (let i = 0; i < 36; i += 1) {
      const x = (i * 157) % width;
      const y = 120 + ((i * 89) % 520);
      g.fillStyle(CONFETTI_COLORS[i % CONFETTI_COLORS.length], 1);
      if (i % 2 === 0) g.fillRect(x, y, 12, 7);
      else g.fillCircle(x, y, 5);
    }
  }
  return g;
}

// 획득 포인트 판: 흰 둥근 판, 포인트를 받았으면 연두 테두리
export function drawRewardPlate(scene, x, y, width, gained) {
  const g = scene.add.graphics();
  g.fillStyle(0xffffff, 0.9).fillRoundedRect(x - width / 2, y - 34, width, 68, 34);
  g.lineStyle(4, gained ? COLORS.green : COLORS.brown, 1).strokeRoundedRect(x - width / 2, y - 34, width, 68, 34);
  return g;
}
