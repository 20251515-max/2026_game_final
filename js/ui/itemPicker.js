import { CONFIG } from '../config/gameConfig.js';
import { COLORS, addText } from './theme.js';
import { createButton, makePressable } from './button.js';
import { drawItemIcon } from './itemView.js';

const DEPTH = 1000;
const CARD_W = 136;
const CARD_H = 176;
const GAP = 148;

// 보유한 아이템 중 하나를 고르는 창. entries: [{ item, note }] — note는 카드 아래 글자(예: "2개", "입는 중")
// 카드를 누르면 창을 닫고 onPick(item)을 부른다. [닫기]는 아무것도 하지 않고 닫는다.
// extraButton: { label, onClick } — [닫기] 옆에 둘 버튼 (예: 의상 [벗기기])
export function showItemPicker(scene, title, entries, onPick, { extraButton = null } = {}) {
  const { width, height } = CONFIG;
  const layer = scene.add.container(0, 0).setDepth(DEPTH);

  const shade = scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.35);
  shade.setInteractive(); // 뒤쪽 버튼이 눌리지 않게 막는다

  const box = scene.add.graphics();
  box.fillStyle(COLORS.cream, 1);
  box.fillRoundedRect(width / 2 - 560, height / 2 - 220, 1120, 440, 24);
  box.lineStyle(4, COLORS.brown, 1);
  box.strokeRoundedRect(width / 2 - 560, height / 2 - 220, 1120, 440, 24);

  layer.add([shade, box, addText(scene, width / 2, height / 2 - 170, title, 'body')]);

  const startX = width / 2 - ((entries.length - 1) * GAP) / 2;
  entries.forEach(({ item, note }, i) => {
    const card = scene.add.container(startX + i * GAP, height / 2 - 20);
    const frame = scene.add.graphics();
    frame.fillStyle(0xffffff, 1);
    frame.fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);
    frame.lineStyle(3, COLORS.brown, 1);
    frame.strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 16);
    card.add([
      frame,
      drawItemIcon(scene, 0, -36, item.id),
      addText(scene, 0, 30, item.name, 'small'),
      addText(scene, 0, 62, note, 'small'),
    ]);
    makePressable(card, CARD_W, CARD_H, () => {
      layer.destroy();
      onPick(item);
    });
    layer.add(card);
  });

  const closeX = extraButton ? width / 2 + 130 : width / 2;
  layer.add(createButton(scene, closeX, height / 2 + 150, '닫기', () => layer.destroy(), { primary: false }));
  if (extraButton) {
    layer.add(createButton(scene, width / 2 - 130, height / 2 + 150, extraButton.label, () => {
      layer.destroy();
      extraButton.onClick();
    }, { primary: false }));
  }
  return layer;
}
