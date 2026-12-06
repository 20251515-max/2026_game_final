import { COLORS } from './theme.js';

// 아래쪽 꼬리가 달린 말풍선. 내용은 돌려받은 컨테이너에 넣는다.
// tailX: 꼬리 밑동의 가로 위치(가운데 0), tailTipX: 꼬리 끝의 가로 위치 — 말하는 동물 쪽으로 기울일 때 쓴다
// 나중에 이미지로 바꿀 때는 이 파일만 고친다.
export function createBubble(scene, x, y, width, height, { tailX = 0, tailTipX = tailX } = {}) {
  const bubble = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(COLORS.cream, 1);
  g.fillRoundedRect(-width / 2, -height / 2, width, height, 20);
  g.fillTriangle(tailX - 20, height / 2 - 2, tailX + 20, height / 2 - 2, tailTipX, height / 2 + 25);
  g.lineStyle(3, COLORS.brown, 1);
  g.strokeRoundedRect(-width / 2, -height / 2, width, height, 20);
  bubble.add(g);
  return bubble;
}
