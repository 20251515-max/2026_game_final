// design.md의 색, 글꼴, 글자 크기
import { CONFIG } from '../config/gameConfig.js';
import { addImage } from './assetImage.js';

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

// 버튼 색 (디자인 팩 공통 UI). 주 버튼은 분홍 바탕에 흰 글자, 보조 버튼은 크림 바탕에 갈색 테두리
export const BUTTON_COLORS = {
  primary: { fill: 0xf283a9, shadow: 0xcf5f87, border: 0xffffff, textStroke: '#B94673' },
  secondary: { fill: 0xfff2d8, shadow: 0xe3cfa8, border: 0x795b46 },
};

export const FONT = 'Jua, sans-serif';

export const FONT_SIZE = {
  title: 40,
  body: 26,
  small: 18,
};

export function addText(scene, x, y, content, size = 'body', color = CSS_COLORS.brown) {
  return scene.add
    .text(x, y, content, {
      fontFamily: FONT,
      fontSize: `${FONT_SIZE[size]}px`,
      color,
      align: 'center',
      resolution: CONFIG.renderScale, // 확대해 그려도 글자가 흐려지지 않게
    })
    .setOrigin(0.5);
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

// 크림색 둥근 창 (팝업·안내 판). 아래 그림자, 흰 안쪽 선, 갈색 테두리
export function drawPanel(g, x, y, width, height, radius = 28) {
  g.fillStyle(0x000000, 0.18).fillRoundedRect(x + 4, y + 8, width, height, radius);
  g.fillStyle(COLORS.cream, 1).fillRoundedRect(x, y, width, height, radius);
  g.lineStyle(3, 0xffffff, 0.9).strokeRoundedRect(x + 8, y + 8, width - 16, height - 16, radius - 8);
  g.lineStyle(4, COLORS.brown, 1).strokeRoundedRect(x, y, width, height, radius);
  return g;
}
