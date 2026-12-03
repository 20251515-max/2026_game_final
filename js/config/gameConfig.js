// 테스트용 초기 설정값 (spec.md "테스트용 초기 설정값"). 플레이 테스트 후 여기서만 고친다.
export const CONFIG = {
  width: 1280,
  height: 720,

  startPoints: 100,
  reward: {
    success: 100,
    participation: 10,
  },

  nameMaxLength: 8,

  stages: [
    { level: 1, label: '아기 동물', requiredXp: 0 },
    { level: 2, label: '어린 동물', requiredXp: 50 },
    { level: 3, label: '어른 동물', requiredXp: 150 },
  ],

  minigames: {
    mochi: {
      timeLimit: 60, // 초
      goal: 5, // 성공에 필요한 정상 판매 수
      participationMin: 1, // 참여 보상에 필요한 최소 정상 판매 수
    },
  },
};

export function getStage(level) {
  return CONFIG.stages.find((s) => s.level === level);
}
