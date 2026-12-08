import { CONFIG } from '../config/gameConfig.js';

// 구름 바구니 (spec.md "구름 바구니"). 모양 구름은 담으면 점수, 먹구름(dark)은 담으면 감점.
export const CLOUD_SHAPES = ['heart', 'star', 'moon', 'rabbit'];

const RULES = CONFIG.minigames.cloud;
// 시작할 때 친구가 하는 한마디 (게임 방법은 튜토리얼에서 익힌다)
export const INTRO_LINES = [
  '하늘에 예쁜 구름이 가득해!\n나랑 같이 구름을 모아 볼래?',
];

// 새로 나올 구름 하나: { type: 모양 또는 'dark', speed, dir: 1(왼쪽→오른쪽) 또는 -1, vy }
// darkCount: 지금 하늘에 있는 먹구름 수 (maxDark 이상이면 모양 구름만)
export function pickCloud(darkCount) {
  const dark = darkCount < RULES.maxDark && Math.random() < RULES.darkChance;
  return {
    type: dark ? 'dark' : Phaser.Utils.Array.GetRandom(CLOUD_SHAPES),
    speed: Phaser.Math.Between(RULES.speedMin, RULES.speedMax),
    dir: Math.random() < 0.5 ? 1 : -1,
    vy: Phaser.Math.Between(-RULES.driftY, RULES.driftY), // 위아래로 천천히 (하늘 범위 끝에서 튕긴다)
  };
}
