import { sound } from '../systems/sound.js';
import { FONT, FONT_DISPLAY } from './theme.js';
import { CONFIG } from '../config/gameConfig.js';

// 시작 화면의 제목 간판, 소개 띠, [시작하기] 버튼 (design.md "시작 화면"). 그림 없이 도형과 글자로 그린다.
const BROWN = 0x7a4a2a;
const WOOD = 0xd9a066;
const WOOD_LIGHT = 0xf0c48a;
const LEAF = 0x7cc35a;
const PINK = 0xf27fa5;
const PINK_LIGHT = 0xffb3cb;

function styledText(scene, x, y, content, size, color, stroke, strokeWidth, fontFamily = FONT_DISPLAY) {
  return scene.add.text(x, y, content, {
    fontFamily,
    fontSize: `${size}px`,
    color,
    stroke,
    strokeThickness: strokeWidth,
    resolution: CONFIG.renderScale,
  }).setOrigin(0.5);
}

// 발바닥 무늬
function drawPaw(g, x, y, s, color) {
  g.fillStyle(color, 1);
  g.fillEllipse(x, y + 3 * s, 12 * s, 10 * s);
  [[-7, -5], [-2.5, -9], [2.5, -9], [7, -5]].forEach(([dx, dy]) => g.fillCircle(x + dx * s, y + dy * s, 2.6 * s));
}

function drawLeaf(g, x, y, angle) {
  g.fillStyle(LEAF, 1);
  const pts = [];
  for (let i = 0; i <= 12; i += 1) {
    const t = (i / 12) * Math.PI * 2;
    const lx = Math.cos(t) * 18;
    const ly = Math.sin(t) * 10;
    pts.push({ x: x + lx * Math.cos(angle) - ly * Math.sin(angle), y: y + lx * Math.sin(angle) + ly * Math.cos(angle) });
  }
  g.fillPoints(pts, true);
  g.lineStyle(2, 0x4f8f3a, 1).strokePoints(pts, true);
}

// 나무 간판 제목. first(분홍)와 second(갈색) 두 부분으로 나눠 쓴다.
export function createTitleLogo(scene, x, y, first, second) {
  const logo = scene.add.container(x, y);
  const w = 640;
  const h = 150;
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.15).fillRoundedRect(-w / 2 + 6, -h / 2 + 10, w, h, 46); // 그림자
  g.fillStyle(BROWN, 1).fillRoundedRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 50); // 테두리
  g.fillStyle(WOOD, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 44);
  g.fillStyle(WOOD_LIGHT, 1).fillRoundedRect(-w / 2 + 14, -h / 2 + 10, w - 28, 44, 22); // 윗면 빛
  g.lineStyle(2, 0xc08850, 0.7); // 나뭇결
  g.lineBetween(-w / 2 + 40, h / 2 - 30, -60, h / 2 - 30);
  g.lineBetween(40, h / 2 - 22, w / 2 - 50, h / 2 - 22);
  [[-w / 2 + 8, -h / 2 + 18, -0.6], [-w / 2 + 30, -h / 2 + 2, 0.4], [w / 2 - 8, -h / 2 + 18, 0.6], [w / 2 - 30, -h / 2 + 2, -0.4],
    [-w / 2 + 6, h / 2 - 16, 0.5], [w / 2 - 6, h / 2 - 16, -0.5]].forEach(([lx, ly, a]) => drawLeaf(g, lx, ly, a));
  drawPaw(g, -w / 2 + 50, 10, 1.6, BROWN);
  drawPaw(g, w / 2 - 50, 10, 1.6, BROWN);
  logo.add(g);

  const one = styledText(scene, 0, 4, first, 84, '#F2649A', '#FFFFFF', 12);
  const two = styledText(scene, 0, 4, second, 84, '#7A4A2A', '#FFFFFF', 12);
  const gap = 22;
  const total = one.width + gap + two.width;
  one.setX(-total / 2 + one.width / 2);
  two.setX(total / 2 - two.width / 2);
  [one, two].forEach((t) => t.setShadow(0, 4, '#00000040', 2, true, true));
  logo.add([one, two]);

  // 살짝 떠 있는 느낌
  scene.tweens.add({ targets: logo, y: y - 6, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return logo;
}

// 제목 아래 소개 띠
export function createSubtitleRibbon(scene, x, y, content) {
  const ribbon = scene.add.container(x, y);
  const text = styledText(scene, 0, 0, content, 26, '#7A4A2A', '#FFFFFF', 0, FONT);
  const w = text.width + 120;
  const h = 48;
  const g = scene.add.graphics();
  g.fillStyle(0xfff6ee, 0.95).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  g.lineStyle(3, PINK_LIGHT, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  drawPaw(g, -w / 2 + 32, 2, 1.1, PINK);
  drawPaw(g, w / 2 - 32, 2, 1.1, PINK);
  ribbon.add([g, text]);
  return ribbon;
}

// 분홍 알약 모양 [시작하기] 버튼 (위에 노란 리본, 양쪽 발바닥). 누르면 작아졌다가 손을 떼면 onClick
export function createStartButton(scene, x, y, label, onClick) {
  const w = 380;
  const h = 104;
  const button = scene.add.container(x, y);
  const g = scene.add.graphics();
  const draw = (down) => {
    g.clear();
    g.fillStyle(0x000000, 0.18).fillRoundedRect(-w / 2 + 4, -h / 2 + 10, w, h, h / 2); // 그림자
    g.fillStyle(0xffffff, 1).fillRoundedRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, (h + 12) / 2); // 흰 테두리
    g.fillStyle(down ? 0xe0628d : PINK, 1).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.fillStyle(PINK_LIGHT, down ? 0.4 : 0.8).fillRoundedRect(-w / 2 + 24, -h / 2 + 8, w - 48, 30, 15); // 윗면 빛
    drawPaw(g, -w / 2 + 62, 4, 1.8, 0xffffff);
    drawPaw(g, w / 2 - 62, 4, 1.8, 0xffffff);
    // 노란 리본
    g.fillStyle(0xffd54a, 1);
    g.fillTriangle(0, -h / 2 - 4, -46, -h / 2 - 26, -42, -h / 2 + 14);
    g.fillTriangle(0, -h / 2 - 4, 46, -h / 2 - 26, 42, -h / 2 + 14);
    g.fillCircle(0, -h / 2 - 4, 12);
    g.lineStyle(2, 0xd9a520, 1).strokeCircle(0, -h / 2 - 4, 12);
  };
  draw(false);
  const text = styledText(scene, 0, 4, label, 50, '#FFFFFF', '#D94F80', 8);
  button.add([g, text]);

  // 숨 쉬듯 커졌다 작아진다 (눌러 보고 싶게)
  const breathe = scene.tweens.add({ targets: button, scale: 1.05, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

  let pressed = false;
  button.setSize(w, h).setInteractive({ useHandCursor: true });
  button.on('pointerdown', () => {
    pressed = true;
    breathe.pause();
    button.setScale(0.94);
    draw(true);
  });
  const release = () => {
    pressed = false;
    draw(false);
    button.setScale(1);
    breathe.resume();
  };
  button.on('pointerout', release);
  button.on('pointerup', () => {
    if (!pressed) return;
    release();
    sound.play('click');
    onClick();
  });
  return button;
}
