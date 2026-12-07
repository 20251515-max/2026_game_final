import { COLORS, CSS_COLORS, addText } from './theme.js';
import { createAnimal, STAGE_SCALE } from './animalView.js';
import { makePressable } from './button.js';

// 동물 도감 칸 (design.md "동물 도감과 여러 마리")
export const DEX_CARD = { width: 220, height: 140 };
const HIDDEN_CARD = 0xe9dcc4;
const ANIMAL_SCALE = 0.28; // 단계 크기(STAGE_SCALE)에 곱한다. Lv.3 그림도 칸 안에 들어가는 크기

// speciesId: 그 자리 친구의 종 (빈 자리면 null), revealed: 그 단계까지 키웠으면 true
export function createDexCard(scene, x, y, { speciesId, stage, revealed, onPress }) {
  const { width, height } = DEX_CARD;
  const card = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.15).fillRoundedRect(-width / 2 + 3, -height / 2 + 6, width, height, 20);
  g.fillStyle(revealed ? COLORS.cream : HIDDEN_CARD, 1).fillRoundedRect(-width / 2, -height / 2, width, height, 20);
  g.lineStyle(4, COLORS.brown, 1).strokeRoundedRect(-width / 2, -height / 2, width, height, 20);
  card.add(g);

  if (speciesId) {
    card.add(createAnimal(scene, 0, 16, speciesId,
      { scale: ANIMAL_SCALE * STAGE_SCALE[stage], stage, mood: revealed ? 'happy' : 'normal', silhouette: !revealed }));
  }
  if (!revealed) card.add(addText(scene, 0, 0, '?', 'title', '#FFFFFF').setStroke(CSS_COLORS.brown, 6).setFontSize(64));
  card.add(addText(scene, -width / 2 + 36, -height / 2 + 20, `Lv.${stage}`, 'small'));

  if (onPress) makePressable(card, width, height, onPress);
  return card;
}
