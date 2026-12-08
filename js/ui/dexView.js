import { getStage } from '../config/gameConfig.js';
import { COLORS, CSS_COLORS, addText } from './theme.js';
import { createAnimal, STAGE_SCALE } from './animalView.js';
import { makePressable } from './button.js';

// 동물 도감 칸 (design.md "동물 도감과 여러 마리")
const DEX_CARD = { width: 160, height: 125 };
const HIDDEN_CARD = 0xe9dcc4;
const ANIMAL_SCALE = 0.25; // 단계 크기(STAGE_SCALE)에 곱한다. Lv.3 그림도 칸 안에 들어가는 크기

// look: 'shown'(키워 본 모습) | 'faded'(아직 입양하지 않은 종의 Lv.1, 입양소에서 보이는 모습이라 흐리게) | 'hidden'(실루엣과 ?)
export function createDexCard(scene, x, y, { speciesId, stage, look, onPress }) {
  const { width, height } = DEX_CARD;
  const card = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.15).fillRoundedRect(-width / 2 + 3, -height / 2 + 6, width, height, 18);
  g.fillStyle(look === 'shown' ? COLORS.cream : HIDDEN_CARD, 1).fillRoundedRect(-width / 2, -height / 2, width, height, 18);
  g.lineStyle(4, COLORS.brown, 1).strokeRoundedRect(-width / 2, -height / 2, width, height, 18);
  card.add(g);

  const animal = createAnimal(scene, 0, look === 'faded' ? 4 : 14, speciesId,
    { scale: ANIMAL_SCALE * STAGE_SCALE[stage], stage, mood: look === 'shown' ? 'happy' : 'normal', silhouette: look === 'hidden' });
  card.add(animal);
  if (look === 'faded') {
    animal.setAlpha(0.45);
    card.add(addText(scene, 0, height / 2 - 18, '아직 못 만났어요', 'small'));
  }
  if (look === 'hidden') card.add(addText(scene, 0, 0, '?', 'title', '#FFFFFF').setStroke(CSS_COLORS.brown, 6).setFontSize(60));
  card.add(addText(scene, -width / 2 + 40, -height / 2 + 18, getStage(stage).label, 'small', '#E0962A'));

  if (onPress) makePressable(card, width, height, onPress);
  return card;
}
