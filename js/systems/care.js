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
  return { stats, xp: effect.xp };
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
  return { stats, xp: effect.xp };
}
