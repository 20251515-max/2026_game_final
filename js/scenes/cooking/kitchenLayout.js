import { addText } from '../../ui/theme.js';

// 요리 미니게임(모찌 공장, 김밥 가게, 아이스크림 가게)이 함께 쓰는 화면 배치와 도우미.
// 가게 배경(bg_mochi 등)의 구도: 위쪽 가운데 창과 창턱(카운터), 그 아래 화면 아래쪽 전체가 원목 탁자.
// 손님은 창턱 너머에 서서(창턱 아래는 가려짐) 왼쪽 말풍선으로 주문하고, 작업대·재료 선반은 탁자 위, 시간·버튼은 오른쪽 끝.
export const COUNTER_Y = 305; // 창턱 윗선: 손님은 이 선 아래가 가려져 카운터 너머에 선 것처럼 보인다
export const CUSTOMER = { x: 470, y: 330, scale: 0.75 };
export const BUBBLE = { x: 185, y: 225, width: 330, height: 210, tailY: 10, tipX: 385 }; // 꼬리는 오른쪽(손님 쪽)
export const TITLE = { x: 785, y: 150, width: 420, height: 76 }; // 단계 이름과 안내 한 줄
export const HUD_X = 1120; // 남은 시간·판매 수·[되돌리기]·[처음부터]
export const BOARD = { x: 600, y: 440, width: 440, height: 240 };
export const SHELF = { x: 600, y: 645, width: 1000, height: 130 };
export const GAUGE_Y = BOARD.y + 104; // 진행 막대 (작업대 아래쪽)

export function inside(x, y, area) {
  return Math.abs(x - area.x) <= area.width / 2 && Math.abs(y - area.y) <= area.height / 2;
}

// 선반에 count개를 고르게 놓을 때 i번째의 x
export function shelfX(i, count, gap) {
  return SHELF.x + (i - (count - 1) / 2) * gap;
}

// 선반 이름표 (물체를 끌어도 선반에 남는다)
export function shelfLabel(scene, x, text) {
  scene.track(addText(scene, x, SHELF.y + 50, text, 'small'));
}
