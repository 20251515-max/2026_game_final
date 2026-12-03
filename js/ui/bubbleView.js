import { COLORS } from './theme.js';

// 아래쪽 꼬리가 달린 말풍선. 내용은 돌려받은 컨테이너에 넣는다.
// 나중에 이미지로 바꿀 때는 이 파일만 고친다.
export function createBubble(scene, x, y, width, height) {
  const bubble = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(COLORS.cream, 1);
  g.fillRoundedRect(-width / 2, -height / 2, width, height, 20);
  g.fillTriangle(-20, height / 2 - 2, 20, height / 2 - 2, 0, height / 2 + 25);
  g.lineStyle(3, COLORS.brown, 1);
  g.strokeRoundedRect(-width / 2, -height / 2, width, height, 20);
  bubble.add(g);
  return bubble;
}
