// design.md의 색, 글꼴, 글자 크기
import { CONFIG } from '../config/gameConfig.js';
import { addImage } from './assetImage.js';
import { SKIN, fillRoundedGradient, strokeStitch } from './uiSkin.js';

export const COLORS = {
  green: 0xa8d59d,
  sky: 0xb9e3f5,
  cream: 0xfff2d8,
  pink: 0xf5afbd,
  brown: 0x795b46,
};

export const CSS_COLORS = {
  green: '#A8D59D',
  sky: '#B9E3F5',
  cream: '#FFF2D8',
  pink: '#F5AFBD',
  brown: '#795B46',
};

// 버튼 색 (공통 UI). top→bottom 그라데이션 몸통, lip 아래 두께, ring 안쪽 빛 테두리, outline 바깥 윤곽
// 주 버튼은 분홍 바탕에 흰 글자, 보조 버튼은 크림 바탕에 갈색 글자
export const BUTTON_COLORS = {
  primary: { top: 0xffa6c6, bottom: 0xeb6593, lip: 0xc24a78, ring: 0xffffff, outline: 0xa8406a, text: '#FFFFFF', textStroke: '#B5426F' },
  secondary: { top: 0xfffdf6, bottom: 0xffe2b8, lip: 0xd2ae7c, ring: 0xffffff, outline: SKIN.outline, text: '#7A4A2A', textStroke: null },
};

// 글꼴: 본문은 Jua, 제목·버튼·큰 숫자는 둥글고 굵은 Bagel Fat One (assets/fonts, css/style.css)
export const FONT = 'Jua, sans-serif';
export const FONT_DISPLAY = "'Bagel Fat One', Jua, sans-serif";

export const FONT_SIZE = {
  title: 40,
  body: 26,
  small: 18,
};

// size 'title'은 제목 글꼴 + 흰 외곽선 + 옅은 그림자 (표지 제목 간판과 같은 느낌)
export function addText(scene, x, y, content, size = 'body', color = CSS_COLORS.brown) {
  const title = size === 'title';
  const style = {
    fontFamily: FONT,
    fontSize: `${FONT_SIZE[size]}px`,
    color,
    align: 'center',
    resolution: CONFIG.renderScale, // 확대해 그려도 글자가 흐려지지 않게
  };
  if (title) Object.assign(style, { fontFamily: FONT_DISPLAY, stroke: '#FFFFFF', strokeThickness: 6, padding: { x: 4, y: 4 } });
  const text = scene.add.text(x, y, content, style).setOrigin(0.5);
  if (title) text.setShadow(0, 3, 'rgba(90, 50, 25, 0.3)', 2, true, true);
  return text;
}

export function darken(color, amount = 12) {
  return Phaser.Display.Color.IntegerToColor(color).darken(amount).color;
}

// 자물쇠 아이콘 (그림 icon_lock이 있으면 그림, 없으면 도형)
export function drawLock(scene, x, y) {
  const image = addImage(scene, 'icon_lock', x, y, 32, 32);
  if (image) return image;
  const g = scene.add.graphics({ x, y });
  g.lineStyle(4, COLORS.brown, 1);
  g.beginPath();
  g.arc(0, -6, 9, Math.PI, 0);
  g.strokePath();
  g.fillStyle(COLORS.brown, 1);
  g.fillRoundedRect(-13, -6, 26, 20, 4);
  return g;
}

// 크림색 둥근 창 (팝업·안내 판): 부드러운 그림자, 갈색 윤곽, 나무 테, 위가 밝은 크림 판, 바느질 점선
export function drawPanel(g, x, y, width, height, radius = 28) {
  g.fillStyle(SKIN.shadow, 0.1).fillRoundedRect(x + 2, y + 12, width, height, radius);
  g.fillStyle(SKIN.shadow, 0.12).fillRoundedRect(x + 1, y + 6, width, height, radius);
  g.fillStyle(SKIN.outline, 1).fillRoundedRect(x, y, width, height, radius);
  fillRoundedGradient(g, x + 4, y + 4, width - 8, height - 8, radius - 4, SKIN.woodTop, SKIN.woodBottom);
  fillRoundedGradient(g, x + 10, y + 10, width - 20, height - 20, radius - 10, SKIN.creamTop, SKIN.creamBottom);
  g.lineStyle(2, SKIN.outline, 0.35).strokeRoundedRect(x + 10, y + 10, width - 20, height - 20, radius - 10);
  if (width > 120 && height > 80) strokeStitch(g, x + 17, y + 17, width - 34, height - 34, Math.max(4, radius - 16));
  return g;
}
