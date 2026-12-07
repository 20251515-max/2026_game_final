import { CONFIG } from '../config/gameConfig.js';
import { getCategory, getCategoryItems } from '../data/itemData.js';
import { state } from './state.js';

// 돌봄 규칙 (spec.md "돌봄과 상태"). 수치는 itemData.js의 분류 효과를 따른다.

// 분류에서 지금 1개 이상 가진 아이템
export function getOwnedItems(categoryId) {
  return getCategoryItems(categoryId).filter((item) => state.getItemCount(item.id) > 0);
}

// 이 분류가 올려 주는 수치가 모두 최대치인지 (먹이 주기: 포만감, 씻기기: 청결도)
export function isCareFull(categoryId) {
  const stats = state.animal.stats;
  return Object.entries(getCategory(categoryId).effect.stats)
    .filter(([, amount]) => amount > 0)
    .every(([key]) => stats[key] >= CONFIG.care.statMax);
}

// 쓰면 1개 줄어드는 아이템(음식, 비누)을 사용한다.
// 최대치면 아이템과 경험치를 그대로 두고 null을 돌려준다. 사용하면 실제 변화량 { stats, xp }를 돌려준다.
export function useConsumable(item) {
  if (isCareFull(item.category) || state.getItemCount(item.id) <= 0) return null;
  const effect = getCategory(item.category).effect;
  const stats = state.applyCare(effect.stats, effect.xp, item.id);
  return { stats, xp: effect.xp, growth: checkGrowth() };
}

// 우리 집에서 평소에 짓는 표정 (spec.md "동물 표정").
// 기준보다 낮은 수치가 있으면 배고픔 → 꼬질꼬질함 → 지루함 순서로 하나만, 모두 괜찮으면 기쁨
const STATUS_MOODS = [
  { stat: 'satiety', mood: 'hungry' },
  { stat: 'cleanliness', mood: 'dirty' },
  { stat: 'happiness', mood: 'bored' },
];

export function getStatusMood() {
  const stats = state.animal.stats;
  const min = CONFIG.care.moodMinStats;
  const low = STATUS_MOODS.find(({ stat }) => stats[stat] < min[stat]);
  return low ? low.mood : 'happy';
}

// 놀아 주기를 할 수 없는 이유: 'hungry'(포만감 부족) | 'dirty'(청결도 부족) | null
// 최대치 규칙은 적용하지 않는다. 행복도가 최대여도 조건만 맞으면 놀 수 있다.
export function getPlayBlock() {
  const stats = state.animal.stats;
  const min = CONFIG.care.playMinStats;
  if (stats.satiety < min.satiety) return 'hungry';
  if (stats.cleanliness < min.cleanliness) return 'dirty';
  return null;
}

// 장난감으로 놀아 준다. 장난감은 줄지 않는다. 할 수 없으면 null, 놀았으면 실제 변화량 { stats, xp }
export function playWith(item) {
  if (getPlayBlock() || state.getItemCount(item.id) <= 0) return null;
  const effect = getCategory(item.category).effect;
  const stats = state.applyCare(effect.stats, effect.xp);
  return { stats, xp: effect.xp, growth: checkGrowth() };
}

// 누적 경험치로 도달한 가장 높은 단계
function getStageForXp(xp) {
  return CONFIG.stages.filter((s) => xp >= s.requiredXp).reduce((top, s) => Math.max(top, s.level), 1);
}

// 돌봄 뒤 경험치가 다음 단계 기준에 닿았으면 성장시킨다.
// 성장하면 { from, to, games: 새로 열린 미니게임 id, newTop: 가장 높은 단계가 새로 올랐는지 }, 아니면 null.
// 마지막 단계에서는 경험치만 쌓이고 돌봄은 계속할 수 있다.
function checkGrowth() {
  const animal = state.animal;
  const to = getStageForXp(animal.xp);
  if (to <= animal.stage) return null;
  const from = animal.stage;
  const newTop = to > state.highestStage;
  const games = state.growTo(to);
  return { from, to, games, newTop };
}
