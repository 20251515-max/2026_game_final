import { COLORS } from './theme.js';
import { addImage, createPiece } from './assetImage.js';
import { createAnimal } from './animalView.js';

// 택배 배달의 마을 바닥, 집, 우체국, 나무, 돌, 택배 상자를 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/delivery/)이 있으면 그림, 없으면 도형. 동물 얼굴은 기존 동물 그림을 쓴다.
const OUTLINE = COLORS.brown;

// 마을 바닥 (map: { left, top, right, bottom })
export function createGround(scene, map) {
  const width = map.right - map.left;
  const height = map.bottom - map.top;
  const image = addImage(scene, 'delivery_ground', map.left, map.top, width, height, 0, 0);
  if (image) return image;
  const g = scene.add.graphics();
  g.fillStyle(0xbfe3a0, 1).fillRect(map.left, map.top, width, height);
  g.lineStyle(3, OUTLINE, 1).strokeRect(map.left, map.top, width, height);
  return g;
}

// 동물 한 마리를 size 크기 안에 가운데 맞춰 넣은 묶음 (동물 그림은 기준점이 발 아래라서 실제 가운데를 맞춘다)
export function createAnimalBadge(scene, x, y, species, size) {
  const badge = scene.add.container(x, y);
  const animal = createAnimal(scene, 0, 0, species, { scale: size / 300 });
  badge.add(animal);
  const bounds = animal.getBounds();
  animal.setPosition(x - bounds.centerX, y - bounds.centerY);
  return badge;
}

// 동물 친구의 집: 지붕 위 간판에 사는 동물 얼굴, 아래 가운데 문
export function createHouse(scene, x, y, species, size) {
  const { width: w, height: h } = size;
  const house = createPiece(scene, x, y, 'delivery_house', w, h, (g) => {
    g.fillStyle(0xfff2d8, 1).fillRect(-w / 2 + 10, -h / 2 + 34, w - 20, h - 34);
    g.lineStyle(3, OUTLINE, 1).strokeRect(-w / 2 + 10, -h / 2 + 34, w - 20, h - 34);
    g.fillStyle(0xe8505b, 1).fillTriangle(-w / 2, -h / 2 + 36, w / 2, -h / 2 + 36, 0, -h / 2 - 6); // 지붕
    g.lineStyle(3, OUTLINE, 1).strokeTriangle(-w / 2, -h / 2 + 36, w / 2, -h / 2 + 36, 0, -h / 2 - 6);
    g.fillStyle(0xb07a4a, 1).fillRect(-16, h / 2 - 40, 32, 40); // 문
  });
  // 간판: 사는 동물
  const sign = scene.add.graphics();
  sign.fillStyle(0xffffff, 1).fillCircle(w / 2 - 22, -h / 2 + 52, 28);
  sign.lineStyle(3, OUTLINE, 1).strokeCircle(w / 2 - 22, -h / 2 + 52, 28);
  const face = createAnimalBadge(scene, x + w / 2 - 22, y - h / 2 + 52, species, 50);
  house.add(sign);
  house.face = face;
  return house;
}

export function createPostOffice(scene, x, y, size) {
  const { width: w, height: h } = size;
  return createPiece(scene, x, y, 'delivery_post_office', w, h, (g) => {
    g.fillStyle(0xfde3a7, 1).fillRect(-w / 2, -h / 2 + 24, w, h - 24);
    g.lineStyle(3, OUTLINE, 1).strokeRect(-w / 2, -h / 2 + 24, w, h - 24);
    g.fillStyle(0x5aa9d6, 1).fillRect(-w / 2 - 6, -h / 2, w + 12, 28); // 지붕
    g.lineStyle(3, OUTLINE, 1).strokeRect(-w / 2 - 6, -h / 2, w + 12, 28);
    g.fillStyle(0xb07a4a, 1).fillRect(-18, h / 2 - 42, 36, 42); // 문
    drawParcelShape(g, -w / 2 + 34, -h / 2 + 58, 0.7); // 간판 대신 택배 그림
  });
}

export function createObstacle(scene, x, y, type, size) {
  const { width: w, height: h } = size;
  return createPiece(scene, x, y, `delivery_${type}`, w, h, (g) => {
    if (type === 'tree') {
      g.fillStyle(0x8a5a33, 1).fillRect(-6, 6, 12, h / 2 - 6);
      g.fillStyle(0x6bb64a, 1).fillCircle(0, -6, w / 2 - 4);
      g.lineStyle(3, OUTLINE, 1).strokeCircle(0, -6, w / 2 - 4);
    } else {
      g.fillStyle(0xa8a29a, 1).fillEllipse(0, 0, w, h);
      g.lineStyle(3, OUTLINE, 1).strokeEllipse(0, 0, w, h);
    }
  });
}

function drawParcelShape(g, x, y, s) {
  g.fillStyle(0xd9a066, 1).fillRect(x - 24 * s, y - 20 * s, 48 * s, 40 * s);
  g.lineStyle(3, OUTLINE, 1).strokeRect(x - 24 * s, y - 20 * s, 48 * s, 40 * s);
  g.lineStyle(4 * s, 0xf3e3c8, 1).lineBetween(x, y - 20 * s, x, y + 20 * s);
}

// 택배 상자 + 받을 동물 얼굴
export function createParcel(scene, x, y, species, size = 64) {
  const parcel = createPiece(scene, x, y, 'delivery_parcel', size, size, (g) => drawParcelShape(g, 0, 0, size / 48));
  parcel.add(createAnimalBadge(scene, 0, -size * 0.05, species, size * 0.62));
  return parcel;
}
