import { CONFIG, getStage, getUserLevel } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { accounts } from '../systems/accounts.js';
import { COLORS, FONT_DISPLAY, addText } from './theme.js';
import { createButton } from './button.js';
import { sound } from '../systems/sound.js';
import { SKIN, drawGauge, fillRoundedGradient } from './uiSkin.js';

export const TOP_BAR_HEIGHT = 104;
const LEVEL_PILL = { x: 900, width: 120 }; // 포인트 왼쪽의 사용자 레벨 판
const LEVEL_GAUGE = { width: 84, height: 10 };
const SOUND_BUTTON = { x: 262, width: 110 }; // [마을로]와 이름표 사이
const AWNING_TOP = 84; // 줄무늬 차양이 시작하는 높이
const STRIPE = 40; // 줄무늬 한 칸 폭

// 상단 바: 왼쪽 [마을로], 가운데 이름표(우리 집은 고른 친구 이름·별, 다른 화면은 사용자 닉네임, 입양 전에는 안내), 오른쪽 사용자 레벨·포인트
// onBack이 없으면 [마을로] 버튼을 숨긴다. backLabel: 버튼 글자 (미니게임은 '나가기')
export function createTopBar(scene, onBack = null, backLabel = '마을로') {
  const bar = scene.add.container(0, 0).setDepth(500);

  // 위가 밝은 크림 바 + 아래 분홍·흰 줄무늬 차양(물결 끝, 표지 가게 차양 느낌). 이름표·레벨·포인트는 둥근 판 위에 쓴다
  const bg = scene.add.graphics();
  drawAwning(bg);
  fillRoundedGradient(bg, 0, 0, CONFIG.width, AWNING_TOP, 0, SKIN.creamTop, SKIN.creamBottom);
  bg.lineStyle(3, SKIN.outline, 1).lineBetween(0, AWNING_TOP, CONFIG.width, AWNING_TOP);
  drawPill(bg, CONFIG.width / 2 - 240, 22, 480, 56, 0xffffff, 0xfff3e6);
  drawPill(bg, LEVEL_PILL.x, 22, LEVEL_PILL.width, 56, 0xf2fbff, 0xc6eafc);
  drawPill(bg, CONFIG.width - 250, 22, 230, 56, 0xfffbea, 0xffe7a8);
  drawPaw(bg, CONFIG.width / 2 - 210, 50, COLORS.pink);
  drawCoin(bg, CONFIG.width - 222, 50);
  bar.add(bg);

  if (onBack) {
    bar.add(createButton(scene, 100, TOP_BAR_HEIGHT / 2, backLabel, onBack, { width: 170, primary: false }));
  }
  // 배경음악과 효과음을 함께 켜고 끈다. 설정은 기기에 저장된다.
  const soundButton = createButton(scene, SOUND_BUTTON.x, TOP_BAR_HEIGHT / 2, sound.isOn ? '소리 끄기' : '소리 켜기', () => {
    const on = sound.toggle();
    soundButton.setLabel(on ? '소리 끄기' : '소리 켜기');
  }, { width: SOUND_BUTTON.width, height: 72, primary: false });
  bar.add(soundButton);

  bar.add(addText(scene, CONFIG.width / 2, TOP_BAR_HEIGHT / 2, getCenterLabel(scene), 'body'));
  bar.add(createLevelBadge(scene, LEVEL_PILL.x + LEVEL_PILL.width / 2));

  const pointsText = addText(scene, CONFIG.width - 120, TOP_BAR_HEIGHT / 2, '', 'body');
  bar.add(pointsText);
  bar.refreshPoints = () => pointsText.setText(`포인트 ${state.points}P`);
  bar.refreshPoints();
  return bar;
}

// 가운데 이름표: 동물은 우리 집에서 돌보므로 우리 집에서만 고른 친구를, 포인트·레벨이 함께인 다른 화면에서는 사용자 닉네임을 보여 준다(레벨은 바로 옆 레벨 판에 있다)
function getCenterLabel(scene) {
  const animal = state.animal;
  if (!animal) return '입양소에서 동물 친구를 만나 보세요!';
  const user = accounts.current;
  if (scene.scene.key === 'HomeScene' || !user) return `${animal.name} ${getStage(animal.stage).label}`;
  return user.id;
}

// 사용자 레벨과 다음 레벨까지의 경험치 막대 (마지막 레벨이면 가득 찬 막대)
function createLevelBadge(scene, x) {
  const badge = scene.add.container(x, 0);
  const level = getUserLevel(state.userLevel);
  const next = getUserLevel(state.userLevel + 1);
  const ratio = next
    ? Phaser.Math.Clamp((state.userXp - level.requiredXp) / (next.requiredXp - level.requiredXp), 0, 1)
    : 1;
  badge.add(addText(scene, 0, 38, level.label, 'small').setFontFamily(FONT_DISPLAY).setColor('#2F7FB0'));
  const { width, height } = LEVEL_GAUGE;
  badge.add(drawGauge(scene.add.graphics(), -width / 2, 56, width, height, ratio, COLORS.sky));
  return badge;
}

// 바 아래 분홍·흰 줄무늬 차양. 아래 끝은 칸마다 둥근 물결, 갈색 윤곽
function drawAwning(g) {
  const band = TOP_BAR_HEIGHT - 10; // 줄무늬 띠 아래 끝 (물결은 여기서 10px 내려온다)
  const radius = STRIPE / 2;
  const lift = radius - 10; // 원 중심을 띠 안으로 올려 아래 10px만 보이게
  const from = Math.asin(lift / radius);
  const color = (i) => (i % 2 === 0 ? 0xf283a9 : 0xffffff);
  // 물결(원)을 먼저 그리고 띠로 위쪽을 덮는다. 원이 바 위로 삐져나온 부분은 바가 나중에 덮는다
  g.fillStyle(SKIN.shadow, 0.15);
  for (let x = 0; x < CONFIG.width; x += STRIPE) g.fillCircle(x + radius, band - lift + 5, radius);
  for (let x = 0, i = 0; x < CONFIG.width; x += STRIPE, i += 1) g.fillStyle(color(i), 1).fillCircle(x + radius, band - lift, radius);
  for (let x = 0, i = 0; x < CONFIG.width; x += STRIPE, i += 1) g.fillStyle(color(i), 1).fillRect(x, AWNING_TOP, STRIPE, band - AWNING_TOP);
  g.fillStyle(0xffffff, 0.35).fillRect(0, AWNING_TOP, CONFIG.width, 4); // 윗면 빛
  g.lineStyle(3, SKIN.outline, 1);
  for (let x = 0; x < CONFIG.width; x += STRIPE) {
    g.beginPath();
    g.arc(x + radius, band - lift, radius, from, Math.PI - from, false);
    g.strokePath();
  }
}

// 위가 밝은 둥근 판 + 갈색 윤곽 + 윗면 빛
function drawPill(g, x, y, width, height, top, bottom) {
  g.fillStyle(SKIN.shadow, 0.15).fillRoundedRect(x + 1, y + 4, width, height, height / 2);
  g.fillStyle(SKIN.outline, 1).fillRoundedRect(x - 1.5, y - 1.5, width + 3, height + 3, height / 2 + 1.5);
  fillRoundedGradient(g, x + 1.5, y + 1.5, width - 3, height - 3, height / 2 - 1.5, top, bottom);
  g.fillStyle(0xffffff, 0.6).fillRoundedRect(x + 14, y + 5, width - 28, 10, 5);
}

// 이름표 왼쪽 발바닥 장식
function drawPaw(g, x, y, color) {
  g.fillStyle(color, 1).fillEllipse(x, y + 4, 18, 14);
  [[-10, -6], [-4, -12], [4, -12], [10, -6]].forEach(([dx, dy]) => g.fillCircle(x + dx, y + dy, 4));
}

// 포인트 판 왼쪽 동전
function drawCoin(g, x, y) {
  g.fillStyle(SKIN.outline, 1).fillCircle(x, y, 17);
  fillRoundedGradient(g, x - 15, y - 15, 30, 30, 15, 0xffe68a, 0xf2a93b);
  g.lineStyle(2, 0xfff6c8, 1).strokeCircle(x, y, 10);
  g.fillStyle(0xffffff, 0.8).fillCircle(x - 6, y - 7, 3);
}
