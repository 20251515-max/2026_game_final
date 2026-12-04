import { COLORS } from './theme.js';

// 요리 미니게임의 진행 막대. gauge.setValue(0~1)
export function createGauge(scene, x, y, width = 300) {
  const container = scene.add.container(x, y);
  const g = scene.add.graphics();
  container.add(g);
  container.setValue = (value) => {
    const v = Phaser.Math.Clamp(value, 0, 1);
    g.clear();
    g.fillStyle(0xffffff, 1).fillRoundedRect(-width / 2, -12, width, 24, 12);
    if (v > 0) g.fillStyle(COLORS.green, 1).fillRoundedRect(-width / 2, -12, Math.max(24, width * v), 24, 12);
    g.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(-width / 2, -12, width, 24, 12);
  };
  container.setValue(0);
  return container;
}
