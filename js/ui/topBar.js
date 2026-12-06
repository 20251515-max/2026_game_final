import { CONFIG, getStage } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from './theme.js';
import { createButton } from './button.js';

export const TOP_BAR_HEIGHT = 104;

// 상단 바: 왼쪽 [마을로], 가운데 이름·성장 단계(입양 전에는 안내), 오른쪽 포인트
// onBack이 없으면 [마을로] 버튼을 숨긴다. backLabel: 버튼 글자 (미니게임은 '나가기')
export function createTopBar(scene, onBack = null, backLabel = '마을로') {
  const bar = scene.add.container(0, 0).setDepth(500);

  // 크림색 바 + 아래 분홍 띠 + 갈색 선, 가운데 이름표와 오른쪽 포인트는 둥근 판 위에 쓴다
  const bg = scene.add.graphics();
  bg.fillStyle(COLORS.cream, 1);
  bg.fillRect(0, 0, CONFIG.width, TOP_BAR_HEIGHT);
  bg.fillStyle(COLORS.pink, 1);
  bg.fillRect(0, TOP_BAR_HEIGHT - 8, CONFIG.width, 8);
  bg.lineStyle(4, COLORS.brown, 1);
  bg.lineBetween(0, TOP_BAR_HEIGHT, CONFIG.width, TOP_BAR_HEIGHT);
  bg.fillStyle(0xffffff, 0.8).fillRoundedRect(CONFIG.width / 2 - 260, 22, 520, 56, 28);
  bg.fillStyle(0xffffff, 0.8).fillRoundedRect(CONFIG.width - 250, 22, 230, 56, 28);
  bg.lineStyle(3, COLORS.pink, 1).strokeRoundedRect(CONFIG.width - 250, 22, 230, 56, 28);
  bar.add(bg);

  if (onBack) {
    bar.add(createButton(scene, 100, TOP_BAR_HEIGHT / 2, backLabel, onBack, { width: 170, primary: false }));
  }

  const animal = state.animal;
  const center = animal
    ? `${animal.name} · ${getStage(animal.stage).label}`
    : '입양소에서 동물 친구를 만나 보세요!';
  bar.add(addText(scene, CONFIG.width / 2, TOP_BAR_HEIGHT / 2, center, 'body'));

  const pointsText = addText(scene, CONFIG.width - 135, TOP_BAR_HEIGHT / 2, '', 'body');
  bar.add(pointsText);
  bar.refreshPoints = () => pointsText.setText(`포인트 ${state.points}P`);
  bar.refreshPoints();
  return bar;
}
