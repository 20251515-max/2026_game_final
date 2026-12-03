import { COLORS } from './theme.js';
import { SPOT_PICTURE } from '../data/spotData.js';

// 틀린 그림 찾기 그림. 그림 이름(이미지 키)의 이미지가 있으면 이미지를, 없으면 도형으로 그린다.
// 도형 그림의 바뀐 부분은 spotData.js의 차이점 좌표와 같은 자리에 그린다.
const OUTLINE = COLORS.brown;
const MARK = 0xe8505b;

// (x, y)를 왼쪽 위로 그림 한 장을 놓는다. changed: 바뀐 그림이면 true
export function createSpotPicture(scene, x, y, puzzle, changed) {
  const { width, height } = SPOT_PICTURE;
  const picture = scene.add.container(x, y);
  const key = changed ? puzzle.images.changed : puzzle.images.original;
  if (scene.textures.exists(key)) {
    picture.add(scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(width, height));
  } else {
    const g = scene.add.graphics();
    ART[puzzle.id](g, changed);
    picture.add(g);
  }
  const frame = scene.add.graphics();
  frame.lineStyle(4, OUTLINE, 1).strokeRect(0, 0, width, height);
  picture.add(frame);
  return picture;
}

// 찾은 차이점에 동그라미 표시 (그림 안 좌표)
export function drawFoundMark(scene, picture, { x, y, r }) {
  const mark = scene.add.graphics();
  mark.lineStyle(6, MARK, 1).strokeCircle(x, y, r);
  picture.add(mark);
}

// 오답 표시: 누른 자리에 ✕가 잠깐 보였다 사라진다 (그림 안 좌표)
export function showWrongMark(scene, picture, x, y) {
  const mark = scene.add.graphics({ x, y });
  mark.lineStyle(7, MARK, 1).lineBetween(-16, -16, 16, 16).lineBetween(16, -16, -16, 16);
  picture.add(mark);
  scene.tweens.add({ targets: mark, alpha: 0, delay: 300, duration: 400, onComplete: () => mark.destroy() });
}

function star(g, cx, cy, outer, inner) {
  const points = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? inner : outer;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius });
  }
  g.fillPoints(points, true);
}

const ART = {
  park(g, changed) {
    g.fillStyle(0xdff1f9, 1).fillRect(0, 0, 540, 230);
    g.fillStyle(0xa8d59d, 1).fillRect(0, 230, 540, 175);
    g.fillStyle(0xf6b53d, 1).fillCircle(475, 55, 32);
    if (!changed) g.fillStyle(0xffffff, 1).fillEllipse(190, 75, 80, 40).fillEllipse(230, 65, 80, 46);
    // 나무와 사과
    g.fillStyle(0xa77b4f, 1).fillRect(88, 180, 24, 120);
    g.fillStyle(0x6aa84f, 1).fillCircle(100, 150, 62);
    if (!changed) g.fillStyle(0xe8505b, 1).fillCircle(115, 165, 13);
    // 나비
    if (!changed) {
      g.fillStyle(0xf5afbd, 1).fillEllipse(288, 200, 22, 30).fillEllipse(312, 200, 22, 30);
      g.fillStyle(OUTLINE, 1).fillRect(298, 192, 4, 22);
    }
    // 꽃 두 송이 (오른쪽 꽃 색이 바뀐다)
    g.lineStyle(4, 0x6aa84f, 1).lineBetween(240, 360, 240, 395).lineBetween(340, 350, 340, 395);
    g.fillStyle(0xf5afbd, 1).fillCircle(240, 350, 16);
    g.fillStyle(changed ? 0x7fb8e0 : 0xe8505b, 1).fillCircle(340, 340, 18);
    g.fillStyle(0xfff2a8, 1).fillCircle(240, 350, 6).fillCircle(340, 340, 6);
    // 공
    g.fillStyle(changed ? 0x7fb8e0 : 0xf6b53d, 1).fillCircle(450, 320, 30);
    g.lineStyle(3, OUTLINE, 1).strokeCircle(450, 320, 30);
  },

  room(g, changed) {
    g.fillStyle(0xfff2d8, 1).fillRect(0, 0, 540, 250);
    g.fillStyle(0xe8c9a0, 1).fillRect(0, 250, 540, 155);
    g.fillStyle(0xf9d6de, 1).fillEllipse(290, 360, 260, 70); // 깔개
    // 창문과 달
    g.fillStyle(0x3d4f7a, 1).fillRect(50, 35, 120, 110);
    g.lineStyle(4, OUTLINE, 1).strokeRect(50, 35, 120, 110);
    if (!changed) {
      g.fillStyle(0xfff2a8, 1).fillCircle(110, 90, 22);
      g.fillStyle(0x3d4f7a, 1).fillCircle(120, 82, 18);
    }
    // 액자 (하트 → 별)
    g.fillStyle(0xffffff, 1).fillRect(240, 55, 100, 80);
    g.lineStyle(4, OUTLINE, 1).strokeRect(240, 55, 100, 80);
    if (changed) {
      g.fillStyle(0xf6b53d, 1);
      star(g, 290, 95, 26, 11);
    } else {
      g.fillStyle(0xe8505b, 1).fillCircle(280, 88, 12).fillCircle(300, 88, 12).fillTriangle(268, 93, 312, 93, 290, 118);
    }
    // 시계 (긴바늘 방향이 바뀐다)
    g.fillStyle(0xffffff, 1).fillCircle(460, 150, 36);
    g.lineStyle(4, OUTLINE, 1).strokeCircle(460, 150, 36);
    g.lineBetween(460, 150, 460, 125).lineBetween(460, 150, changed ? 435 : 485, 150);
    // 고양이 인형
    if (!changed) {
      g.fillStyle(0xbdbdbd, 1).fillTriangle(115, 310, 130, 290, 140, 310).fillTriangle(140, 310, 150, 290, 165, 310);
      g.fillCircle(140, 335, 32);
      g.fillStyle(OUTLINE, 1).fillCircle(128, 330, 4).fillCircle(152, 330, 4);
    }
    // 스탠드 (갓 색이 바뀐다)
    g.lineStyle(5, OUTLINE, 1).lineBetween(420, 300, 420, 378);
    g.fillStyle(OUTLINE, 1).fillEllipse(420, 380, 60, 14);
    g.fillStyle(changed ? 0xa8d59d : 0xf5afbd, 1).fillPoints([{ x: 400, y: 265 }, { x: 440, y: 265 }, { x: 455, y: 310 }, { x: 385, y: 310 }], true);
  },

  sea(g, changed) {
    g.fillStyle(0xb9e3f5, 1).fillRect(0, 0, 540, 150);
    g.fillStyle(0x5fa8d3, 1).fillRect(0, 150, 540, 140);
    g.fillStyle(0xf1d29a, 1).fillRect(0, 290, 540, 115);
    if (!changed) g.fillStyle(0xf6b53d, 1).fillCircle(440, 65, 34);
    // 돛단배 (깃발 색이 바뀐다)
    g.fillStyle(0xa77b4f, 1).fillPoints([{ x: 145, y: 140 }, { x: 255, y: 140 }, { x: 235, y: 168 }, { x: 165, y: 168 }], true);
    g.lineStyle(4, OUTLINE, 1).lineBetween(200, 62, 200, 140);
    g.fillStyle(0xffffff, 1).fillTriangle(205, 82, 205, 135, 248, 135);
    g.fillStyle(changed ? 0x8cc66d : 0xe8505b, 1).fillTriangle(202, 60, 202, 80, 232, 70);
    // 물고기 (색이 바뀐다)
    g.fillStyle(changed ? 0xf5afbd : 0xf08a3c, 1).fillEllipse(380, 200, 66, 34).fillTriangle(410, 200, 435, 185, 435, 215);
    g.fillStyle(OUTLINE, 1).fillCircle(363, 195, 4);
    // 물결
    g.lineStyle(3, 0xffffff, 0.8).lineBetween(60, 230, 110, 230).lineBetween(250, 255, 300, 255);
    // 불가사리와 조개
    if (!changed) {
      g.fillStyle(0xf08a3c, 1);
      star(g, 110, 340, 32, 14);
      g.fillStyle(0xf5afbd, 1).slice(420, 355, 26, Math.PI, 0, false).fillPath();
    }
  },
};
