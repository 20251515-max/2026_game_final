import { CONFIG } from '../config/gameConfig.js';

// 미니게임 유형별 보상 계산 (spec.md "미니게임 유형과 보상"). 포인트 지급과 화면 이동은 각 장면이 한다.
// 돌려주는 값: { reward, title(결과 화면 제목), note(보상 내역) }

// 목표 달성형: 성공 = 기본 보상 + 남은 시간 보너스, 실패 = 진행 개수 × 1개당 포인트 (성공의 절반보다 적게 막는다)
export function goalReward({ success, remaining, count, failPerUnit, unit }) {
  const base = CONFIG.reward.success;
  const rules = CONFIG.reward.goal;
  if (success) {
    const seconds = Math.max(0, remaining);
    const bonus = Math.min(rules.timeBonusMax, seconds * rules.timeBonusPerSecond);
    return {
      reward: base + bonus,
      title: '★ 목표 달성! ★',
      note: `기본 ${base}P + 남은 시간 ${seconds}초 보너스 ${bonus}P`,
    };
  }
  const reward = Math.min(rules.failMax, count * failPerUnit);
  return {
    reward,
    title: '아쉽게 실패했어요',
    note: count > 0 ? `${unit} ${count}개 × ${failPerUnit}P` : `${unit} 1개마다 ${failPerUnit}P를 받을 수 있어요`,
  };
}
