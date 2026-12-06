import { BUTTON_COLORS, addText, drawLock } from './theme.js';

// 둥근 버튼 (design.md "버튼"). 누르면 95% 크기로 줄고 색이 조금 진해진다.
// options.primary: 주 버튼(분홍 + 흰 글자) / 보조 버튼(크림 + 갈색 테두리)
// options.lockText: 있으면 잠김 상태(반투명 + 자물쇠 + 해금 조건). 잠겨도 누르면 onClick이 불린다.
export function createButton(scene, x, y, label, onClick, options = {}) {
  const { width = 220, height = 88, primary = true, size = 'body', lockText = null } = options;
  const look = primary ? BUTTON_COLORS.primary : BUTTON_COLORS.secondary;
  const radius = Math.min(24, height / 2);

  const button = scene.add.container(x, y);
  const bg = scene.add.graphics();
  // 아래 그림자 + 흰 테두리 + 바탕 + 윗면 빛 (디자인 팩 공통 UI)
  const draw = (down) => {
    const left = -width / 2;
    const top = -height / 2;
    bg.clear();
    bg.fillStyle(look.shadow, 1).fillRoundedRect(left, top + 5, width, height, radius);
    bg.fillStyle(down ? look.shadow : look.fill, 1).fillRoundedRect(left, top, width, height, radius);
    bg.fillStyle(0xffffff, down ? 0.15 : 0.35).fillRoundedRect(left + 10, top + 6, width - 20, Math.min(22, height * 0.3), Math.min(11, radius));
    bg.lineStyle(3, look.border, 1).strokeRoundedRect(left, top, width, height, radius);
  };
  draw(false);
  button.add(bg);

  const styleLabel = (text) => (primary ? text.setColor('#FFFFFF').setStroke(look.textStroke, 4) : text);
  if (lockText) {
    button.add(drawLock(scene, -width / 2 + 30, -12));
    button.add(styleLabel(addText(scene, 12, -14, label, size)));
    button.add(styleLabel(addText(scene, 0, 22, lockText, 'small')));
    button.setAlpha(0.5);
  } else {
    button.add(styleLabel(addText(scene, 0, 0, label, size)));
  }

  let pressed = false;
  const release = () => {
    pressed = false;
    button.setScale(1);
    draw(false);
  };

  button.setSize(width, height).setInteractive({ useHandCursor: true });
  button.on('pointerdown', () => {
    pressed = true;
    button.setScale(0.95);
    draw(true);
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
