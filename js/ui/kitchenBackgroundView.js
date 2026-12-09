import { CONFIG } from '../config/gameConfig.js';
import { COLORS } from './theme.js';
import { addImage } from './assetImage.js';
import { COUNTER_Y, TITLE, HUD_X } from '../scenes/cooking/kitchenLayout.js';

// 요리 미니게임의 가게 배경 (design.md "요리 미니게임 화면", art-plan.md).
// 배경 그림(1280×720: 위쪽 가운데 창과 창턱, 아래 원목 탁자, 조작물·손님·글자 없음)이 있으면 깔고,
// 없으면 같은 구도(벽·창·창턱·탁자)를 도형으로 그린다. 그 위에 글자가 읽히도록 정보 칸과 단계 이름 뒤에 크림색 판을 둔다.
const HUD = { top: 108, width: 240, height: 380 }; // 남은 시간·판매 수·[되돌리기]·[처음부터]
const TABLE_Y = 410; // 탁자 윗선
const WINDOW = { left: 330, right: 960, top: 100 };

export function drawKitchenBackground(scene, key) {
  // 가게 그림이 없으면 같은 구도의 모찌 공장 그림(bg_mochi)을 함께 쓰고, 그것도 없으면 도형
  const image = addImage(scene, key, 0, 0, CONFIG.width, CONFIG.height, 0, 0)
    ?? addImage(scene, 'bg_mochi', 0, 0, CONFIG.width, CONFIG.height, 0, 0);
  if (!image) drawPlainKitchen(scene);
  const g = scene.add.graphics();
  plate(g, HUD_X - HUD.width / 2, HUD.top, HUD.width, HUD.height, 26);
  plate(g, TITLE.x - TITLE.width / 2, TITLE.y - TITLE.height / 2, TITLE.width, TITLE.height, TITLE.height / 2);
}

// 그림이 없을 때: 크림 벽, 하늘이 보이는 창, 창턱, 원목 탁자
function drawPlainKitchen(scene) {
  const { width, height } = CONFIG;
  const g = scene.add.graphics();
  g.fillStyle(0xfbe3e6, 1).fillRect(0, 0, width, TABLE_Y);
  g.fillStyle(COLORS.sky, 1).fillRoundedRect(WINDOW.left, WINDOW.top, WINDOW.right - WINDOW.left, COUNTER_Y - WINDOW.top, 24);
  g.lineStyle(10, 0xc98f5e, 1).strokeRoundedRect(WINDOW.left, WINDOW.top, WINDOW.right - WINDOW.left, COUNTER_Y - WINDOW.top, 24);
  g.fillStyle(0xd9a06b, 1).fillRect(WINDOW.left - 110, COUNTER_Y - 6, WINDOW.right - WINDOW.left + 220, 50); // 창턱
  g.fillStyle(0xf5afbd, 1).fillRect(0, COUNTER_Y + 44, width, TABLE_Y - COUNTER_Y - 44);
  g.fillStyle(0xe8b77f, 1).fillRect(0, TABLE_Y, width, height - TABLE_Y); // 탁자
  g.fillStyle(0xd9a06b, 1).fillRect(0, TABLE_Y, width, 8);
}

// 반투명 크림 판 + 옅은 그림자 + 갈색 테두리
function plate(g, x, y, width, height, radius) {
  g.fillStyle(0x000000, 0.12).fillRoundedRect(x + 3, y + 6, width, height, radius);
  g.fillStyle(COLORS.cream, 0.88).fillRoundedRect(x, y, width, height, radius);
  g.lineStyle(3, COLORS.brown, 0.8).strokeRoundedRect(x, y, width, height, radius);
}

// 작업대·선반 판 아래 옅은 그림자 (탁자 위에 놓인 것처럼)
export function drawTableShadow(g, x, y, width, height, radius) {
  g.fillStyle(0x5a3a22, 0.22).fillRoundedRect(x + 5, y + 9, width, height, radius);
}

// 손님을 창턱 너머에 세운다: 창턱 윗선 아래를 가리는 마스크
export function counterMask(scene) {
  const shape = scene.make.graphics({ add: false });
  shape.fillStyle(0xffffff).fillRect(0, 0, CONFIG.width, COUNTER_Y);
  return shape.createGeometryMask();
}
