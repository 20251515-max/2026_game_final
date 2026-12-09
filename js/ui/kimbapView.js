import { getFilling } from '../data/kimbapData.js';
import { COLORS } from './theme.js';
import { addImage, createPiece, hasImage } from './assetImage.js';

// 김밥 가게 도구와 만드는 중인 김밥을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/kimbap/)이 있으면 그림, 없으면 도형. 모두 (x, y)가 가운데인 컨테이너를 돌려준다.
const OUTLINE = COLORS.brown;
const NORI = 0x26392b;
const RICE = 0xfffdf6;

// 크기 (그림을 넣어도 이 크기로 보인다)
export const MAT = { width: 340, height: 230 };
export const SHEET = { width: 300, height: 190 }; // 김
export const RICE_SIZE = { width: 284, height: 174 }; // 김 위에 편 밥
export const STRIP = { width: 260, height: 26 }; // 밥 위에 올린 재료 한 줄
export const ROLL = { width: 330, height: 76 }; // 다 만 김밥

// 김발 (가로 대나무 살)
export function createMat(scene, x, y) {
  return createPiece(scene, x, y, 'kimbap_tool_mat', MAT.width, MAT.height, (g) => {
    const w = MAT.width;
    const h = MAT.height;
    g.fillStyle(0xe9cf94, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    g.lineStyle(2, 0xc9a866, 1);
    for (let yy = -h / 2 + 14; yy < h / 2; yy += 14) g.lineBetween(-w / 2 + 4, yy, w / 2 - 4, yy);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
  });
}

// 김 한 장
export function createNori(scene, x, y) {
  return createPiece(scene, x, y, 'kimbap_nori', SHEET.width, SHEET.height, (g) => {
    g.fillStyle(NORI, 1).fillRect(-SHEET.width / 2, -SHEET.height / 2, SHEET.width, SHEET.height);
    g.lineStyle(2, 0x111c14, 1).strokeRect(-SHEET.width / 2, -SHEET.height / 2, SHEET.width, SHEET.height);
  });
}

// 김 위에 편 밥 (펴는 동안 크기를 키워 보여 준다)
export function createRice(scene, x, y) {
  return createPiece(scene, x, y, 'kimbap_rice', RICE_SIZE.width, RICE_SIZE.height, (g) => {
    g.fillStyle(RICE, 1).fillRoundedRect(-RICE_SIZE.width / 2, -RICE_SIZE.height / 2, RICE_SIZE.width, RICE_SIZE.height, 14);
    g.fillStyle(0xe8e0cc, 1);
    for (let i = 0; i < 40; i++) {
      const gx = ((i * 53) % (RICE_SIZE.width - 20)) - RICE_SIZE.width / 2 + 10;
      const gy = ((i * 37) % (RICE_SIZE.height - 20)) - RICE_SIZE.height / 2 + 10;
      g.fillEllipse(gx, gy, 8, 5); // 밥알
    }
  });
}

// 밥공기 (밥이 담긴 그릇)
export function createRiceBowl(scene, x, y) {
  return createPiece(scene, x, y, 'kimbap_tool_bowl', 130, 100, (g) => {
    g.fillStyle(RICE, 1).fillEllipse(0, -6, 108, 50);
    g.lineStyle(2, OUTLINE, 0.6).strokeEllipse(0, -6, 108, 50);
    g.fillStyle(0xbfe0f2, 1).slice(0, 0, 62, 0, Math.PI, false).fillPath();
    g.lineStyle(3, OUTLINE, 1).slice(0, 0, 62, 0, Math.PI, false).strokePath();
  });
}

// 주걱
export function createSpatula(scene, x, y) {
  return createPiece(scene, x, y, 'kimbap_tool_spatula', 70, 150, (g) => {
    g.fillStyle(0xd9b98a, 1).fillRoundedRect(-10, -6, 20, 80, 8);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-10, -6, 20, 80, 8);
    g.fillStyle(0xfaf4e8, 1).fillEllipse(0, -40, 64, 74);
    g.lineStyle(3, OUTLINE, 1).strokeEllipse(0, -40, 64, 74);
  });
}

// 재료 그림(kimbap_filling_{id})은 재료 한 무더기 그림이라, 밥 위 한 줄은 그림 4개를 나란히 놓아 만든다.
const ROW_COPIES = [-88, -29, 29, 88]; // 한 줄 안 그림 가운데 x
const ROW_PIECE = { width: 64, height: 34 }; // 줄 간격(40)보다 작게, 네 개가 밥 너비(284) 안에
// 선반 재료의 판정 범위 (예전 도형 한 줄 260 × 60을 0.38 × 1.2배로 보이던 것과 같은 크기)
export const SHELF_FILLING = { width: 260 * 0.38, height: 60 * 1.2 };

// 선반의 재료 하나. 그림이 있으면 그림 한 장을 비율 그대로, 없으면 도형 한 줄을 가로만 줄여 보여 준다
export function createShelfFilling(scene, x, y, fillingId) {
  const key = `kimbap_filling_${fillingId}`;
  if (!hasImage(scene, key)) return createFilling(scene, x, y, fillingId).setScale(0.38, 1.2).setSize(260, 60);
  return createPiece(scene, x, y, key, SHELF_FILLING.width, SHELF_FILLING.height, () => {});
}

// 재료 한 줄 (밥 위)
export function createFilling(scene, x, y, fillingId) {
  const { color } = getFilling(fillingId);
  const key = `kimbap_filling_${fillingId}`;
  if (hasImage(scene, key)) {
    const row = scene.add.container(x, y).setSize(STRIP.width, STRIP.height);
    ROW_COPIES.forEach((dx, i) => row.add(addImage(scene, key, dx, 0, ROW_PIECE.width, ROW_PIECE.height).setFlipX(i % 2 === 1)));
    return row;
  }
  return createPiece(scene, x, y, `kimbap_filling_${fillingId}`, STRIP.width, STRIP.height, (g) => {
    g.fillStyle(color, 1).fillRoundedRect(-STRIP.width / 2, -STRIP.height / 2, STRIP.width, STRIP.height, 10);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-STRIP.width / 2, -STRIP.height / 2, STRIP.width, STRIP.height, 10);
  });
}

// 다 만 김밥 한 줄
export function createRoll(scene, x, y) {
  return createPiece(scene, x, y, 'kimbap_roll', ROLL.width, ROLL.height, (g) => {
    g.fillStyle(NORI, 1).fillRoundedRect(-ROLL.width / 2, -ROLL.height / 2, ROLL.width, ROLL.height, ROLL.height / 2);
    g.fillStyle(0x3d5a44, 1).fillRoundedRect(-ROLL.width / 2 + 20, -ROLL.height / 2 + 10, ROLL.width - 40, 10, 5); // 윤기
    g.lineStyle(3, 0x111c14, 1).strokeRoundedRect(-ROLL.width / 2, -ROLL.height / 2, ROLL.width, ROLL.height, ROLL.height / 2);
  });
}

// 깨 통
export function createSesameShaker(scene, x, y) {
  return createPiece(scene, x, y, 'kimbap_tool_sesame', 80, 120, (g) => {
    g.fillStyle(0xf7f1e6, 1).fillRoundedRect(-34, -30, 68, 86, 14);
    g.fillStyle(0xe9d7a8, 1).fillRoundedRect(-26, -6, 52, 54, 10);
    g.fillStyle(0x8c6a4a, 1).fillRoundedRect(-30, -58, 60, 30, 10);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-34, -30, 68, 86, 14).strokeRoundedRect(-30, -58, 60, 30, 10);
    g.fillStyle(0xfaf4e8, 1).fillCircle(-12, -48, 3).fillCircle(0, -48, 3).fillCircle(12, -48, 3);
    g.fillStyle(0xc9a86a, 1);
    for (let i = 0; i < 8; i++) g.fillEllipse(-16 + (i % 4) * 11, 10 + Math.floor(i / 4) * 18, 6, 4); // 통 안의 깨
  });
}

// 뿌린 깨 한 알
export function drawSesame(g, x, y) {
  g.fillStyle(0xf3e6c4, 1).fillEllipse(x, y, 7, 4);
  g.lineStyle(1, OUTLINE, 0.5).strokeEllipse(x, y, 7, 4);
}

// 주문 말풍선의 김밥 그림. 메뉴 그림(kimbap_menu_{id})이 없으면 썬 단면을 도형으로 그린다.
export function createMenuIcon(scene, x, y, menu, size = 110) {
  const container = scene.add.container(x, y);
  const image = addImage(scene, `kimbap_menu_${menu.id}`, 0, 0, size, size);
  if (image) {
    container.add(image);
    return container;
  }
  const g = scene.add.graphics();
  const r = size / 2 - 4;
  g.fillStyle(NORI, 1).fillCircle(0, 0, r);
  g.fillStyle(RICE, 1).fillCircle(0, 0, r - 7);
  const spots = [[0, -r * 0.35], [-r * 0.33, r * 0.2], [r * 0.33, r * 0.2]];
  menu.fillings.forEach((id, i) => {
    g.fillStyle(getFilling(id).color, 1).fillCircle(spots[i][0], spots[i][1], r * 0.24);
    g.lineStyle(2, OUTLINE, 0.6).strokeCircle(spots[i][0], spots[i][1], r * 0.24);
  });
  container.add(g);
  return container;
}
