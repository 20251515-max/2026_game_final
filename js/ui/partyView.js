import { getProp } from '../data/partyData.js';
import { COLORS } from './theme.js';
import { addImage, createPiece } from './assetImage.js';

// 생일파티의 방, 탁자, 소품, 자리 표시, 축하 꽃가루를 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/party/)이 있으면 그림, 없으면 도형.
const OUTLINE = COLORS.brown;
export const PROP_SIZE = 96;
export const SPOT_SIZE = 116;

// 방: area { x, y, width, height }(가운데 기준). 위쪽 2/3은 벽, 아래는 바닥
export function createRoom(scene, area) {
  const image = addImage(scene, 'party_room', area.x, area.y, area.width, area.height);
  if (image) return image;
  const left = area.x - area.width / 2;
  const top = area.y - area.height / 2;
  const wallHeight = area.height * 0.62;
  const g = scene.add.graphics();
  g.fillStyle(0xfde3ec, 1).fillRect(left, top, area.width, wallHeight);
  g.fillStyle(0xe9cfa8, 1).fillRect(left, top + wallHeight, area.width, area.height - wallHeight);
  g.lineStyle(3, OUTLINE, 1).strokeRect(left, top, area.width, area.height);
  return g;
}

// 탁자 (가운데 (x, y), 윗면이 y 근처)
export function createTable(scene, x, y) {
  return createPiece(scene, x, y, 'party_table', 360, 120, (g) => {
    g.fillStyle(0xffffff, 1).fillRoundedRect(-180, -20, 360, 40, 10); // 식탁보
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-180, -20, 360, 40, 10);
    g.fillStyle(0xb07a4a, 1).fillRect(-150, 20, 20, 40).fillRect(130, 20, 20, 40); // 다리
  });
}

// 소품을 놓는 자리 (점선 동그라미). spot.setMark(null | 'wrong')
export function createSpot(scene, x, y) {
  const g = scene.add.graphics();
  const draw = (mark) => {
    g.clear();
    g.lineStyle(3, mark === 'wrong' ? 0xe8505b : 0xffffff, mark === 'wrong' ? 1 : 0.9);
    const r = SPOT_SIZE / 2;
    for (let i = 0; i < 16; i += 2) g.beginPath().arc(x, y, r, (i * Math.PI) / 8, ((i + 1) * Math.PI) / 8).strokePath();
    if (mark === 'wrong') g.lineStyle(6, 0xe8505b, 1).lineBetween(x - 24, y - 24, x + 24, y + 24).lineBetween(x + 24, y - 24, x - 24, y + 24);
  };
  draw(null);
  g.setMark = draw;
  return g;
}

// 소품 한 개
export function createProp(scene, x, y, propId, size = PROP_SIZE) {
  const prop = getProp(propId);
  const s = size / PROP_SIZE;
  const container = createPiece(scene, x, y, `party_prop_${propId}`, size, size, (g) => {
    if (prop.kind === 'cake') {
      g.fillStyle(0xf7d9a8, 1).fillRect(-38 * s, -6 * s, 76 * s, 40 * s);
      g.fillStyle(0xf7b6c8, 1).fillRect(-38 * s, -18 * s, 76 * s, 14 * s);
      g.lineStyle(3, OUTLINE, 1).strokeRect(-38 * s, -18 * s, 76 * s, 52 * s);
      g.fillStyle(0x5aa9d6, 1).fillRect(-4 * s, -38 * s, 8 * s, 20 * s);
      g.fillStyle(0xf6c94a, 1).fillCircle(0, -42 * s, 5 * s); // 촛불
    } else if (prop.kind === 'garland') {
      const colors = [0xe8505b, 0xf6c94a, 0x5aa9d6, 0x6bb64a];
      g.lineStyle(2, OUTLINE, 1).beginPath().arc(0, -60 * s, 70 * s, Math.PI * 0.25, Math.PI * 0.75).strokePath();
      [-36, -12, 12, 36].forEach((dx, i) => {
        const top = -12 * s + Math.abs(dx) * -0.25 * s;
        g.fillStyle(colors[i], 1).fillTriangle((dx - 11) * s, top, (dx + 11) * s, top, dx * s, top + 28 * s);
      });
    } else if (prop.kind === 'hat') {
      g.fillStyle(0xb48ae0, 1).fillTriangle(-26 * s, 34 * s, 26 * s, 34 * s, 0, -36 * s);
      g.lineStyle(3, OUTLINE, 1).strokeTriangle(-26 * s, 34 * s, 26 * s, 34 * s, 0, -36 * s);
      g.fillStyle(0xf6c94a, 1).fillCircle(0, -38 * s, 8 * s);
    } else if (prop.kind === 'balloon') {
      g.lineStyle(2, OUTLINE, 1).lineBetween(0, 14 * s, 4 * s, 46 * s);
      g.fillStyle(prop.color, 1).fillEllipse(0, -12 * s, 50 * s, 60 * s);
      g.lineStyle(3, OUTLINE, 1).strokeEllipse(0, -12 * s, 50 * s, 60 * s);
      g.fillStyle(0xffffff, 0.5).fillEllipse(-10 * s, -24 * s, 10 * s, 16 * s);
    } else { // gift
      g.fillStyle(prop.color, 1).fillRect(-34 * s, -20 * s, 68 * s, 54 * s);
      g.lineStyle(3, OUTLINE, 1).strokeRect(-34 * s, -20 * s, 68 * s, 54 * s);
      g.fillStyle(0xffffff, 1).fillRect(-6 * s, -20 * s, 12 * s, 54 * s); // 리본
      g.fillStyle(0xffffff, 1).fillEllipse(-12 * s, -26 * s, 22 * s, 14 * s).fillEllipse(12 * s, -26 * s, 22 * s, 14 * s);
    }
  });
  container.propId = propId;
  return container;
}

// 축하 꽃가루: area 위에서 떨어진다
export function playConfetti(scene, area, count = 60) {
  const colors = [0xe8505b, 0xf6c94a, 0x5aa9d6, 0x6bb64a, 0xb48ae0];
  const left = area.x - area.width / 2;
  for (let i = 0; i < count; i++) {
    const piece = scene.add.rectangle(left + Math.random() * area.width, area.y - area.height / 2 - Math.random() * 120, 10, 16, colors[i % colors.length]).setDepth(300);
    scene.tweens.add({
      targets: piece,
      y: area.y + area.height / 2,
      angle: Phaser.Math.Between(180, 720),
      duration: Phaser.Math.Between(1400, 2400),
      delay: Math.random() * 600,
      onComplete: () => piece.destroy(),
    });
  }
}
