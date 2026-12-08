import { MOCHI_STEPS } from '../data/mochiData.js';
import { addText } from '../ui/theme.js';
import { createMochiView } from '../ui/mochiView.js';
import { CookingOrderScene } from './cooking/CookingOrderScene.js';
import { MOCHI_PROCESS } from './mochi/mochiSteps.js';

// 모찌 공장. 손님·시간·판정·보상은 공통 장면(cooking/CookingOrderScene.js), 단계 조작은 mochi/mochiSteps.js
function optionName(stepKey, id) {
  const step = MOCHI_STEPS.find((s) => s.key === stepKey);
  return step.options.find((o) => o.id === id).name;
}

export class MochiFactoryScene extends CookingOrderScene {
  constructor() {
    super('MochiFactoryScene', { gameId: 'mochi', itemName: '모찌', process: MOCHI_PROCESS, background: 'bg_mochi' });
  }

  emptyRecipe() {
    return { dough: null, fruit: null, topping: null };
  }

  // 튜토리얼 주문: 첫 번째 반죽·과일과 초콜릿 토핑 (토핑 통 흔들기까지 해 본다)
  tutorialOrder() {
    return { dough: MOCHI_STEPS[0].options[0].id, fruit: MOCHI_STEPS[1].options[0].id, topping: 'chocolate' };
  }

  randomOrder() {
    const recipe = {};
    MOCHI_STEPS.forEach((step) => {
      recipe[step.key] = Phaser.Utils.Array.GetRandom(step.options).id;
    });
    return recipe;
  }

  isComplete() {
    return MOCHI_STEPS.every((step) => this.recipe[step.key] !== null);
  }

  matches() {
    return MOCHI_STEPS.every((step) => this.recipe[step.key] === this.order[step.key]);
  }

  drawOrder(layer) {
    const mini = createMochiView(this, -95, 5).setScale(0.5);
    mini.setRecipe(this.order);
    layer.add(mini);
    MOCHI_STEPS.forEach((step, i) => {
      const name = optionName(step.key, this.order[step.key]);
      const label = step.key === 'dough' ? `${name} 반죽` : name;
      layer.add(addText(this, 70, -40 + i * 40, label, 'body'));
    });
  }
}
