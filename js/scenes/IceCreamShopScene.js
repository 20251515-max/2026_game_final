import { FLAVORS, ICE_TOPPINGS, SCOOPS, getFlavor, getIceTopping } from '../data/iceCreamData.js';
import { addText } from '../ui/theme.js';
import { createIceCream } from '../ui/iceCreamView.js';
import { CookingOrderScene } from './cooking/CookingOrderScene.js';
import { ICE_CREAM_PROCESS } from './icecream/iceCreamSteps.js';

// 아이스크림 가게. 손님·시간·판정·보상은 공통 장면(cooking/CookingOrderScene.js), 단계 조작은 icecream/iceCreamSteps.js
// 주문과 만드는 아이스크림: { scoops: [아래부터 맛 id], topping } — 맛·쌓은 순서·토핑이 모두 같아야 정답
export class IceCreamShopScene extends CookingOrderScene {
  constructor() {
    super('IceCreamShopScene', { gameId: 'icecream', itemName: '아이스크림', process: ICE_CREAM_PROCESS, background: 'bg_icecream' });
  }

  emptyRecipe() {
    return { scoops: [], topping: null };
  }

  // 튜토리얼 주문: 스쿱 2개(바닐라 → 딸기)와 첫 번째 토핑
  tutorialOrder() {
    return { scoops: [FLAVORS[0].id, FLAVORS[1].id], topping: ICE_TOPPINGS[0].id };
  }

  randomOrder() {
    const count = Phaser.Math.Between(SCOOPS.min, SCOOPS.max);
    const scoops = Array.from({ length: count }, () => Phaser.Utils.Array.GetRandom(FLAVORS).id);
    return { scoops, topping: Phaser.Utils.Array.GetRandom(ICE_TOPPINGS).id };
  }

  isComplete() {
    return this.recipe.scoops.length > 0 && this.recipe.topping !== null;
  }

  matches() {
    const { scoops, topping } = this.recipe;
    return topping === this.order.topping
      && scoops.length === this.order.scoops.length
      && scoops.every((id, i) => id === this.order.scoops[i]);
  }

  // 왼쪽에 아이스크림 그림, 오른쪽에 아래부터 쌓을 순서와 토핑
  drawOrder(layer) {
    const ice = createIceCream(this, -100, 62).setScale(0.42);
    ice.setRecipe(this.order);
    layer.add(ice);
    const lines = this.order.scoops.map((id, i) => `${i + 1}층 ${getFlavor(id).name}`);
    lines.push(this.order.topping === 'none' ? '토핑 없음' : `토핑 ${getIceTopping(this.order.topping).name}`);
    lines.forEach((line, i) => layer.add(addText(this, 60, -52 + i * 32, line, 'body')));
  }
}
