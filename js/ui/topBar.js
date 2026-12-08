import { CONFIG, getStage, getUserLevel } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from './theme.js';
import { createButton } from './button.js';

export const TOP_BAR_HEIGHT = 104;
const LEVEL_PILL = { x: 900, width: 120 }; // 포인트 왼쪽의 사용자 레벨 판
const LEVEL_GAUGE = { width: 84, height: 10 };

// 상단 바: 왼쪽 [마을로], 가운데 고른 친구 이름·별(입양 전에는 안내), 오른쪽 사용자 레벨·포인트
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
  bg.fillStyle(0xffffff, 0.8).fillRoundedRect(CONFIG.width / 2 - 240, 22, 480, 56, 28);
  bg.fillStyle(0xffffff, 0.8).fillRoundedRect(LEVEL_PILL.x, 22, LEVEL_PILL.width, 56, 28);
  bg.lineStyle(3, COLORS.sky, 1).strokeRoundedRect(LEVEL_PILL.x, 22, LEVEL_PILL.width, 56, 28);
  bg.fillStyle(0xffffff, 0.8).fillRoundedRect(CONFIG.width - 250, 22, 230, 56, 28);
  bg.lineStyle(3, COLORS.pink, 1).strokeRoundedRect(CONFIG.width - 250, 22, 230, 56, 28);
  bar.add(bg);

  if (onBack) {
    bar.add(createButton(scene, 100, TOP_BAR_HEIGHT / 2, backLabel, onBack, { width: 170, primary: false }));
  }

  const animal = state.animal;
  const center = animal
    ? `${animal.name} ${getStage(animal.stage).label}`
    : '입양소에서 동물 친구를 만나 보세요!';
  bar.add(addText(scene, CONFIG.width / 2, TOP_BAR_HEIGHT / 2, center, 'body'));
  bar.add(createLevelBadge(scene, LEVEL_PILL.x + LEVEL_PILL.width / 2));

  const pointsText = addText(scene, CONFIG.width - 135, TOP_BAR_HEIGHT / 2, '', 'body');
  bar.add(pointsText);
  bar.refreshPoints = () => pointsText.setText(`포인트 ${state.points}P`);
  bar.refreshPoints();
  return bar;
}

// 사용자 레벨과 다음 레벨까지의 경험치 막대 (마지막 레벨이면 가득 찬 막대)
function createLevelBadge(scene, x) {
  const badge = scene.add.container(x, 0);
  const level = getUserLevel(state.userLevel);
  const next = getUserLevel(state.userLevel + 1);
  const ratio = next
    ? Phaser.Math.Clamp((state.userXp - level.requiredXp) / (next.requiredXp - level.requiredXp), 0, 1)
    : 1;
  badge.add(addText(scene, 0, 40, level.label, 'small'));
  const { width, height } = LEVEL_GAUGE;
  const gauge = scene.add.graphics({ x: -width / 2, y: 56 });
  gauge.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, width, height, height / 2);
  const filled = Math.round(width * ratio);
  if (filled > 0) gauge.fillStyle(COLORS.sky, 1).fillRoundedRect(0, 0, Math.max(filled, height), height, height / 2);
  gauge.lineStyle(2, COLORS.brown, 1).strokeRoundedRect(0, 0, width, height, height / 2);
  badge.add(gauge);
  return badge;
}
