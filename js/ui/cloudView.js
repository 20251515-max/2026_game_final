import { addImage, createPiece } from './assetImage.js';

// 구름 바구니의 하늘, 바구니, 구름을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/cloud/)이 있으면 그림, 없으면 도형.
const CLOUD_LINE = 0xa9c8e8; // 구름 테두리 (하늘색보다 조금 진하게)

// 하늘 배경 (area: { left, top, right, bottom })
export function createSky(scene, area) {
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  const image = addImage(scene, 'cloud_sky', area.left, area.top, width, height, 0, 0);
  if (image) return image;
  const g = scene.add.graphics();
  g.fillGradientStyle(0x9fd3f5, 0x9fd3f5, 0xe6f4ff, 0xe6f4ff, 1).fillRect(area.left, area.top, width, height);
  return g;
}

export function createBasket(scene, x, y, width, height) {
  return createPiece(scene, x, y, 'cloud_basket', width, height, (g) => {
    const w = width / 2;
    const h = height / 2;
    g.fillStyle(0xd9a066, 1).fillPoints([{ x: -w, y: -h + 14 }, { x: w, y: -h + 14 }, { x: w - 24, y: h }, { x: -w + 24, y: h }], true);
    g.lineStyle(3, 0x795b46, 1).strokePoints([{ x: -w, y: -h + 14 }, { x: w, y: -h + 14 }, { x: w - 24, y: h }, { x: -w + 24, y: h }], true);
    g.lineStyle(2, 0xb07a4a, 1);
    for (let ly = -h + 36; ly < h; ly += 22) g.lineBetween(-w + 16, ly, w - 16, ly); // 엮은 무늬
    g.fillStyle(0xc98d55, 1).fillRoundedRect(-w - 6, -h + 4, width + 12, 18, 9); // 테두리
    g.lineStyle(3, 0x795b46, 1).strokeRoundedRect(-w - 6, -h + 4, width + 12, 18, 9);
  });
}

function fluffy(g, color, line, s) {
  const puffs = [[-34, 8, 26], [-8, -10, 32], [24, -4, 28], [40, 12, 22], [4, 16, 26], [-20, 18, 22]];
  g.fillStyle(color, 1);
  puffs.forEach(([x, y, r]) => g.fillCircle(x * s, y * s, r * s));
  g.lineStyle(3, line, 1);
  puffs.forEach(([x, y, r]) => g.strokeCircle(x * s, y * s, r * s));
  g.fillStyle(color, 1);
  puffs.forEach(([x, y, r]) => g.fillCircle(x * s, y * s, (r - 3) * s)); // 겹친 안쪽 선 지우기
}

function drawCloudShape(g, type, s) {
  g.fillStyle(0xffffff, 1);
  g.lineStyle(3, CLOUD_LINE, 1);
  if (type === 'heart') {
    const pts = [];
    for (let i = 0; i < 40; i += 1) {
      const t = (i / 40) * Math.PI * 2;
      pts.push({ x: 16 * Math.sin(t) ** 3 * 3.2 * s, y: (-(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 2) * 3.2 * s });
    }
    g.fillPoints(pts, true).strokePoints(pts, true);
  } else if (type === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i += 1) {
      const r = (i % 2 === 0 ? 54 : 26) * s;
      const t = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push({ x: Math.cos(t) * r, y: Math.sin(t) * r + 4 * s });
    }
    g.fillPoints(pts, true).strokePoints(pts, true);
  } else if (type === 'moon') {
    // 초승달: 바깥 원호와 안쪽 원호로 둘러싼 모양
    const pts = [];
    for (let i = 0; i <= 24; i += 1) {
      const t = Math.PI * 0.25 + (i / 24) * Math.PI * 1.5;
      pts.push({ x: Math.cos(t) * 46 * s, y: Math.sin(t) * 46 * s });
    }
    for (let i = 24; i >= 0; i -= 1) {
      const t = Math.PI * 0.32 + (i / 24) * Math.PI * 1.36;
      pts.push({ x: Math.cos(t) * 34 * s + 22 * s, y: Math.sin(t) * 38 * s });
    }
    g.fillPoints(pts, true).strokePoints(pts, true);
  } else if (type === 'rabbit') {
    g.fillEllipse(-16 * s, -30 * s, 18 * s, 44 * s).strokeEllipse(-16 * s, -30 * s, 18 * s, 44 * s); // 귀
    g.fillEllipse(16 * s, -30 * s, 18 * s, 44 * s).strokeEllipse(16 * s, -30 * s, 18 * s, 44 * s);
    g.fillCircle(0, 12 * s, 36 * s).strokeCircle(0, 12 * s, 36 * s); // 얼굴
    g.fillStyle(0xffffff, 1).fillEllipse(-16 * s, -12 * s, 14 * s, 30 * s).fillEllipse(16 * s, -12 * s, 14 * s, 30 * s); // 귀와 얼굴 이음새
    g.fillStyle(0xa9c8e8, 1).fillCircle(-12 * s, 8 * s, 3 * s).fillCircle(12 * s, 8 * s, 3 * s); // 눈
  } else {
    fluffy(g, 0x7d828f, 0x5b5f6a, s); // 먹구름
    g.fillStyle(0xffd54a, 1).fillPoints([{ x: 4 * s, y: 20 * s }, { x: -8 * s, y: 40 * s }, { x: 2 * s, y: 40 * s }, { x: -6 * s, y: 58 * s }, { x: 14 * s, y: 34 * s }, { x: 4 * s, y: 34 * s }], true);
  }
}

// 구름 한 개 (type: 'heart'|'star'|'moon'|'rabbit'|'dark'). 컨테이너 크기가 끌기 판정 범위.
export function createCloud(scene, x, y, type, width = 140, height = 120) {
  return createPiece(scene, x, y, `cloud_${type}`, width, height, (g) => drawCloudShape(g, type, width / 140));
}
