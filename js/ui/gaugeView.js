import { COLORS } from './theme.js';
import { drawGauge } from './uiSkin.js';

// 요리 미니게임의 진행 막대. gauge.setValue(0~1)
export function createGauge(scene, x, y, width = 300) {
  const container = scene.add.container(x, y);
  const g = scene.add.graphics();
  container.add(g);
  container.setValue = (value) => {
    g.clear();
    drawGauge(g, -width / 2, -12, width, 24, value, COLORS.green);
  };
  container.setValue(0);
  return container;
}
