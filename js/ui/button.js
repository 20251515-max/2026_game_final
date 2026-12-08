import { sound } from '../systems/sound.js';
import { BUTTON_COLORS, FONT_DISPLAY, addText, drawLock } from './theme.js';
import { SKIN, fillRoundedGradient } from './uiSkin.js';

// 둥근 버튼 (design.md "버튼"). 누르면 95% 크기로 줄고, 몸통이 아래 두께 쪽으로 눌려 들어간다.
// options.primary: 주 버튼(분홍 + 흰 글자) / 보조 버튼(크림 + 갈색 테두리)
// options.lockText: 있으면 잠김 상태(반투명 + 자물쇠 + 해금 조건). 잠겨도 누르면 onClick이 불린다.
export function createButton(scene, x, y, label, onClick, options = {}) {
  const { width = 220, height = 88, primary = true, size = 'body', lockText = null } = options;
  const look = primary ? BUTTON_COLORS.primary : BUTTON_COLORS.secondary;
  const radius = Math.min(24, height / 2);

  const button = scene.add.container(x, y);
  const bg = scene.add.graphics();
  // 부드러운 그림자 + 아래 두께 + 위가 밝은 몸통 + 윗면 빛 + 흰 안쪽 테 + 바깥 윤곽
  const PRESS = 4; // 누르면 몸통이 내려가는 거리
  const draw = (down) => {
    const left = -width / 2;
    const top = -height / 2 + (down ? PRESS : 0);
    bg.clear();
    bg.fillStyle(SKIN.shadow, 0.16).fillRoundedRect(left + 2, -height / 2 + 10, width, height, radius);
    bg.fillStyle(look.outline, 1).fillRoundedRect(left - 1.5, -height / 2 + 4.5, width + 3, height + 3, radius + 1.5);
    bg.fillStyle(look.lip, 1).fillRoundedRect(left, -height / 2 + 6, width, height - 1.5, radius);
    fillRoundedGradient(bg, left, top, width, height, radius, look.top, look.bottom);
    bg.fillStyle(0xffffff, down ? 0.18 : 0.4).fillRoundedRect(left + 9, top + 5, width - 18, Math.min(24, height * 0.32), Math.min(12, radius - 4));
    if (width >= 120) bg.fillStyle(0xffffff, down ? 0.5 : 0.9).fillCircle(left + Math.min(26, radius + 4), top + 13, 3.5);
    bg.lineStyle(2.5, look.ring, 0.85).strokeRoundedRect(left + 3.5, top + 3.5, width - 7, height - 7, radius - 3.5);
    bg.lineStyle(3, look.outline, 1).strokeRoundedRect(left, top, width, height, radius);
  };
  draw(false);
  button.add(bg);

  // 글자: 제목 글꼴, 주 버튼은 흰 글자 + 진분홍 외곽선. 버튼보다 길면 줄여서 넣는다
  const labels = [];
  const styleLabel = (text, maxWidth) => {
    text.setFontFamily(FONT_DISPLAY).setColor(look.text).setPadding(3, 3, 3, 3);
    if (look.textStroke) text.setStroke(look.textStroke, 5);
    if (text.width > maxWidth) text.setScale(maxWidth / text.width);
    labels.push({ text, y: text.y });
    return text;
  };
  if (lockText) {
    button.add(drawLock(scene, -width / 2 + 30, -12));
    button.add(styleLabel(addText(scene, 12, -14, label, size), width - 76));
    button.add(styleLabel(addText(scene, 0, 22, lockText, 'small'), width - 20));
    button.setAlpha(0.5);
  } else {
    button.add(styleLabel(addText(scene, 0, 0, label, size), width - 24));
  }
  const press = (down) => {
    draw(down);
    labels.forEach(({ text, y: baseY }) => text.setY(baseY + (down ? PRESS : 0)));
  };

  let pressed = false;
  const release = () => {
    pressed = false;
    button.setScale(1);
    press(false);
  };

  button.setSize(width, height).setInteractive({ useHandCursor: true });
  button.on('pointerdown', () => {
    pressed = true;
    button.setScale(0.95);
    press(true);
  });
  button.on('pointerout', release);
  button.on('pointerup', () => {
    if (!pressed) return;
    release();
    sound.play('click');
    onClick();
  });

  // 짧은 상태형 버튼(소리 켜기/끄기 등)은 장면을 다시 만들지 않고 문구만 바꾼다.
  button.setLabel = (nextLabel) => {
    if (lockText || labels.length !== 1) return;
    const labelText = labels[0].text;
    labelText.setText(nextLabel).setScale(1);
    if (labelText.width > width - 24) labelText.setScale((width - 24) / labelText.width);
  };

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
    sound.play('click');
    onClick();
  });
  return container;
}
