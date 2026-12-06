import { COLORS, addText, darken } from './theme.js';

// 상하좌우 방향 버튼 (모바일). (x, y)가 가운데. 누르고 있는 동안 상태가 true다. 돌려받은 { up, down, left, right }를 매 프레임 읽는다.
// onPress(key)를 주면 누르는 순간 한 번 불린다 (초콜릿 공장처럼 한 번씩 누르는 게임용).
const SIZE = 80;
const GAP = 74; // 가운데에서 각 버튼까지

export function createDPad(scene, x, y, { onPress } = {}) {
  const held = { up: false, down: false, left: false, right: false };
  scene.input.addPointer(2); // 두 손가락으로 대각선 이동
  [
    { key: 'up', label: '▲', dx: 0, dy: -GAP },
    { key: 'down', label: '▼', dx: 0, dy: GAP },
    { key: 'left', label: '◀', dx: -GAP, dy: 0 },
    { key: 'right', label: '▶', dx: GAP, dy: 0 },
  ].forEach(({ key, label, dx, dy }) => {
    const button = scene.add.container(x + dx, y + dy).setDepth(400);
    const bg = scene.add.graphics();
    const draw = (color) => {
      bg.clear();
      bg.fillStyle(color, 0.95).fillRoundedRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE, 18);
      bg.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE, 18);
    };
    draw(COLORS.cream);
    button.add([bg, addText(scene, 0, 0, label, 'body')]);
    button.setSize(SIZE, SIZE).setInteractive();
    const set = (down) => {
      held[key] = down;
      draw(down ? darken(COLORS.cream) : COLORS.cream);
    };
    button.on('pointerdown', () => {
      set(true);
      if (onPress) onPress(key);
    });
    ['pointerup', 'pointerout', 'pointerupoutside'].forEach((event) => button.on(event, () => set(false)));
  });
  return held;
}
