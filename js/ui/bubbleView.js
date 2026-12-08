import { SKIN, fillRoundedGradient, mixColor } from './uiSkin.js';

// 꼬리가 달린 말풍선. 내용은 돌려받은 컨테이너에 넣는다.
// 기본은 아래쪽 꼬리: tailX 꼬리 밑동의 가로 위치(가운데 0), tailTipX 꼬리 끝의 가로 위치 — 말하는 동물 쪽으로 기울일 때 쓴다
// side: 'right'이면 오른쪽 꼬리: tailY 꼬리 밑동의 세로 위치(가운데 0), tailTipX 꼬리 끝의 가로 위치(말풍선 오른쪽 끝보다 바깥)
// 모양: 옅은 그림자, 위가 밝은 크림 몸통, 갈색 윤곽(꼬리까지 이어짐), 흰 안쪽 테. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
const RADIUS = 24;
const LINE = 3.5;

export function createBubble(scene, x, y, width, height, { tailX = 0, tailTipX = tailX, side = 'bottom', tailY = 0 } = {}) {
  const bubble = scene.add.container(x, y);
  const g = scene.add.graphics();
  const left = -width / 2;
  const top = -height / 2;

  // 꼬리 세 점: 밑동 두 점(몸통 안쪽으로 조금 들어감)과 끝
  const tail = side === 'right'
    ? [{ x: width / 2 - 6, y: tailY - 20 }, { x: width / 2 - 6, y: tailY + 20 }, { x: tailTipX, y: tailY + 10 }]
    : [{ x: tailX - 20, y: height / 2 - 6 }, { x: tailX + 20, y: height / 2 - 6 }, { x: tailTipX, y: height / 2 + 25 }];
  const [a, b, c] = tail;
  // 꼬리 색은 밑동 높이의 몸통 색과 맞춘다 (몸통은 위가 밝다)
  const tailColor = mixColor(SKIN.creamTop, SKIN.creamBottom, Phaser.Math.Clamp((a.y - top) / height, 0, 1));

  g.fillStyle(SKIN.shadow, 0.14).fillRoundedRect(left + 2, top + 8, width, height, RADIUS);
  g.fillStyle(SKIN.shadow, 0.14).fillTriangle(a.x + 2, a.y + 8, b.x + 2, b.y + 8, c.x + 2, c.y + 8);
  // 꼬리: 윤곽을 먼저 그리고, 몸통을 덮은 뒤 밑동의 몸통 윤곽만 다시 크림으로 덮는다
  g.fillStyle(tailColor, 1).fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
  g.lineStyle(LINE, SKIN.outline, 1).strokeTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
  g.fillStyle(SKIN.outline, 1).fillRoundedRect(left - LINE / 2, top - LINE / 2, width + LINE, height + LINE, RADIUS + LINE / 2);
  fillRoundedGradient(g, left + LINE / 2, top + LINE / 2, width - LINE, height - LINE, RADIUS - LINE / 2, SKIN.creamTop, SKIN.creamBottom);
  g.lineStyle(2.5, 0xffffff, 0.8).strokeRoundedRect(left + 6, top + 6, width - 12, height - 12, RADIUS - 6);
  const shrink = (p, k) => ({ x: (a.x + b.x) / 2 + (p.x - (a.x + b.x) / 2) * k, y: (a.y + b.y) / 2 + (p.y - (a.y + b.y) / 2) * k });
  const a2 = shrink(a, 0.8);
  const b2 = shrink(b, 0.8);
  const inward = side === 'right' ? { x: -8, y: 0 } : { x: 0, y: -8 };
  const tipDir = { x: c.x - (a.x + b.x) / 2, y: c.y - (a.y + b.y) / 2 };
  const c2 = { x: (a.x + b.x) / 2 + tipDir.x * 0.72, y: (a.y + b.y) / 2 + tipDir.y * 0.72 };
  g.fillStyle(tailColor, 1).fillTriangle(a2.x + inward.x, a2.y + inward.y, b2.x + inward.x, b2.y + inward.y, c2.x, c2.y);
  bubble.add(g);
  return bubble;
}
