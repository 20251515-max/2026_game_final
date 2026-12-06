import { addText } from './theme.js';

// 화면 제목 띠 (디자인 팩 공통 UI): 양 끝이 접힌 분홍 리본 위에 흰 글자
const PINK = 0xf283a9;
const PINK_DARK = 0xcf5f87;

export function createBanner(scene, x, y, content) {
  const banner = scene.add.container(x, y);
  const text = addText(scene, 0, -2, content, 'title', '#FFFFFF').setStroke('#B94673', 5);
  const w = text.width + 100;
  const h = 64;
  const g = scene.add.graphics();
  // 뒤로 접힌 양 끝
  g.fillStyle(PINK_DARK, 1);
  [-1, 1].forEach((side) => {
    const edge = side * (w / 2 + 30);
    const inner = side * (w / 2 - 10);
    g.fillPoints([
      { x: inner, y: -h / 2 + 12 }, { x: edge, y: -h / 2 + 12 }, { x: edge - side * 16, y: 12 },
      { x: edge, y: h / 2 + 12 }, { x: inner, y: h / 2 + 12 },
    ], true);
  });
  // 가운데 띠
  g.fillStyle(0x000000, 0.15).fillRoundedRect(-w / 2 + 3, -h / 2 + 6, w, h, 18);
  g.fillStyle(PINK, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
  g.fillStyle(0xffffff, 0.3).fillRoundedRect(-w / 2 + 12, -h / 2 + 6, w - 24, 16, 8);
  g.lineStyle(3, 0xffffff, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
  banner.add([g, text]);
  return banner;
}
