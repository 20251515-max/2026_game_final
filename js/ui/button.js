import { COLORS, addText, darken, drawLock } from './theme.js';

// 둥근 버튼. 누르면 95% 크기로 줄고 색이 조금 진해진다.
// options.primary: 주 버튼(분홍) / 보조 버튼(크림 + 갈색 테두리)
// options.lockText: 있으면 잠김 상태(반투명 + 자물쇠 + 해금 조건). 잠겨도 누르면 onClick이 불린다.
export function createButton(scene, x, y, label, onClick, options = {}) {
  const { width = 220, height = 88, primary = true, size = 'body', lockText = null } = options;
  const fill = primary ? COLORS.pink : COLORS.cream;

  const button = scene.add.container(x, y);
  const bg = scene.add.graphics();
  const draw = (color) => {
    bg.clear();
    bg.fillStyle(color, 1);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, 16);
    if (!primary) {
      bg.lineStyle(3, COLORS.brown, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 16);
    }
  };
  draw(fill);
  button.add(bg);

  if (lockText) {
    button.add(drawLock(scene, -width / 2 + 30, -12));
    button.add(addText(scene, 12, -14, label, size));
    button.add(addText(scene, 0, 22, lockText, 'small'));
    button.setAlpha(0.5);
  } else {
    button.add(addText(scene, 0, 0, label, size));
  }

  let pressed = false;
  const release = () => {
    pressed = false;
    button.setScale(1);
    draw(fill);
  };

  button.setSize(width, height).setInteractive({ useHandCursor: true });
  button.on('pointerdown', () => {
    pressed = true;
    button.setScale(0.95);
    draw(darken(fill));
  });
  button.on('pointerout', release);
  button.on('pointerup', () => {
    if (!pressed) return;
    release();
    onClick();
  });

  return button;
}

// 버튼이 아닌 그룹(건물, 카드)에 같은 눌림 반응을 준다
export function makePressable(container, width, height, onClick) {
  let pressed = false;
  container.setSize(width, height).setInteractive({ useHandCursor: true });
  container.on('pointerdown', () => {
    pressed = true;
    container.setScale(0.95);
  });
  container.on('pointerout', () => {
    pressed = false;
    container.setScale(1);
  });
  container.on('pointerup', () => {
    if (!pressed) return;
    pressed = false;
    container.setScale(1);
    onClick();
  });
  return container;
}
