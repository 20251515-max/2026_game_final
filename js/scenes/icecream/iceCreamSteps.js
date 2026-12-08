import { FLAVORS, ICE_TOPPINGS } from '../../data/iceCreamData.js';
import { createButton } from '../../ui/button.js';
import { createTub, createScoopTool, createToppingItem, createIceCream } from '../../ui/iceCreamView.js';
import { BOARD, SHELF, inside, shelfX, shelfLabel } from '../cooking/kitchenLayout.js';

// 아이스크림 가게 2단계 (spec.md "아이스크림 가게"). 마지막 단계(토핑)를 마치면 장면이 주문과 비교해 판정한다.
// scene이 주는 것은 cooking/CookingOrderScene.js 맨 위 설명 참고. recipe: { scoops: [아래부터 맛 id], topping }
const ICE_SCALE = 0.88;
const CONE_Y = BOARD.y + 74; // 작업대 위 콘 가운데 (콘 끝이 작업대 아래 테두리 안, 스쿱 3층이 작업대 위로 쌓이는 높이)

// 작업대의 아이스크림 (콘 + 지금까지 쌓은 스쿱과 토핑)
function addIceCream(scene) {
  const ice = scene.track(createIceCream(scene, BOARD.x, CONE_Y).setScale(ICE_SCALE));
  ice.setRecipe(scene.recipe);
  return ice;
}

// guide(scene, guide): 튜토리얼에서 지금 할 조작을 손가락으로 보여 준다 (ui/tutorialGuide.js)
export const ICE_CREAM_PROCESS = [
  {
    label: '스쿱 쌓기',
    hint: '',
    guide(scene, guide) {
      const next = scene.order.scoops[scene.recipe.scoops.length];
      if (!next) return;
      const tubX = shelfX(FLAVORS.findIndex((f) => f.id === next), FLAVORS.length + 1, 150);
      const toolX = shelfX(FLAVORS.length, FLAVORS.length + 1, 150);
      guide.path([{ x: toolX, y: SHELF.y - 14 }, { x: tubX, y: SHELF.y - 12 }, { x: BOARD.x, y: BOARD.y }]);
    },
    build(scene) {
      const ice = addIceCream(scene);
      const need = scene.order.scoops.length;
      const updateHint = () => scene.setHint(`스쿱으로 맛을 떠서 콘에 순서대로 쌓아요 (${scene.recipe.scoops.length}/${need})`);
      updateHint();

      const tubs = FLAVORS.map((flavor, i) => {
        const x = shelfX(i, FLAVORS.length + 1, 150);
        const tub = scene.track(createTub(scene, x, SHELF.y - 12, flavor.id));
        shelfLabel(scene, x, flavor.name);
        return { flavor, tub };
      });
      const toolX = shelfX(FLAVORS.length, FLAVORS.length + 1, 150);
      const tool = scene.track(createScoopTool(scene, toolX, SHELF.y - 14).setScale(0.75));
      shelfLabel(scene, toolX, '스쿱');

      scene.draggable(tool, {
        // 통 위를 지나가면 그 맛을 뜬다 (이미 떠 있으면 다른 맛으로 바뀐다)
        onDrag: (x, y) => {
          const over = tubs.find(({ tub }) => inside(x, y, { x: tub.x, y: tub.y, width: 120, height: 90 }));
          if (over && tool.flavor !== over.flavor.id) tool.setFlavor(over.flavor.id);
        },
        // 떠 낸 아이스크림을 작업대(콘)에 놓으면 한 층 쌓인다. 스쿱은 늘 선반으로 돌아간다.
        onDrop: (x, y) => {
          if (!tool.flavor || !inside(x, y, BOARD)) return false;
          scene.saveUndo();
          scene.recipe.scoops.push(tool.flavor);
          tool.setFlavor(null);
          ice.setRecipe(scene.recipe);
          updateHint();
          if (scene.recipe.scoops.length >= need) scene.completeStep();
          return false;
        },
      });
    },
  },
  {
    label: '토핑 올리기',
    hint: '토핑을 아이스크림 위로 끌어 와요',
    guide(scene, guide) {
      const toppings = ICE_TOPPINGS.filter((t) => t.id !== 'none');
      const i = toppings.findIndex((t) => t.id === scene.order.topping);
      if (i < 0) guide.tap(shelfX(toppings.length, toppings.length + 1, 220), SHELF.y);
      else guide.drag({ x: shelfX(i, toppings.length + 1, 220), y: SHELF.y - 12 }, { x: BOARD.x, y: BOARD.y });
    },
    build(scene) {
      const ice = addIceCream(scene);
      const done = (toppingId) => {
        scene.recipe.topping = toppingId;
        ice.setRecipe(scene.recipe);
        scene.completeStep(); // 마지막 단계: 바로 판정
      };
      const toppings = ICE_TOPPINGS.filter((t) => t.id !== 'none');
      toppings.forEach((topping, i) => {
        const x = shelfX(i, toppings.length + 1, 220);
        const item = scene.track(createToppingItem(scene, x, SHELF.y - 12, topping.id));
        shelfLabel(scene, x, topping.name);
        scene.draggable(item, {
          onDrop: (dropX, dropY) => {
            if (!inside(dropX, dropY, BOARD)) return false;
            item.setVisible(false);
            done(topping.id);
            return true;
          },
        });
      });
      scene.track(createButton(scene, shelfX(toppings.length, toppings.length + 1, 220), SHELF.y, '토핑 없이', () => {
        if (scene.canAct() && !scene.stepDone) done('none');
      }, { width: 200, primary: false }));
    },
  },
];
