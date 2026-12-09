import { sound } from '../systems/sound.js';
import { CONFIG } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { goalReward } from '../systems/reward.js';
import { COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { makeDraggable } from '../ui/dragHelper.js';
import { BASKET, createSeedBag, createWateringCan, createBasket } from '../ui/farmView.js';
import { createFarmPlot } from './farm/farmPlot.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

// 딸기 농장 (spec.md "딸기 농장"). 씨앗을 빈 밭에 끌어다 심고, 물뿌리개로 물을 주면 저절로 자라고,
// 익은 딸기를 바구니로 끌어다 담는다. 밭 여러 칸을 동시에 키운다. 밭 한 칸의 상태는 farm/farmPlot.js
const RULES = CONFIG.minigames.farm;
const FINISH_DELAY_MS = 600; // 목표를 채운 뒤 결과 화면으로 가기 전 잠깐 보여 주는 시간

// 화면 배치: 가운데 왼쪽 밭(3칸 × 2줄), 아래 도구 선반, 오른쪽 시간·수확 수·바구니
const FIELD = { x: 510, y: 330, width: 780, height: 380, columns: 3, rows: 2, gapX: 240, gapY: 170 };
const SHELF = { x: 510, y: 620, width: 780, height: 130 };
const BASKET_AT = { x: 1080, y: 480 };
const TUTORIAL_GROW_SPEED = 3; // 튜토리얼에서는 딸기가 3배 빨리 자란다 (기다리는 시간 2초)
const TUTORIAL_GOAL = 3; // 튜토리얼: 밭 3곳을 함께 키워 3개 수확

export class StrawberryFarmScene extends Phaser.Scene {
  constructor() {
    super('StrawberryFarmScene');
  }

  // data.tutorial: 튜토리얼(연습 모드) — 밭 3곳을 함께 키워 3개 수확, 시간 제한·보상 없음 (ui/tutorialGuide.js)
  create(data) {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'outdoor', [{ x: 1078, y: 190, width: 240, height: 170 }]);
    this.tutorial = Boolean(data?.tutorial);
    this.goal = this.tutorial ? TUTORIAL_GOAL : RULES.goal;
    this.remaining = RULES.timeLimit;
    this.harvested = 0;
    this.finished = false;

    createTopBar(this, () => this.confirmQuit(), '나가기');

    const panel = this.add.graphics();
    panel.fillStyle(0xcfe8b8, 1).fillRoundedRect(FIELD.x - FIELD.width / 2, FIELD.y - FIELD.height / 2 + 10, FIELD.width, FIELD.height - 20, 20);
    panel.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(FIELD.x - FIELD.width / 2, FIELD.y - FIELD.height / 2 + 10, FIELD.width, FIELD.height - 20, 20);
    panel.fillStyle(0xf3e3c8, 1).fillRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);
    panel.strokeRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);

    // 밭
    this.plots = [];
    for (let row = 0; row < FIELD.rows; row++) {
      for (let col = 0; col < FIELD.columns; col++) {
        const x = FIELD.x + (col - (FIELD.columns - 1) / 2) * FIELD.gapX;
        const y = FIELD.y + (row - (FIELD.rows - 1) / 2) * FIELD.gapY;
        this.plots.push(createFarmPlot(this, x, y, (plot, berry) => this.makeHarvestable(plot, berry)));
      }
    }

    // 오른쪽: 남은 시간, 수확 수, 바구니
    this.timeText = addText(this, 1080, 160, '', 'title');
    this.countText = addText(this, 1080, 220, '', 'body');
    this.basket = createBasket(this, BASKET_AT.x, BASKET_AT.y);
    addText(this, BASKET_AT.x, BASKET_AT.y + BASKET.height / 2 + 20, '바구니', 'small');

    // 아래: 씨앗 봉투와 물뿌리개 (쓰고 나면 제자리로 돌아온다)
    const seedBag = createSeedBag(this, SHELF.x - 130, SHELF.y - 8).setDepth(10);
    this.tools = { seed: { x: seedBag.x, y: seedBag.y } };
    addText(this, seedBag.x, SHELF.y + 52, '씨앗', 'small');
    this.draggable(seedBag, {
      onDrop: (x, y) => {
        const plot = this.plots.find((p) => p.contains(x, y));
        if (plot) plot.plant();
        return false;
      },
    });
    const can = createWateringCan(this, SHELF.x + 130, SHELF.y - 8).setDepth(10);
    this.tools.can = { x: can.x, y: can.y };
    addText(this, can.x, SHELF.y + 52, '물뿌리개', 'small');
    this.draggable(can, {
      onDrag: (x, y, dx, dy) => {
        const plot = this.plots.find((p) => p.contains(x, y));
        if (plot) plot.addWater(Math.hypot(dx, dy));
      },
      onDrop: () => false,
    });

    this.updateHud();
    this.guide = this.tutorial ? new TutorialGuide(this, 'farm') : null;
    this.guideStep = null;
    if (!this.tutorial) this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  update(time, delta) {
    if (this.finished || this.time.paused) return;
    const seconds = (delta / 1000) * (this.tutorial ? TUTORIAL_GROW_SPEED : 1);
    this.plots.forEach((plot) => plot.update(seconds));
    if (this.guide) this.updateGuide();
  }

  // 튜토리얼: 밭 3곳을 함께 키운다. 밭 상태를 보고 지금 할 일을 안내한다
  // (3곳까지 씨앗 심기 → 심은 밭마다 물 주기 → 익은 딸기 담기, 그 사이는 함께 자라는 중)
  updateGuide() {
    const ripe = this.plots.find((p) => p.state === 'ripe');
    const planted = this.plots.find((p) => p.state === 'planted');
    const empty = this.plots.find((p) => p.state === 'empty');
    const used = this.plots.filter((p) => p.state !== 'empty').length + this.harvested;
    let step = 'grow';
    if (used < this.goal) step = `seed${used}`;
    else if (planted) step = `water${this.plots.indexOf(planted)}`;
    else if (ripe) step = `ripe${this.plots.indexOf(ripe)}:${this.harvested}`;
    if (step === this.guideStep) return;
    this.guideStep = step;
    if (used < this.goal) {
      this.guide.say(`빈 밭 여러 곳에 씨앗을 심어요 (${used}/${this.goal})`);
      this.guide.drag(this.tools.seed, empty);
    } else if (planted) {
      this.guide.say('심은 밭마다 물뿌리개를 흔들어 물을 줘요');
      this.guide.dragRub(this.tools.can, planted, 120);
    } else if (ripe) {
      this.guide.say(`익은 딸기를 바구니에 담아요 (${this.harvested}/${this.goal})`);
      this.guide.drag({ x: ripe.x, y: ripe.y - 20 }, BASKET_AT);
    } else {
      this.guide.say('여러 밭이 한꺼번에 자라요!');
      this.guide.hideHand();
    }
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.timeText.setText(this.tutorial ? '연습' : `${this.remaining}초`);
    this.countText.setText(`수확 ${this.harvested} / ${this.goal}`);
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  draggable(obj, options) {
    obj.on('dragstart', () => { if (this.canAct()) sound.play('pick'); });
    return makeDraggable(obj, {
      ...options,
      canDrag: () => this.canAct(),
      onDrag: options.onDrag && ((...args) => { if (this.canAct()) options.onDrag(...args); }),
      onDrop: options.onDrop && ((...args) => this.canAct() && options.onDrop(...args)),
    });
  }

  // 익은 딸기: 바구니에 놓으면 수확, 다른 곳에 놓으면 밭으로 돌아간다
  makeHarvestable(plot, berry) {
    this.draggable(berry, {
      onDrop: (x, y) => {
        if (Math.abs(x - BASKET_AT.x) > BASKET.width / 2 + 20 || Math.abs(y - BASKET_AT.y) > BASKET.height / 2 + 20) return false;
        plot.harvest();
        this.harvest();
        return true;
      },
    });
  }

  harvest() {
    this.harvested += 1;
    sound.play('harvest');
    this.basket.setCount(this.harvested);
    this.updateHud();
    if (this.tutorial && this.harvested >= this.goal) {
      this.finished = true;
      this.guide.say('');
      this.guide.hideHand();
      this.time.delayedCall(FINISH_DELAY_MS, () => this.guide.complete());
      return;
    }
    if (!this.tutorial && this.harvested >= this.goal) {
      this.finished = true; // 더 조작하지 못하게 막고 잠깐 뒤 결과로
      this.timer.remove();
      this.time.delayedCall(FINISH_DELAY_MS, () => this.goToResult(true));
    }
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 자라기를 멈춘다.
  confirmQuit() {
    if (this.tutorial) { // 튜토리얼은 잃을 것이 없어 바로 나간다
      this.scene.start('MinigameCenterScene');
      return;
    }
    if (this.finished) return;
    this.time.paused = true;
    showQuitConfirm(this, {
      onContinue: () => {
        this.time.paused = false;
      },
      onLeave: (target) => {
        this.finished = true; // 중도 포기: 이번 판 포인트 없음
        this.time.paused = false;
        this.scene.start(target);
      },
    });
  }

  // 시간이 끝났을 때 (한 판에 한 번)
  finish(success) {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();
    this.goToResult(success);
  }

  goToResult(success) {
    // 목표 달성형 보상 (systems/reward.js)
    const { reward, title, note } = goalReward({
      success, remaining: this.remaining, count: this.harvested, failPerUnit: RULES.failPerUnit, unit: '수확',
    });
    state.addPoints(reward);

    this.scene.start('ResultScene', {
      gameId: 'farm',
      success,
      title,
      reward,
      reason: success
        ? `딸기 ${RULES.goal}개를 모두 수확했어요!`
        : `제한 시간이 끝났어요 (수확 ${this.harvested} / ${RULES.goal})`,
      rewardNote: note,
    });
  }
}
