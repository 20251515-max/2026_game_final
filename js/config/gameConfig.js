// 테스트용 초기 설정값 (spec.md "테스트용 초기 설정값"). 플레이 테스트 후 여기서만 고친다.
export const CONFIG = {
  width: 1280,
  height: 720,
  // 화면을 실제로 그리는 배율. 게임 좌표는 1280×720 그대로이고, 캔버스는 이 배율만큼 크게(2560×1440) 그린다.
  // 브라우저가 캔버스를 늘려 보여 줄 때 글자·도형·그림이 흐려지지 않게 한다 (js/systems/renderScale.js).
  renderScale: 2,

  startPoints: 100,
  // 미니게임 보상 (spec.md "미니게임 유형과 보상"). 유형별 계산은 systems/reward.js
  reward: {
    success: 100, // 기본 보상 (목표 달성·클리어·라운드 3개 모두)
    goal: {
      timeBonusPerSecond: 1, // 목표 달성형 성공: 남은 시간 1초마다
      timeBonusMax: 30, // 남은 시간 보너스 최대
      failMax: 45, // 목표 달성형 실패 보상 최대 (성공 100P의 절반보다 적게: 반복 실패가 유리하지 않도록)
    },
    record: {
      // 기록형: 기록이 닿은 가장 높은 구간의 포인트. 구간 기준 기록은 게임마다 recordTiers (같은 순서)
      tierPoints: [10, 40, 80, 120, 150],
      newRecordBonus: 20, // 최고 기록을 넘고 첫 구간 이상일 때
    },
    clear: {
      perfectBonus: 20, // 클리어형: 완벽 클리어 보너스 (틀린 그림 오답 없음, 장애물 생명력 그대로)
    },
    round: {
      roundPoints: [30, 30, 40], // 라운드형: 라운드를 마칠 때마다 쌓이는 포인트 (1·2·3라운드)
      perfectBonus: 20, // 3라운드를 모두 마치고 완벽할 때 (짝꿍 카드: 틀린 횟수가 늘 절반 이하, 생일파티: 한 번도 틀리지 않음)
    },
  },

  nameMaxLength: 8,

  // 사용자 레벨 (spec.md "사용자 레벨"). 아이디마다 하나이고 미니게임으로만 오른다. 성장 속도는 여기서만 고친다.
  // requiredXp: 누적 경험치 기준, maxAnimals: 함께 지낼 수 있는 친구 수 (같은 종은 한 마리씩).
  // 미니게임(minigameData.js)과 상점 아이템(itemData.js)의 unlockLevel이 이 레벨을 뜻한다.
  userLevels: [
    { level: 1, label: 'Lv.1', requiredXp: 0, maxAnimals: 1 },
    { level: 2, label: 'Lv.2', requiredXp: 150, maxAnimals: 3 },
    { level: 3, label: 'Lv.3', requiredXp: 400, maxAnimals: 6 },
  ],
  // 미니게임 한 판의 사용자 경험치 (계산은 아래 getMinigameXp)
  minigameXp: {
    base: 5, // 끝까지 한 판의 기본 경험치
    pointsPerXp: 4, // 이번 판에 얻은 포인트 4P마다 1XP (올림)
    minPlaySeconds: 30, // 이보다 빨리 끝난 판은 기본 경험치 없이 포인트 몫만 준다 (빠른 실패 반복 방지)
  },

  // 아이디(사용자별 저장)
  user: {
    idMaxLength: 10,
    maxUsers: 8, // 한 기기에 만들 수 있는 아이디 수
    pinLength: 4, // 숫자 비밀번호 자릿수
    hintMaxLength: 20, // 비밀번호 힌트 글자 수
  },

  // 동물 성장 단계. 동물마다 돌봄 경험치로 따로 자란다. label: 화면에 보이는 별 (희귀도가 아니라 성장 단계: 아기 / 어린 / 어른 동물)
  // 그림 파일 이름의 lv1~lv3은 이 level이다 (design.md)
  stages: [
    { level: 1, label: '★☆☆', requiredXp: 0 },
    { level: 2, label: '★★☆', requiredXp: 100 },
    { level: 3, label: '★★★', requiredXp: 300 },
  ],

  // 상태 수치 (내부 이름: satiety 포만감, cleanliness 청결도, happiness 행복도)
  care: {
    statMax: 100,
    initialStats: { satiety: 70, cleanliness: 70, happiness: 70 },
    playMinStats: { satiety: 20, cleanliness: 20 }, // 놀아 주기 가능 조건: 이 값 이상일 때만 놀 수 있다
    // 상태 표정 (spec.md "동물 표정"): 이 값보다 낮으면 배고픔·꼬질꼬질함·지루함 표정. 포만감·청결도는 놀아 주기 조건과 같게 둔다
    moodMinStats: { satiety: 20, cleanliness: 20, happiness: 20 },
  },

  minigames: {
    mochi: {
      timeLimit: 90, // 초 (5단계를 직접 조작하므로 1개에 15~25초)
      goal: 3, // 성공에 필요한 정상 판매 수
      failPerUnit: 20, // 목표 달성형: 실패했을 때 정상 판매 1개당 포인트
      rollDistance: 1200, // 밀대를 반죽 위에서 좌우로 움직여야 하는 거리(px)
      cuts: 3, // 과일을 자르는 횟수
      cutSwipe: 80, // 한 번 자를 때 과일 위를 세로로 그어야 하는 길이(px)
      shakeDistance: 900, // 토핑 통을 모찌 위에서 흔들어야 하는 거리(px)
      doubleTapMs: 400, // 감싸기: 두 번 누름 사이가 이 시간(ms) 안이어야 더블클릭으로 본다
    },
    farm: {
      timeLimit: 60, // 초
      goal: 10, // 성공에 필요한 수확 수
      failPerUnit: 5, // 목표 달성형: 실패했을 때 수확 1개당 포인트
      waterDistance: 300, // 심은 밭 위에서 물뿌리개를 움직여야 하는 거리(px)
      growTime: 6, // 물을 준 뒤 딸기가 익기까지 걸리는 시간(초)
    },
    icecream: {
      timeLimit: 90, // 초 (Lv.1 게임이라 처음 120초·8개에서 줄임)
      goal: 5, // 성공에 필요한 정상 판매 수
      failPerUnit: 10, // 목표 달성형: 실패했을 때 정상 판매 1개당 포인트
    },
    fishing: {
      timeLimit: 90, // 초 (60초는 어려워서 늘림)
      recordTiers: [30, 60, 100, 150, 200], // 기록형 구간 (점수, 물고기 점수는 data/fishData.js)
      recordUnit: '점',
      waitMin: 1.5, // 던진 뒤 진짜 입질까지 걸리는 시간(초) 최소
      waitMax: 3.5, // 최대
      maxNibbles: 2, // 진짜 입질 전 가짜 입질(찌가 톡톡) 최대 횟수
    },
    delivery: {
      timeLimit: 90, // 초
      recordTiers: [3, 5, 8, 10, 12], // 기록형 구간 (배달 수)
      recordUnit: '개',
      parcelsPerTrip: 3, // 우체국에서 한 번에 받는 택배 수
      moveSpeed: 260, // 이동 속도 (초당 px)
    },
    cloud: {
      timeLimit: 60, // 초 (대화가 끝난 뒤부터 센다)
      recordTiers: [30, 80, 150, 220, 300], // 기록형 구간 (점수)
      recordUnit: '점',
      points: 10, // 모양 구름 1개 점수
      darkPenalty: 10, // 먹구름을 담으면 깎이는 점수 (0점 아래로는 내려가지 않는다)
      darkChance: 0.25, // 새 구름이 먹구름일 확률
      maxDark: 2, // 하늘에 한꺼번에 떠 있는 먹구름 수 (담지 않고 둔 먹구름이 하늘을 다 차지하지 않게)
      maxClouds: 7, // 하늘에 한꺼번에 떠 있는 구름 수
      spawnInterval: 0.9, // 새 구름이 들어오는 간격(초)
      speedMin: 50, // 가로로 흘러가는 속도 (초당 px, 구름마다 이 사이에서 무작위)
      speedMax: 140,
      driftY: 30, // 위아래로 흘러가는 최대 속도 (초당 px)
    },
    chocolate: {
      timeLimit: 60, // 초
      recordTiers: [100, 300, 500, 800, 1100], // 기록형 구간 (점수)
      recordUnit: '점',
      basePoints: 10, // 1개 맞힐 때 기본 점수
      comboStep: 5, // 콤보가 이만큼 쌓일 때마다
      comboBonus: 5, // 1개당 점수가 이만큼 늘어난다
      maxPoints: 30, // 1개당 최고 점수
      speedStart: 110, // 벨트 속도 (초당 px): 시작 → 끝으로 점점 빨라진다
      speedEnd: 260,
      spawnStart: 1.4, // 다음 초콜릿이 나오는 간격(초): 시작 → 끝으로 점점 짧아진다
      spawnEnd: 0.6,
      brokenChance: 0.15, // 부서진 초콜릿이 나올 확률
    },
    party: {
      timeLimit: 120, // 초 (대화가 끝난 뒤부터 센다. 라운드별 소품 수와 보여 주는 시간은 data/partyData.js)
    },
    kimbap: {
      timeLimit: 90, // 초 (5단계를 직접 조작하므로 1개에 20초 안팎)
      goal: 3, // 성공에 필요한 정상 판매 수
      failPerUnit: 20, // 목표 달성형: 실패했을 때 정상 판매 1개당 포인트
      spreadDistance: 900, // 주걱으로 김 위의 밥을 문질러야 하는 거리(px)
      rollDistance: 450, // 김발을 아래에서 위로 밀어 올려야 하는 거리(px, 여러 번 나눠 밀어도 된다)
      cuts: 3, // 김밥을 자르는 횟수 (어디를 그어도 같은 간격으로 잘려 cuts + 1조각이 된다)
      cutSwipe: 70, // 한 번 자를 때 김밥 위를 세로로 그어야 하는 길이(px)
      sesameDistance: 700, // 깨 통을 김밥 위에서 흔들어야 하는 거리(px)
    },
    spot: {
      timeLimit: 60, // 초
      goal: 5, // 성공에 필요한 차이점 수 (문제마다 차이점은 이 개수만큼 있다)
      wrongPenalty: 3, // 오답 1번에 줄어드는 시간(초)
      perUnit: 15, // 클리어형: 찾은 곳 1개당 포인트
      clearBonus: 25, // 5곳을 모두 찾았을 때 (15 × 5 + 25 = 100P)
    },
    dodge: {
      timeLimit: 60, // 초
      goal: 5, // 성공에 필요한 아이템 수 (이만큼 모은 채 목적지에 닿으면 성공)
      perUnit: 10, // 클리어형: 모은 아이템 1개당 포인트 (목표 개수까지만 센다)
      clearBonus: 50, // 목표만큼 모아 목적지에 닿았을 때 (10 × 5 + 50 = 100P)
      lives: 3, // 생명력
      invincibleTime: 1.5, // 충돌 후 무적 시간(초)
      moveSpeed: 320, // 좌우 이동 속도 (초당 px)
      jumpSpeed: 900, // 점프할 때 위로 튀어 오르는 속도 (초당 px)
      gravity: 2400, // 떨어지는 힘 (점프 높이 약 170px)
    },
  },
};

export function getStage(level) {
  return CONFIG.stages.find((s) => s.level === level);
}

export function getUserLevel(level) {
  return CONFIG.userLevels.find((l) => l.level === level);
}

// 누적 경험치로 닿은 사용자 레벨
export function getUserLevelForXp(xp) {
  return CONFIG.userLevels.filter((l) => xp >= l.requiredXp).reduce((top, l) => Math.max(top, l.level), 1);
}

// 미니게임 한 판의 사용자 경험치: 기본 5XP + 얻은 포인트 4P마다 1XP (올림).
// 30초보다 빨리 끝난 판은 기본 경험치가 없다. 0P로 빨리 끝내면 0XP
export function getMinigameXp(points, playSeconds) {
  const { base, pointsPerXp, minPlaySeconds } = CONFIG.minigameXp;
  return (playSeconds >= minPlaySeconds ? base : 0) + Math.ceil(points / pointsPerXp);
}

// 잠긴 콘텐츠의 해금 조건 문구 (사용자 레벨). 예: "Lv.2부터 열려요"
export function getUnlockText(level) {
  return `${getUserLevel(level).label}부터 열려요`;
}
