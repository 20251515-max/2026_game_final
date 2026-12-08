import { CONFIG, getMinigameXp } from '../config/gameConfig.js';
import { getMinigame } from '../data/minigameData.js';
import { state } from './state.js';

// 미니게임 유형별 보상 계산 (spec.md "미니게임 유형과 보상"). 포인트 지급과 화면 이동은 각 장면이 한다.
// 돌려주는 값: { reward, title(결과 화면 제목), note(보상 내역) }

// 미니게임 한 판의 사용자 경험치 (spec.md "사용자 레벨"). 계산 공식은 gameConfig.js의 getMinigameXp.
// 게임을 시작할 때 이번 판을 하나 열고(beginMinigame), 결과 화면에서 한 번만 받는다(claimMinigameXp).
// 받으면 이번 판이 닫혀서 결과 화면을 다시 열어도 경험치가 또 들어오지 않는다.
// 중간에 나가면 결과 화면에 가지 않으므로 경험치가 없고, 다음 판을 시작하면 새 판으로 바뀐다.
let currentRun = null; // { gameId, startedAt }

export function beginMinigame(gameId) {
  currentRun = { gameId, startedAt: Date.now() };
}

// 미니게임 장면을 연다 (센터의 [게임 시작]·[튜토리얼], 결과 화면 [다시 하기], 튜토리얼을 마친 뒤 [게임 시작]).
// 튜토리얼(연습 모드)은 이번 판을 열지 않아 경험치가 없다. 장면에는 늘 { tutorial }을 넘긴다:
// Phaser는 데이터 없이 장면을 시작하면 지난번 데이터를 그대로 쓰므로, 연습 모드가 실제 게임에 남지 않게 한다.
export function startMinigame(scene, gameId, { tutorial = false } = {}) {
  if (!tutorial) beginMinigame(gameId);
  scene.scene.start(getMinigame(gameId).scene, { tutorial });
}

// 이번 판의 경험치를 주고 { xp, levelUp }를 돌려준다. 이미 받았거나 시작하지 않은 판이면 { xp: 0, levelUp: null }
export function claimMinigameXp(gameId, points) {
  if (!currentRun || currentRun.gameId !== gameId) return { xp: 0, levelUp: null };
  const playSeconds = (Date.now() - currentRun.startedAt) / 1000;
  currentRun = null;
  const xp = getMinigameXp(points, playSeconds);
  return { xp, levelUp: xp > 0 ? state.addUserXp(xp) : null };
}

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

// 기록형: 기록이 닿은 가장 높은 구간의 포인트 + 새 기록 보너스. 최고 기록도 여기서 저장한다(state.updateBestScore).
// 새 기록 보너스는 이번 기록이 저장된 최고 기록보다 높고 첫 구간 이상일 때만 준다.
export function recordReward(gameId, score) {
  const { recordTiers, recordUnit } = CONFIG.minigames[gameId];
  const { tierPoints, newRecordBonus } = CONFIG.reward.record;
  const previous = state.getBestScore(gameId);
  const isNew = score >= recordTiers[0] && (previous === null || score > previous);
  state.updateBestScore(gameId, score); // 첫 구간 아래여도 최고 기록은 남긴다

  const reached = recordTiers.filter((min) => score >= min).length; // 닿은 구간 수 (0~5)
  const tierReward = reached > 0 ? tierPoints[reached - 1] : 0;
  const bonus = isNew ? newRecordBonus : 0;
  const best = state.getBestScore(gameId);
  const nextMin = recordTiers[reached];

  const rewardLine = reached > 0
    ? `기록 구간 ${tierReward}P${bonus ? ` + 새 기록 보너스 ${bonus}P` : ''}`
    : `${recordTiers[0]}${recordUnit} 이상이면 포인트를 받을 수 있어요`;
  const nextLine = nextMin !== undefined
    ? `다음 구간(${tierPoints[reached]}P)까지 ${nextMin - score}${recordUnit}`
    : '최고 구간에 닿았어요!';
  return {
    reward: tierReward + bonus,
    isNew,
    title: isNew ? '★ 새 기록! ★' : `기록 ${score}${recordUnit}`,
    note: `${rewardLine}\n최고 기록 ${best}${recordUnit} · ${nextLine}`,
  };
}

// 게임 화면에 보여 줄 최고 기록 글자
export function bestRecordText(gameId) {
  const best = state.getBestScore(gameId);
  return best === null ? '최고 기록 없음' : `최고 기록 ${best}${CONFIG.minigames[gameId].recordUnit}`;
}

// 클리어형: 진행(1개당 포인트, 목표 개수까지) + 클리어 보너스 + 완벽 클리어 보너스
// perfectHint: 클리어했지만 완벽하지 않을 때 보여 줄 완벽 조건 (예: "오답 없이 모두 찾으면")
export function clearReward({ success, count, goal, perUnit, clearBonus, perfect, unit, perfectHint }) {
  const { perfectBonus } = CONFIG.reward.clear;
  const counted = Math.min(count, goal);
  const progress = counted * perUnit;
  if (!success) {
    return {
      reward: progress,
      title: '클리어하지 못했어요',
      note: counted > 0 ? `${unit} ${counted}개 × ${perUnit}P` : `${unit} 1개마다 ${perUnit}P를 받을 수 있어요`,
    };
  }
  const bonus = perfect ? perfectBonus : 0;
  const parts = [`${unit} ${counted}개 × ${perUnit}P`, `클리어 ${clearBonus}P`];
  if (perfect) parts.push(`완벽 클리어 ${bonus}P`);
  return {
    reward: progress + clearBonus + bonus,
    title: perfect ? '★ 완벽 클리어! ★' : '★ 클리어! ★',
    note: parts.join(' + ') + (perfect ? '' : `\n${perfectHint} 완벽 클리어 +${perfectBonus}P`),
  };
}

// 라운드형: 마친 라운드마다 포인트가 쌓이고, 모든 라운드를 마치고 완벽하면 보너스
// perfectHint: 모두 마쳤지만 완벽하지 않을 때 보여 줄 완벽 조건 (예: "한 번도 틀리지 않으면")
export function roundReward({ cleared, total, perfect, perfectHint }) {
  const { roundPoints, perfectBonus } = CONFIG.reward.round;
  const earned = roundPoints.slice(0, cleared);
  const allCleared = cleared >= total;
  const bonus = allCleared && perfect ? perfectBonus : 0;
  const reward = earned.reduce((sum, p) => sum + p, 0) + bonus;

  let title = '라운드를 마치지 못했어요';
  if (allCleared) title = perfect ? `${total}라운드 완벽 클리어!` : `${total}라운드 모두 클리어!`;
  else if (cleared > 0) title = `${cleared}라운드까지 클리어`;

  let note = earned.map((p, i) => `${i + 1}라운드 ${p}P`).join(' + ');
  if (bonus) note += ` + 완벽 ${bonus}P`;
  if (cleared === 0) note = `1라운드를 마치면 ${roundPoints[0]}P를 받을 수 있어요`;
  else if (allCleared && !perfect) note += `\n${perfectHint} 완벽 클리어 +${perfectBonus}P`;
  return { reward, title, note };
}
