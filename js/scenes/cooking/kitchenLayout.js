import { addText } from '../../ui/theme.js';

// 요리 미니게임(모찌 공장, 김밥 가게)이 함께 쓰는 화면 배치와 도우미.
// 왼쪽 손님과 주문 말풍선, 가운데 작업대, 아래 재료 선반, 오른쪽 시간·판매 수·[처음부터]
export const BOARD = { x: 650, y: 330, width: 440, height: 270 };
export const SHELF = { x: 835, y: 595, width: 810, height: 140 };
export const GAUGE_Y = BOARD.y + 115; // 진행 막대 (작업대 아래쪽)

export function inside(x, y, area) {
  return Math.abs(x - area.x) <= area.width / 2 && Math.abs(y - area.y) <= area.height / 2;
}

// 선반에 count개를 고르게 놓을 때 i번째의 x
export function shelfX(i, count, gap) {
  return SHELF.x + (i - (count - 1) / 2) * gap;
}

// 선반 이름표 (물체를 끌어도 선반에 남는다)
export function shelfLabel(scene, x, text) {
  scene.track(addText(scene, x, SHELF.y + 54, text, 'small'));
}
