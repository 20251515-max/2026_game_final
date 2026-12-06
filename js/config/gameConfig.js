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
    participation: 10, // (예전 방식) 아직 유형별 보상으로 바꾸지 않은 게임의 참여 보상
    goal: {
      timeBonusPerSecond: 1, // 목표 달성형 성공: 남은 시간 1초마다
      timeBonusMax: 30, // 남은 시간 보너스 최대
      failMax: 45, // 목표 달성형 실패 보상 최대 (성공 100P의 절반보다 적게: 반복 실패가 유리하지 않도록)
    },
  },

  nameMaxLength: 8,

  // 아이디(사용자별 저장)
  user: {
    idMaxLength: 10,
    maxUsers: 8, // 한 기기에 만들 수 있는 아이디 수
    pinLength: 4, // 숫자 비밀번호 자릿수
    hintMaxLength: 20, // 비밀번호 힌트 글자 수
  },

  // label: 화면에 보이는 이름 (Lv.1 아기 / Lv.2 어린 / Lv.3 어른 동물)
  stages: [
    { level: 1, label: 'Lv.1', requiredXp: 0 },
    { level: 2, label: 'Lv.2', requiredXp: 100 },
    { level: 3, label: 'Lv.3', requiredXp: 300 },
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
      goal: 100, // 성공에 필요한 점수 (물고기 점수는 data/fishData.js)
      participationMin: 30, // 참여 보상에 필요한 최소 점수
      waitMin: 1.5, // 던진 뒤 진짜 입질까지 걸리는 시간(초) 최소
      waitMax: 3.5, // 최대
      maxNibbles: 2, // 진짜 입질 전 가짜 입질(찌가 톡톡) 최대 횟수
    },
    delivery: {
      timeLimit: 90, // 초
      // 목표 없이 시간 안에 계속 배달. 끝났을 때 배달 수가 min 이상인 가장 높은 구간의 포인트 (3개 미만은 0P)
      rewardTiers: [
        { min: 3, points: 10 },
        { min: 6, points: 50 },
        { min: 9, points: 100 },
        { min: 12, points: 150 },
      ],
      parcelsPerTrip: 3, // 우체국에서 한 번에 받는 택배 수
      moveSpeed: 260, // 이동 속도 (초당 px)
    },
    cloud: {
      timeLimit: 60, // 초 (대화가 끝난 뒤부터 센다)
      goal: 150, // 성공에 필요한 점수 (모양 구름 15개)
      participationMin: 30, // 참여 보상에 필요한 최소 점수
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
      goal: 500, // 성공에 필요한 점수 (실수 없이 하면 30초쯤, 보통 40~50초에 닿는 정도)
      participationMin: 100, // 참여 보상에 필요한 최소 점수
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
    cards: {
      participationMin: 1, // 참여 보상에 필요한 최소 마친 라운드 수 (시간 제한 없음, 라운드별 카드 수·기회는 data/cardData.js)
    },
    party: {
      timeLimit: 120, // 초 (대화가 끝난 뒤부터 센다. 라운드별 소품 수와 보여 주는 시간은 data/partyData.js)
      participationMin: 1, // 참여 보상에 필요한 최소 맞힌 라운드 수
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
      participationMin: 1, // 참여 보상에 필요한 최소 발견 수
    },
    dodge: {
      timeLimit: 60, // 초
      goal: 5, // 성공에 필요한 아이템 수 (이만큼 모은 채 목적지에 닿으면 성공)
      participationDistance: 0.3, // 참여 보상 기준: 시작 지점부터 목적지까지 중 이 비율 이상 진행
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

// 잠긴 콘텐츠의 해금 조건 문구. 예: "Lv.2부터 열려요"
export function getUnlockText(level) {
  return `${getStage(level).label}부터 열려요`;
}
