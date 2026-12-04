import { CONFIG } from '../../config/gameConfig.js';
import { DOUGHS, FRUITS } from '../../data/mochiData.js';
import { addText } from '../../ui/theme.js';
import { createButton } from '../../ui/button.js';
import { createMochiView } from '../../ui/mochiView.js';
import {
  FLAP, createDoughBowl, createDoughBall, createDoughFlap, createRollingPin, createCuttingBoard,
  createFruit, createShaker, drawSprinkle, createGauge,
} from '../../ui/mochiKitchenView.js';

// 모찌 공장 5단계 (spec.md "모찌 공장"). 마지막 단계를 마치면 장면이 손님에게 전달해 판정한다. 단계마다 build(scene)이 작업대와 선반에 물체를 놓고 조작을 연결한다.
// scene이 주는 것 (MochiFactoryScene):
//   recipe: 지금 만드는 모찌 { dough, fruit, topping }
//   track(obj): 단계가 바뀌면 지울 물체로 등록, listen(event, fn): 단계가 바뀌면 끌 입력 등록
//   draggable(obj, options): 끌어서 놓기 (ui/dragHelper.js), worldPoint(pointer): 화면 좌표
//   setHint(text), completeStep(), canAct(), stepDone
const RULES = CONFIG.minigames.mochi;

// 화면 배치 (가운데 작업대, 아래 재료 선반)
export const BOARD = { x: 650, y: 330, width: 440, height: 270 };
export const SHELF = { x: 835, y: 595, width: 810, height: 140 };

const GAUGE_Y = BOARD.y + 115;

function inside(x, y, area) {
  return Math.abs(x - area.x) <= area.width / 2 && Math.abs(y - area.y) <= area.height / 2;
}

// 선반에 count개를 고르게 놓을 때 i번째의 x
function shelfX(i, count, gap) {
  return SHELF.x + (i - (count - 1) / 2) * gap;
}

// 선반 이름표 (물체를 끌어도 선반에 남는다)
function shelfLabel(scene, x, text) {
  scene.track(addText(scene, x, SHELF.y + 54, text, 'small'));
}

export const MOCHI_PROCESS = [
  {
    label: '반죽 고르기',
    hint: '주문한 색의 반죽 그릇을 작업대로 끌어다 놓아요',
    build(scene) {
      DOUGHS.forEach((dough, i) => {
        const x = shelfX(i, DOUGHS.length, 170);
        const bowl = scene.track(createDoughBowl(scene, x, SHELF.y - 20, dough.id).setScale(0.9));
        shelfLabel(scene, x, dough.name);
        scene.draggable(bowl, {
          onDrop: (dropX, dropY) => {
            if (!inside(dropX, dropY, BOARD)) return false;
            scene.recipe.dough = dough.id;
            bowl.setPosition(BOARD.x, BOARD.y).setScale(1);
            scene.completeStep();
            return true;
          },
        });
      });
    },
  },
  {
    label: '반죽 밀기',
    hint: '밀대를 반죽 위에 올리고 좌우로 문질러 납작하게 밀어요',
    build(scene) {
      const dough = scene.track(createDoughBall(scene, BOARD.x, BOARD.y - 10, scene.recipe.dough));
      const gauge = scene.track(createGauge(scene, BOARD.x, GAUGE_Y));
      const pin = scene.track(createRollingPin(scene, SHELF.x, SHELF.y));
      let rolled = 0;
      scene.draggable(pin, {
        onDrag: (x, y, dx) => {
          if (Math.abs(y - dough.y) > 70 || Math.abs(x - dough.x) > 200) return; // 반죽 위에서만
          rolled += Math.abs(dx);
          const progress = Math.min(1, rolled / RULES.rollDistance);
          dough.setScale(1 + 1.3 * progress, 1 + 0.6 * progress);
          gauge.setValue(progress);
          if (progress >= 1) scene.completeStep();
        },
        onDrop: (x, y) => inside(x, y, BOARD), // 작업대 위에 놓으면 그 자리에 둔다
      });
    },
  },
  {
    label: '과일 손질하기',
    hint: '주문한 과일을 도마에 올려요',
    build(scene) {
      scene.track(createCuttingBoard(scene, BOARD.x, BOARD.y - 10));
      const gauge = scene.track(createGauge(scene, BOARD.x, GAUGE_Y)).setVisible(false);
      const marks = scene.track(scene.add.graphics().setDepth(5)); // 자른 자국
      let fruit = null;
      let cuts = 0;
      let start = null;

      FRUITS.forEach((f, i) => {
        const x = shelfX(i, FRUITS.length, 150);
        const item = scene.track(createFruit(scene, x, SHELF.y - 10, f.id).setScale(0.75));
        shelfLabel(scene, x, f.name);
        scene.draggable(item, {
          onDrop: (dropX, dropY) => {
            if (fruit || !inside(dropX, dropY, BOARD)) return false;
            fruit = item;
            scene.recipe.fruit = f.id;
            item.setPosition(BOARD.x, BOARD.y - 10).setScale(1.2).disableInteractive();
            gauge.setVisible(true);
            scene.setHint(`과일 위를 위에서 아래로 쓱 그어 ${RULES.cuts}번 잘라요`);
            return true;
          },
        });
      });

      // 자르기: 과일 위에서 누른 채 세로로 cutSwipe 이상 그으면 한 번
      scene.listen('pointerdown', (pointer) => {
        start = fruit ? scene.worldPoint(pointer) : null;
      });
      scene.listen('pointerup', () => {
        start = null;
      });
      scene.listen('pointermove', (pointer) => {
        if (!fruit || !start || !pointer.isDown || scene.stepDone || !scene.canAct()) return;
        const p = scene.worldPoint(pointer);
        if (Math.abs(start.x - fruit.x) > 80 || Math.abs(p.x - fruit.x) > 80) return;
        if (Math.abs(p.y - start.y) < RULES.cutSwipe) return;
        const cutX = (start.x + p.x) / 2;
        marks.lineStyle(5, 0xffffff, 0.9).lineBetween(cutX, fruit.y - 70, cutX, fruit.y + 70);
        start = null; // 한 번 그을 때 한 번만 자른다
        cuts += 1;
        gauge.setValue(cuts / RULES.cuts);
        if (cuts < RULES.cuts) return;
        fruit.destroy();
        marks.clear();
        scene.track(createFruit(scene, BOARD.x, BOARD.y - 10, scene.recipe.fruit, { cut: true }).setScale(1.2));
        scene.completeStep();
      });
    },
  },
  {
    label: '감싸기',
    hint: '반죽을 빠르게 두 번 눌러 과일을 감싸요',
    build(scene) {
      // 납작한 반죽(두 자락을 붙여 한 장) 위에 손질한 과일
      const parts = [-1, 1].map((side) =>
        scene.track(createDoughFlap(scene, BOARD.x + side * FLAP.width / 2, BOARD.y - 10, scene.recipe.dough, side)));
      parts.push(scene.track(createFruit(scene, BOARD.x, BOARD.y - 10, scene.recipe.fruit, { cut: true })));
      const zone = scene.track(scene.add.zone(BOARD.x, BOARD.y - 10, FLAP.width * 2, FLAP.height)
        .setInteractive({ useHandCursor: true }));
      let lastTap = -Infinity;
      zone.on('pointerdown', () => {
        if (scene.stepDone || !scene.canAct()) return;
        const now = scene.time.now;
        if (now - lastTap > RULES.doubleTapMs) { // 첫 번째 누름
          lastTap = now;
          return;
        }
        parts.forEach((obj) => obj.destroy());
        const mochi = scene.track(createMochiView(scene, BOARD.x, BOARD.y - 10));
        mochi.setRecipe({ ...scene.recipe, topping: null });
        scene.completeStep();
      });
    },
  },
  {
    label: '토핑 뿌리기',
    hint: '토핑 통을 모찌 위에서 흔들어 뿌려요 (토핑 없는 주문은 [토핑 없이])',
    build(scene) {
      const mochi = scene.track(createMochiView(scene, BOARD.x, BOARD.y - 10));
      mochi.setRecipe({ ...scene.recipe, topping: null });
      const sprinkles = scene.track(scene.add.graphics().setDepth(2));
      const gauge = scene.track(createGauge(scene, BOARD.x, GAUGE_Y));
      let current = null;
      let shaken = 0;
      let dots = 0;

      const done = (toppingId) => {
        scene.recipe.topping = toppingId;
        sprinkles.clear();
        mochi.setRecipe(scene.recipe);
        scene.completeStep();
      };

      ['chocolate', 'sugar'].forEach((id, i) => {
        const x = shelfX(i, 3, 220);
        const shaker = scene.track(createShaker(scene, x, SHELF.y - 12, id));
        shelfLabel(scene, x, id === 'chocolate' ? '초콜릿' : '설탕가루');
        scene.draggable(shaker, {
          onDrag: (sx, sy, dx, dy) => {
            if (Phaser.Math.Distance.Between(sx, sy, mochi.x, mochi.y - 60) > 130) return; // 모찌 위에서만
            if (current !== id) { // 다른 토핑으로 바꾸면 처음부터
              current = id;
              shaken = 0;
              dots = 0;
              sprinkles.clear();
            }
            shaken += Math.hypot(dx, dy);
            while (dots < Math.floor(shaken / 40)) {
              dots += 1;
              drawSprinkle(sprinkles, id, mochi.x + Phaser.Math.Between(-70, 70), mochi.y + Phaser.Math.Between(-25, 55));
            }
            gauge.setValue(shaken / RULES.shakeDistance);
            if (shaken >= RULES.shakeDistance) done(id);
          },
        });
      });

      scene.track(createButton(scene, shelfX(2, 3, 220), SHELF.y, '토핑 없이', () => {
        if (scene.canAct() && !scene.stepDone) done('none');
      }, { width: 200, primary: false }));
    },
  },
];
