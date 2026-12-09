import { CONFIG } from '../config/gameConfig.js';
import { COLORS } from './theme.js';
import { addImage } from './assetImage.js';

// 배경 그림이 따로 없는 미니게임의 뒷배경 (design.md "미니게임 뒷배경").
// 이미 있는 장소 그림을 깔고 옅은 크림색 막을 덮어, 단색 하늘 대신 마을 분위기를 내면서 조작물이 먼저 보이게 한다.
// panels: 글자(시간·점수·안내)가 그림 위에서도 읽히도록 뒤에 까는 크림색 판 [{ x, y, width, height }] (x, y는 가운데)
// 그림이 없으면 그림과 판을 그리지 않는다(게임 기본 바탕색이 보인다). 장면 create()에서 가장 먼저 부른다.
const BACKDROPS = {
  outdoor: { key: 'bg_result', veil: 0.28 }, // 하늘·구름·울타리·풀밭
  indoor: { key: 'bg_adoption', veil: 0.45 }, // 아늑한 실내 (벽·창·러그)
  shop: { key: 'bg_shop', veil: 0.4 }, // 진열대가 있는 가게 실내
};

export function drawMinigameBackdrop(scene, type, panels = []) {
  const { key, veil } = BACKDROPS[type];
  const { width, height } = CONFIG;
  const image = addImage(scene, key, 0, 0, width, height, 0, 0);
  if (!image) return;
  scene.add.rectangle(0, 0, width, height, COLORS.cream, veil).setOrigin(0, 0);
  // 요리 가게의 정보 판(ui/kitchenBackgroundView.js)과 같은 모양: 반투명 크림 판 + 옅은 그림자 + 갈색 테두리
  const g = scene.add.graphics();
  panels.forEach((p) => {
    const x = p.x - p.width / 2;
    const y = p.y - p.height / 2;
    const radius = Math.min(26, p.height / 2);
    g.fillStyle(0x000000, 0.12).fillRoundedRect(x + 3, y + 6, p.width, p.height, radius);
    g.fillStyle(COLORS.cream, 0.88).fillRoundedRect(x, y, p.width, p.height, radius);
    g.lineStyle(3, COLORS.brown, 0.8).strokeRoundedRect(x, y, p.width, p.height, radius);
  });
}
