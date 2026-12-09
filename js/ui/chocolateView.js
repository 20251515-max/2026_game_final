import { COLORS, addText, darken } from './theme.js';
import { addImage, createPiece } from './assetImage.js';
import { getChocolate } from '../data/chocolateData.js';

// 초콜릿 공장의 벨트, 초콜릿, 분류 상자, 버리기 버튼을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/chocolate/)이 있으면 그림, 없으면 도형.
const OUTLINE = COLORS.brown;

// 벨트 그림(chocolate_belt.png, 1280×390)을 늘이는 방법: 왼쪽 기계(0~340) + 가운데 벨트 한 마디(340~858,
// 바퀴 두 개 간격)를 길이만큼 되풀이 + 오른쪽 끝(858~1280). 바퀴·판이 찌그러지지 않게 마디 수를 맞춘 뒤 아주 조금만 늘인다.
const BELT_SLICE = { left: 340, right: 858 };

function stretchedBeltKey(scene, width, height) {
  const key = `chocolate_belt_${width}x${height}`;
  if (scene.textures.exists(key)) return key;
  const source = scene.textures.get('chocolate_belt').getSourceImage();
  const outWidth = Math.round((width / height) * source.height); // 그림 높이 그대로, 화면 비율에 맞춘 길이
  const tile = BELT_SLICE.right - BELT_SLICE.left;
  const rightCap = source.width - BELT_SLICE.right;
  const tiles = Math.max(1, Math.round((outWidth - BELT_SLICE.left - rightCap) / tile));
  const naturalWidth = BELT_SLICE.left + tiles * tile + rightCap;
  const texture = scene.textures.createCanvas(key, outWidth, source.height);
  const ctx = texture.getContext();
  ctx.scale(outWidth / naturalWidth, 1);
  ctx.drawImage(source, 0, 0, BELT_SLICE.left, source.height, 0, 0, BELT_SLICE.left, source.height);
  for (let i = 0; i < tiles; i += 1) {
    ctx.drawImage(source, BELT_SLICE.left, 0, tile, source.height, BELT_SLICE.left + i * tile, 0, tile, source.height);
  }
  ctx.drawImage(source, BELT_SLICE.right, 0, rightCap, source.height, naturalWidth - rightCap, 0, rightCap, source.height);
  texture.refresh();
  return key;
}

// 컨베이어 벨트 (x, y가 왼쪽 위, width × height를 가득 채운다)
export function createBelt(scene, x, y, width, height) {
  if (scene.textures.exists('chocolate_belt')) {
    return addImage(scene, stretchedBeltKey(scene, width, height), x, y, width, height, 0, 0);
  }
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
  // 키 표시는 상자 위, 이름은 상자 아래 (상자 그림과 겹치지 않게)
  bin.add(addText(scene, 0, -height / 2 - 16, label, 'body').setStroke('#FFFFFF', 5));
  if (id) {
    bin.add(createChocolate(scene, 0, 8, id, false, 50));
    bin.add(addText(scene, 0, height / 2 + 12, getChocolate(id).name, 'small').setStroke('#FFFFFF', 4));
  } else {
    bin.add(createChocolate(scene, 0, 8, 'milk', true, 50));
    bin.add(addText(scene, 0, height / 2 + 12, '부서진 것', 'small').setStroke('#FFFFFF', 4));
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
