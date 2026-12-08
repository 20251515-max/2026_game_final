import { CONFIG } from '../config/gameConfig.js';
import { addText, drawPanel } from './theme.js';
import { createButton } from './button.js';
import { sound } from '../systems/sound.js';

const DEPTH = 1000;

// 뒤 화면을 반투명으로 가리고 입력을 막는 크림색 둥근 창
function createWindow(scene, message) {
  const { width, height } = CONFIG;
  const layer = scene.add.container(0, 0).setDepth(DEPTH);

  const shade = scene.add.rectangle(width / 2, height / 2, width, height, 0x2b1a10, 0.45); // 따뜻한 갈색으로 뒤 화면을 가린다
  shade.setInteractive(); // 뒤쪽 버튼이 눌리지 않게 막는다

  const box = drawPanel(scene.add.graphics(), width / 2 - 340, height / 2 - 170, 680, 340);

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

// 여러 갈래 중 하나를 고르는 창. options: [{ label, onClick }] (최대 4개), 아래에 [닫기]
export function showMenu(scene, message, options) {
  const layer = createWindow(scene, message);
  const y = CONFIG.height / 2 + 20;
  const gap = Math.min(200, 600 / options.length); // 4개여도 창 안에 들어가게 좁힌다
  options.forEach((option, i) => {
    const x = CONFIG.width / 2 + (i - (options.length - 1) / 2) * gap;
    layer.add(createButton(scene, x, y, option.label, () => {
      layer.destroy();
      option.onClick();
    }, { width: gap - 20 }));
  });
  layer.add(createButton(scene, CONFIG.width / 2, y + 95, '닫기', () => layer.destroy(), { primary: false }));
  return layer;
}

// 미니게임 중도 포기 확인 (모든 미니게임 공통, spec.md "중도 포기"): [마을로 돌아가기] [게임 목록으로] [계속하기] (주 버튼은 오른쪽)
// onLeave(sceneKey): 게임 목록(MinigameCenterScene) 또는 마을(VillageScene)로 나갈 때. 두 경우 모두 중도 포기다.
const QUIT_BUTTON_WIDTH = 205;
const QUIT_BUTTON_GAP = 215;
export function showQuitConfirm(scene, { onContinue, onLeave }) {
  const layer = createWindow(scene, '지금 나가면 이번 게임의 포인트를 받을 수 없어요.\n어디로 갈까요?');
  const y = CONFIG.height / 2 + 100;
  [
    { label: '마을로 돌아가기', primary: false, run: () => onLeave('VillageScene') },
    { label: '게임 목록으로', primary: false, run: () => onLeave('MinigameCenterScene') },
    { label: '계속하기', primary: true, run: () => onContinue() },
  ].forEach(({ label, primary, run }, i) => {
    layer.add(createButton(scene, CONFIG.width / 2 + (i - 1) * QUIT_BUTTON_GAP, y, label, () => {
      layer.destroy();
      run();
    }, { width: QUIT_BUTTON_WIDTH, primary }));
  });
  return layer;
}

// 두 개의 선택지가 있는 확인 팝업. 오른쪽이 주 버튼, 왼쪽이 보조 버튼. closable이면 창 오른쪽 위에 ✕(아무것도 하지 않고 닫기)
export function showConfirm(scene, message, { primaryLabel, secondaryLabel, onPrimary, onSecondary, closable = false }) {
  const layer = createWindow(scene, message);
  if (closable) {
    layer.add(createButton(scene, CONFIG.width / 2 + 290, CONFIG.height / 2 - 120, '✕', () => layer.destroy(),
      { width: 64, height: 64, primary: false }));
  }
  const y = CONFIG.height / 2 + 100;
  const primary = createButton(scene, CONFIG.width / 2 + 150, y, primaryLabel, () => {
    layer.destroy();
    onPrimary();
  }, { width: 260 });
  const secondary = createButton(scene, CONFIG.width / 2 - 150, y, secondaryLabel, () => {
    layer.destroy();
    onSecondary();
  }, { width: 260, primary: false });
  layer.add([primary, secondary]);
  return layer;
}

// 소리 설정 창 (위쪽 바 [소리]): [배경음악 켜짐/꺼짐] [효과음 켜짐/꺼짐]. 누를 때마다 바뀌고 바로 저장된다.
// 창이 열린 동안 장면의 시간을 멈춘다 (미니게임 제한 시간이 줄지 않게)
export function showSoundSettings(scene) {
  const layer = createWindow(scene, '소리 설정');
  const wasPaused = scene.time.paused;
  scene.time.paused = true;
  const y = CONFIG.height / 2 + 15;
  [
    { x: -150, name: '배경음악', isOn: () => sound.settings.music, turn: (on) => sound.setMusicOn(on) },
    { x: 150, name: '효과음', isOn: () => sound.settings.sfx, turn: (on) => sound.setSfxOn(on) },
  ].forEach((row) => {
    let button = null;
    const draw = () => {
      if (button) button.destroy();
      const on = row.isOn();
      button = createButton(scene, CONFIG.width / 2 + row.x, y, `${row.name} ${on ? '켜짐' : '꺼짐'}`, () => {
        row.turn(!on);
        draw();
      }, { width: 270, primary: on });
      layer.add(button);
    };
    draw();
  });
  layer.add(createButton(scene, CONFIG.width / 2, y + 105, '닫기', () => {
    scene.time.paused = wasPaused;
    layer.destroy();
  }, { primary: false }));
  return layer;
}
