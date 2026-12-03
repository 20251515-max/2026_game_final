import { CONFIG } from '../config/gameConfig.js';
import { COLORS, addText } from './theme.js';
import { createButton } from './button.js';

const DEPTH = 1000;

// 뒤 화면을 반투명으로 가리고 입력을 막는 크림색 둥근 창
function createWindow(scene, message) {
  const { width, height } = CONFIG;
  const layer = scene.add.container(0, 0).setDepth(DEPTH);

  const shade = scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.35);
  shade.setInteractive(); // 뒤쪽 버튼이 눌리지 않게 막는다

  const box = scene.add.graphics();
  box.fillStyle(COLORS.cream, 1);
  box.fillRoundedRect(width / 2 - 340, height / 2 - 170, 680, 340, 24);
  box.lineStyle(4, COLORS.brown, 1);
  box.strokeRoundedRect(width / 2 - 340, height / 2 - 170, 680, 340, 24);

  const text = addText(scene, width / 2, height / 2 - 50, message, 'body');
  text.setWordWrapWidth(600, true);
  text.setLineSpacing(8);

  layer.add([shade, box, text]);
  return layer;
}

export function showMessage(scene, message, onClose) {
  const layer = createWindow(scene, message);
  const ok = createButton(scene, CONFIG.width / 2, CONFIG.height / 2 + 100, '확인', () => {
    layer.destroy();
    if (onClose) onClose();
  });
  layer.add(ok);
  return layer;
}

// 두 개의 선택지가 있는 확인 팝업. 왼쪽이 주 버튼.
export function showConfirm(scene, message, { primaryLabel, secondaryLabel, onPrimary, onSecondary }) {
  const layer = createWindow(scene, message);
  const y = CONFIG.height / 2 + 100;
  const primary = createButton(scene, CONFIG.width / 2 - 150, y, primaryLabel, () => {
    layer.destroy();
    onPrimary();
  }, { width: 260 });
  const secondary = createButton(scene, CONFIG.width / 2 + 150, y, secondaryLabel, () => {
    layer.destroy();
    onSecondary();
  }, { width: 260, primary: false });
  layer.add([primary, secondary]);
  return layer;
}
