import { CONFIG } from '../config/gameConfig.js';
import { COLORS, addText, darken } from './theme.js';

// 이동이 필요한 미니게임의 터치 버튼: 왼쪽 아래 [◀] [▶], 오른쪽 아래 [점프].
// 누르고 있는 동안 상태가 true다. 돌려받은 { left, right, jump }를 매 프레임 읽는다.
const SIZE = 104;
const Y = CONFIG.height - 70;

export function createTouchControls(scene) {
  const held = { left: false, right: false, jump: false };
  const buttons = [
    { key: 'left', label: '◀', x: 90 },
    { key: 'right', label: '▶', x: 220 },
    { key: 'jump', label: '점프', x: CONFIG.width - 100 },
  ];
  buttons.forEach(({ key, label, x }) => {
    const button = scene.add.container(x, Y).setDepth(400);
    const bg = scene.add.graphics();
    const draw = (color) => {
      bg.clear();
      bg.fillStyle(color, 0.9).fillCircle(0, 0, SIZE / 2);
      bg.lineStyle(3, COLORS.brown, 1).strokeCircle(0, 0, SIZE / 2);
    };
    draw(COLORS.cream);
    button.add([bg, addText(scene, 0, 0, label, 'body')]);
    button.setSize(SIZE, SIZE).setInteractive();
    const set = (down) => {
      held[key] = down;
      draw(down ? darken(COLORS.cream) : COLORS.cream);
    };
    button.on('pointerdown', () => set(true));
    button.on('pointerup', () => set(false));
    button.on('pointerout', () => set(false));
  });
  return held;
}
