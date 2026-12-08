import { FILLINGS_PER_KIMBAP, KIMBAP_MENUS, getFilling, getMenu } from '../data/kimbapData.js';
import { addText } from '../ui/theme.js';
import { createMenuIcon } from '../ui/kimbapView.js';
import { CookingOrderScene } from './cooking/CookingOrderScene.js';
import { KIMBAP_PROCESS } from './kimbap/kimbapSteps.js';

// 김밥 가게. 손님·시간·판정·보상은 공통 장면(cooking/CookingOrderScene.js), 단계 조작은 kimbap/kimbapSteps.js
// 주문: { menu: 메뉴 id }, 만드는 김밥: { fillings: [올린 재료 id] } — 재료 3가지가 메뉴와 같으면 정답(순서 상관없음)
export class KimbapShopScene extends CookingOrderScene {
  constructor() {
    super('KimbapShopScene', { gameId: 'kimbap', itemName: '김밥', process: KIMBAP_PROCESS, background: 'bg_kimbap' });
  }

  emptyRecipe() {
    return { fillings: [] };
  }

  // 튜토리얼 주문: 야채김밥
  tutorialOrder() {
    return { menu: KIMBAP_MENUS[0].id };
  }

  randomOrder() {
    return { menu: Phaser.Utils.Array.GetRandom(KIMBAP_MENUS).id };
  }

  isComplete() {
    return this.recipe.fillings.length === FILLINGS_PER_KIMBAP;
  }

  matches() {
    return getMenu(this.order.menu).fillings.every((id) => this.recipe.fillings.includes(id));
  }

  drawOrder(layer) {
    const menu = getMenu(this.order.menu);
    layer.add(createMenuIcon(this, -95, 10, menu));
    layer.add(addText(this, 70, -48, menu.name, 'body'));
    menu.fillings.forEach((id, i) => layer.add(addText(this, 70, -8 + i * 32, getFilling(id).name, 'small')));
  }
}
