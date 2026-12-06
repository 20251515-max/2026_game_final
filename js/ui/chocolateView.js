import { COLORS, addText, darken } from './theme.js';
import { addImage, createPiece } from './assetImage.js';
import { getChocolate } from '../data/chocolateData.js';

// 초콜릿 공장의 벨트, 초콜릿, 분류 상자, 버리기 버튼을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/chocolate/)이 있으면 그림, 없으면 도형.
const OUTLINE = COLORS.brown;

// 컨베이어 벨트 (x, y가 왼쪽 위)
export function createBelt(scene, x, y, width, height) {
  const image = addImage(scene, 'chocolate_belt', x, y, width, height, 0, 0);
  if (image) return image;
  const g = scene.add.graphics();
  g.fillStyle(0x6f6a66, 1).fillRoundedRect(x, y, width, height, 20);
  g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(x, y, width, height, 20);
  g.lineStyle(2, 0x56514d, 1);
  for (let lx = x + 30; lx < x + width - 10; lx += 40) g.lineBetween(lx, y + 8, lx, y + height - 8);
  return g;
}

function drawShape(g, shape, color, s) {
  g.fillStyle(color, 1);
  g.lineStyle(3, OUTLINE, 1);
  if (shape === 'heart') {
    const pts = [];
    for (let i = 0; i < 40; i += 1) {
      const t = (i / 40) * Math.PI * 2;
      const k = 2.1 * s; // 하트 곡선(가로 ±16)을 초콜릿 크기에 맞춘다
      pts.push({ x: 16 * Math.sin(t) ** 3 * k, y: (-(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 2) * k });
    }
    g.fillPoints(pts, true).strokePoints(pts, true);
  } else if (shape === 'square') {
    g.fillRoundedRect(-30 * s, -30 * s, 60 * s, 60 * s, 8 * s).strokeRoundedRect(-30 * s, -30 * s, 60 * s, 60 * s, 8 * s);
  } else if (shape === 'circle') {
    g.fillCircle(0, 0, 32 * s).strokeCircle(0, 0, 32 * s);
  } else {
    const pts = [];
    for (let i = 0; i < 10; i += 1) {
      const r = (i % 2 === 0 ? 36 : 16) * s;
      const t = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push({ x: Math.cos(t) * r, y: Math.sin(t) * r });
    }
    g.fillPoints(pts, true).strokePoints(pts, true);
  }
}

// 초콜릿 한 개 (size: 한 변 크기). 부서진 초콜릿은 금이 간 그림(또는 금 선)이 겹쳐진다.
export function createChocolate(scene, x, y, id, broken, size = 80) {
  const choc = getChocolate(id);
  const s = size / 80;
  const piece = createPiece(scene, x, y, `chocolate_${id}`, size, size, (g) => drawShape(g, choc.shape, choc.color, s));
  if (broken) {
    const crack = addImage(scene, 'chocolate_crack', 0, 0, size, size);
    if (crack) piece.add(crack);
    else {
      const g = scene.add.graphics();
      g.lineStyle(4 * s, 0x3b2a20, 1);
      g.strokePoints([{ x: -22 * s, y: -26 * s }, { x: -4 * s, y: -6 * s }, { x: -14 * s, y: 6 * s }, { x: 8 * s, y: 28 * s }]);
      g.strokePoints([{ x: -4 * s, y: -6 * s }, { x: 20 * s, y: -14 * s }]);
      piece.add(g);
    }
  }
  return piece;
}

// 분류 상자: 키 표시 + 들어갈 초콜릿 (id가 null이면 부서진 초콜릿 버리는 통)
export function createBin(scene, x, y, id, label, width = 150, height = 120) {
  const bin = createPiece(scene, x, y, id ? 'chocolate_box' : 'chocolate_trash', width, height, (g) => {
    g.fillStyle(id ? 0xf3d9b1 : 0xc9c4bd, 1).fillRoundedRect(-width / 2, -height / 2, width, height, 16);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-width / 2, -height / 2, width, height, 16);
  });
  bin.add(addText(scene, 0, -height / 2 + 22, label, 'body'));
  if (id) {
    bin.add(createChocolate(scene, 0, 12, id, false, 50));
    bin.add(addText(scene, 0, height / 2 - 14, getChocolate(id).name, 'small'));
  } else {
    bin.add(createChocolate(scene, 0, 12, 'milk', true, 50));
    bin.add(addText(scene, 0, height / 2 - 14, '부서진 것', 'small'));
  }
  return bin;
}

// 누르는 순간 반응하는 버튼 (모바일 버리기)
export function createPressButton(scene, x, y, label, onPress, width = 220, height = 80) {
  const button = scene.add.container(x, y).setDepth(400);
  const bg = scene.add.graphics();
  const draw = (color) => {
    bg.clear();
    bg.fillStyle(color, 0.95).fillRoundedRect(-width / 2, -height / 2, width, height, 18);
    bg.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-width / 2, -height / 2, width, height, 18);
  };
  draw(COLORS.cream);
  button.add([bg, addText(scene, 0, 0, label, 'body')]);
  button.setSize(width, height).setInteractive();
  button.on('pointerdown', () => {
    draw(darken(COLORS.cream));
    onPress();
  });
  ['pointerup', 'pointerout', 'pointerupoutside'].forEach((event) => button.on(event, () => draw(COLORS.cream)));
  return button;
}
