import { sound } from '../../systems/sound.js';
import { CONFIG } from '../../config/gameConfig.js';
import { FILLINGS, FILLINGS_PER_KIMBAP, getMenu } from '../../data/kimbapData.js';
import { COLORS } from '../../ui/theme.js';
import { createGauge } from '../../ui/gaugeView.js';
import {
  SHEET, ROLL, createMat, createNori, createRice, createRiceBowl, createSpatula, createFilling, createShelfFilling, createRoll,
  createSesameShaker, drawSesame,
} from '../../ui/kimbapView.js';
import { BOARD, SHELF, GAUGE_Y, inside, shelfX, shelfLabel } from '../cooking/kitchenLayout.js';

// 김밥 가게 5단계 (spec.md "김밥 가게"). 마지막 단계(깨 뿌리기)를 마치면 장면이 손님에게 전달해 판정한다.
// 단계마다 build(scene)이 작업대와 선반에 물체를 놓고 조작을 연결한다.
// scene이 주는 것은 cooking/CookingOrderScene.js 맨 위 설명 참고. recipe: { fillings: [올린 재료 id] }
const RULES = CONFIG.minigames.kimbap;

const SHEET_Y = BOARD.y - 14; // 김발과 김의 가운데 (아래 진행 막대와 겹치지 않게)
const SHEET_AREA = { x: BOARD.x, y: SHEET_Y, width: SHEET.width, height: SHEET.height };
const ROWS = [40, 0, -40]; // 재료를 올리는 줄 (밥 아래쪽부터)

// 김밥에 같은 간격으로 count곳의 자른 틈을 그린다 (자를 곳은 모두 RULES.cuts + 1조각이 되는 자리)
function drawCuts(g, roll, count) {
  g.clear().fillStyle(COLORS.cream, 1);
  for (let i = 1; i <= count; i++) {
    const x = roll.x - ROLL.width / 2 + (ROLL.width * i) / (RULES.cuts + 1);
    g.fillRect(x - 4, roll.y - ROLL.height / 2 - 4, 8, ROLL.height + 8);
  }
}

// 김발 위의 김, 밥, 올린 재료를 그린다
function addSheet(scene, { rice = true, fillings = [] } = {}) {
  scene.track(createMat(scene, BOARD.x, SHEET_Y));
  scene.track(createNori(scene, BOARD.x, SHEET_Y));
  if (rice) scene.track(createRice(scene, BOARD.x, SHEET_Y));
  fillings.forEach((id, i) => scene.track(createFilling(scene, BOARD.x, SHEET_Y + ROWS[i], id)));
}

// guide(scene, guide): 튜토리얼에서 지금 할 조작을 손가락으로 보여 준다 (ui/tutorialGuide.js)
const ON_SHEET = { x: BOARD.x, y: SHEET_Y };
export const KIMBAP_PROCESS = [
  {
    label: '밥 펴기',
    hint: '밥공기를 김 위로 끌어 와요',
    guide(scene, guide) {
      if (scene.stepPhase === 0) guide.drag({ x: shelfX(0, 2, 260), y: SHELF.y - 12 }, ON_SHEET);
      else guide.dragRub({ x: shelfX(1, 2, 260), y: SHELF.y - 12 }, ON_SHEET, 200);
    },
    build(scene) {
      addSheet(scene, { rice: false });
      const gauge = scene.track(createGauge(scene, BOARD.x, GAUGE_Y)).setVisible(false);
      const bowl = scene.track(createRiceBowl(scene, shelfX(0, 2, 260), SHELF.y - 12));
      shelfLabel(scene, bowl.x, '밥');
      const spatula = scene.track(createSpatula(scene, shelfX(1, 2, 260), SHELF.y - 12).setAngle(-90).setScale(0.8).setAlpha(0.4));
      shelfLabel(scene, spatula.x, '주걱');
      let spread = 0;

      scene.draggable(bowl, {
        onDrop: (x, y) => {
          if (!inside(x, y, SHEET_AREA)) return false;
          scene.saveUndo(); // 되돌리면 밥을 펴기 전으로
          bowl.setVisible(false).disableInteractive();
          const rice = scene.track(createRice(scene, BOARD.x, SHEET_Y).setScale(0.3));
          spatula.setAlpha(1);
          gauge.setVisible(true);
          scene.stepPhase = 1;
          scene.setHint('주걱으로 밥을 문질러 펴요');
          scene.draggable(spatula, {
            onDrag: (sx, sy, dx, dy) => {
              if (!inside(sx, sy, SHEET_AREA)) return; // 김 위에서만
              spread += Math.hypot(dx, dy);
              const progress = Math.min(1, spread / RULES.spreadDistance);
              rice.setScale(0.3 + 0.7 * progress);
              sound.play('rub');
              gauge.setValue(progress);
              if (progress >= 1) scene.completeStep();
            },
          });
          return true;
        },
      });
    },
  },
  {
    label: '재료 올리기',
    hint: '',
    guide(scene, guide) {
      const next = getMenu(scene.order.menu).fillings.find((id) => !scene.recipe.fillings.includes(id));
      if (!next) return;
      const i = FILLINGS.findIndex((f) => f.id === next);
      guide.drag({ x: shelfX(i, FILLINGS.length, 112), y: SHELF.y - 12 }, ON_SHEET);
    },
    build(scene) {
      const placed = scene.recipe.fillings;
      const updateHint = () => scene.setHint(`주문한 재료를 밥 위에 올려요 (${placed.length}/${FILLINGS_PER_KIMBAP})`);
      updateHint();
      addSheet(scene, { fillings: placed });
      FILLINGS.forEach((filling, i) => {
        const x = shelfX(i, FILLINGS.length, 112);
        // 선반에서는 작게 보여 주고, 잡기 쉽게 판정 범위를 세로로 넓힌다 (ui/kimbapView.js SHELF_FILLING)
        const item = scene.track(createShelfFilling(scene, x, SHELF.y - 12, filling.id));
        shelfLabel(scene, x, filling.name);
        scene.draggable(item, {
          onDrop: (dropX, dropY) => {
            if (inside(dropX, dropY, SHEET_AREA) && !placed.includes(filling.id) && placed.length < FILLINGS_PER_KIMBAP) {
              scene.saveUndo();
              scene.track(createFilling(scene, BOARD.x, SHEET_Y + ROWS[placed.length], filling.id));
              placed.push(filling.id);
              updateHint();
              if (placed.length >= FILLINGS_PER_KIMBAP) scene.completeStep();
            }
            return false; // 선반의 재료는 늘 제자리로 돌아간다 (밥 위에는 한 줄이 새로 생긴다)
          },
        });
      });
    },
  },
  {
    label: '김밥 말기',
    hint: '아래에서 위로 쓸어 올려 김밥을 말아요',
    guide(scene, guide) {
      guide.drag({ x: BOARD.x, y: BOARD.y + 100 }, { x: BOARD.x, y: BOARD.y - 110 });
    },
    build(scene) {
      scene.track(createMat(scene, BOARD.x, SHEET_Y));
      // 김·밥·재료를 한 묶음으로: 말수록 아래쪽부터 줄어들고 아래 끝에 김밥이 굵어진다
      const sheet = scene.track(scene.add.container(BOARD.x, SHEET_Y));
      sheet.add([createNori(scene, 0, 0), createRice(scene, 0, 0)]);
      scene.recipe.fillings.forEach((id, i) => sheet.add(createFilling(scene, 0, ROWS[i], id)));
      const top = SHEET_Y - SHEET.height / 2;
      const roll = scene.track(createRoll(scene, BOARD.x, top + SHEET.height).setScale(0.9, 0.3));
      const gauge = scene.track(createGauge(scene, BOARD.x, GAUGE_Y));
      let rolled = 0;
      let last = null;

      scene.listen('pointerdown', (pointer) => {
        const p = scene.worldPoint(pointer);
        last = inside(p.x, p.y, BOARD) ? p : null;
      });
      scene.listen('pointerup', () => {
        last = null;
      });
      scene.listen('pointermove', (pointer) => {
        if (!last || !pointer.isDown || scene.stepDone || !scene.canAct()) return;
        const p = scene.worldPoint(pointer);
        if (p.y < last.y) rolled += last.y - p.y; // 위로 쓸어 올린 만큼만
        last = p;
        const progress = Math.min(1, rolled / RULES.rollDistance);
        const left = 1 - 0.8 * progress; // 남은 김의 비율
        sheet.setScale(1, left);
        sheet.y = top + (SHEET.height * left) / 2;
        roll.setScale(0.9 + 0.1 * progress, 0.3 + 0.7 * progress);
        roll.y = top + SHEET.height * left;
        sound.play('rub');
        gauge.setValue(progress);
        if (progress >= 1) {
          sheet.setVisible(false);
          roll.y = SHEET_Y;
          scene.completeStep();
        }
      });
    },
  },
  {
    label: '김밥 자르기',
    hint: `김밥 위를 위에서 아래로 그어 ${RULES.cuts}번 잘라요`,
    guide(scene, guide) {
      guide.drag({ x: BOARD.x, y: SHEET_Y - 90 }, { x: BOARD.x, y: SHEET_Y + 90 });
    },
    build(scene) {
      const roll = scene.track(createRoll(scene, BOARD.x, SHEET_Y));
      const marks = scene.track(scene.add.graphics().setDepth(5)); // 자른 틈
      const gauge = scene.track(createGauge(scene, BOARD.x, GAUGE_Y));
      let cuts = 0;
      let start = null;

      scene.listen('pointerdown', (pointer) => {
        start = scene.worldPoint(pointer);
      });
      scene.listen('pointerup', () => {
        start = null;
      });
      // 김밥을 세로로 가로질러 그으면 어디를 그었든 다음 자리(같은 간격)가 잘린다
      scene.listen('pointermove', (pointer) => {
        if (!start || !pointer.isDown || scene.stepDone || !scene.canAct()) return;
        const p = scene.worldPoint(pointer);
        if (Math.abs(start.x - roll.x) > ROLL.width / 2) return;
        if (Math.abs(p.y - start.y) < RULES.cutSwipe) return;
        if (Math.min(p.y, start.y) > roll.y || Math.max(p.y, start.y) < roll.y) return; // 김밥을 가로질러야 한다
        start = null; // 한 번 그을 때 한 번만 자른다
        cuts += 1;
        drawCuts(marks, roll, cuts);
        sound.play('chop');
        gauge.setValue(cuts / RULES.cuts);
        if (cuts >= RULES.cuts) scene.completeStep();
      });
    },
  },
  {
    label: '깨 뿌리기',
    hint: '깨 통을 김밥 위에서 흔들어요',
    guide(scene, guide) {
      guide.dragRub({ x: SHELF.x, y: SHELF.y - 14 }, { x: BOARD.x, y: SHEET_Y - 60 }, 200);
    },
    build(scene) {
      const roll = scene.track(createRoll(scene, BOARD.x, SHEET_Y));
      drawCuts(scene.track(scene.add.graphics().setDepth(1)), roll, RULES.cuts);
      const sesame = scene.track(scene.add.graphics().setDepth(2));
      const gauge = scene.track(createGauge(scene, BOARD.x, GAUGE_Y));
      const shaker = scene.track(createSesameShaker(scene, SHELF.x, SHELF.y - 14).setScale(0.85));
      shelfLabel(scene, shaker.x, '깨');
      let shaken = 0;
      let dots = 0;
      scene.draggable(shaker, {
        onDrag: (x, y, dx, dy) => {
          if (Math.abs(x - roll.x) > ROLL.width / 2 + 20 || y > roll.y + 20 || y < roll.y - 160) return; // 김밥 위에서만
          shaken += Math.hypot(dx, dy);
          while (dots < Math.floor(shaken / 25)) {
            dots += 1;
            const sx = roll.x + Phaser.Math.Between(-ROLL.width / 2 + 24, ROLL.width / 2 - 24);
            drawSesame(sesame, sx, roll.y + Phaser.Math.Between(-ROLL.height / 2 + 10, ROLL.height / 2 - 10));
          }
          const progress = Math.min(1, shaken / RULES.sesameDistance);
          sound.play('shake');
          gauge.setValue(progress);
          if (progress >= 1) scene.completeStep();
        },
      });
    },
  },
];
