import { getCategory, getItemPrice } from '../data/itemData.js';
import { state } from './state.js';

// 구매 규칙 (spec.md "상점과 아이템")
// 살 수 없으면 이유를 돌려준다: 'locked'(성장 단계 부족) | 'owned'(한 번만 사는 아이템을 이미 보유) | 'points'(포인트 부족)
export function getPurchaseBlock(item) {
  if (item.unlockStage > state.highestStage) return 'locked'; // 여러 마리이면 가장 높이 키운 단계 기준
  if (getCategory(item.category).once && state.getItemCount(item.id) > 0) return 'owned';
  if (state.points < getItemPrice(item)) return 'points';
  return null;
}

export function buyItem(item) {
  if (getPurchaseBlock(item)) return false;
  state.purchase(item.id, getItemPrice(item));
  return true;
}
