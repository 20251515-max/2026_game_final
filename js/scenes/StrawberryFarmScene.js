import { CONFIG } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { makeDraggable } from '../ui/dragHelper.js';
import { BASKET, createSeedBag, createWateringCan, createBasket } from '../ui/farmView.js';
import { createFarmPlot } from './farm/farmPlot.js';

// 딸기 농장 (spec.md "딸기 농장"). 씨앗을 빈 밭에 끌어다 심고, 물뿌리개로 물을 주면 저절로 자라고,
// 익은 딸기를 바구니로 끌어다 담는다. 밭 여러 칸을 동시에 키운다. 밭 한 칸의 상태는 farm/farmPlot.js
const RULES = CONFIG.minigames.farm;
const FINISH_DELAY_MS = 600; // 목표를 채운 뒤 결과 화면으로 가기 전 잠깐 보여 주는 시간

// 화면 배치: 가운데 왼쪽 밭(3칸 × 2줄), 아래 도구 선반, 오른쪽 시간·수확 수·바구니
const FIELD = { x: 510, y: 330, width: 780, height: 380, columns: 3, rows: 2, gapX: 240, gapY: 170 };
const SHELF = { x: 510, y: 620, width: 780, height: 130 };
const BASKET_AT = { x: 1080, y: 480 };

export class StrawberryFarmScene extends Phaser.Scene {
  constructor() {
    super('StrawberryFarmScene');
  }

  create() {
    this.remaining = RULES.timeLimit;
    this.harvested = 0;
    this.finished = false;

    createTopBar(this, () => this.confirmQuit());

    const panel = this.add.graphics();
    panel.fillStyle(0xcfe8b8, 1).fillRoundedRect(FIELD.x - FIELD.width / 2, FIELD.y - FIELD.height / 2 + 10, FIELD.width, FIELD.height - 20, 20);
    panel.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(FIELD.x - FIELD.width / 2, FIELD.y - FIELD.height / 2 + 10, FIELD.width, FIELD.height - 20, 20);
    panel.fillStyle(0xf3e3c8, 1).fillRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);
    panel.strokeRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);
    addText(this, FIELD.x, 125, '씨앗 심기 → 물 주기 → 익은 딸기를 바구니에 담기', 'small');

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
    addText(this, seedBag.x, SHELF.y + 52, '씨앗', 'small');
    this.draggable(seedBag, {
      onDrop: (x, y) => {
        const plot = this.plots.find((p) => p.contains(x, y));
        if (plot) plot.plant();
        return false;
      },
    });
    const can = createWateringCan(this, SHELF.x + 130, SHELF.y - 8).setDepth(10);
    addText(this, can.x, SHELF.y + 52, '물뿌리개', 'small');
    this.draggable(can, {
      onDrag: (x, y, dx, dy) => {
        const plot = this.plots.find((p) => p.contains(x, y));
        if (plot) plot.addWater(Math.hypot(dx, dy));
      },
      onDrop: () => false,
    });

    this.updateHud();
    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  update(time, delta) {
    if (this.finished || this.time.paused) return;
    this.plots.forEach((plot) => plot.update(delta / 1000));
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.timeText.setText(`${this.remaining}초`);
    this.countText.setText(`수확 ${this.harvested} / ${RULES.goal}`);
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  draggable(obj, options) {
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
    this.basket.setCount(this.harvested);
    this.updateHud();
    if (this.harvested >= RULES.goal) {
      this.finished = true; // 더 조작하지 못하게 막고 잠깐 뒤 결과로
      this.timer.remove();
      this.time.delayedCall(FINISH_DELAY_MS, () => this.goToResult(true));
    }
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 자라기를 멈춘다.
  confirmQuit() {
    if (this.finished) return;
    this.time.paused = true;
    showConfirm(this, '지금 나가면 이번 게임의 포인트를 받을 수 없어요.\n마을로 돌아갈까요?', {
      primaryLabel: '계속하기',
      secondaryLabel: '마을로 돌아가기',
      onPrimary: () => {
        this.time.paused = false;
      },
      onSecondary: () => {
        this.finished = true; // 중도 포기: 이번 판 포인트 없음
        this.time.paused = false;
        this.scene.start('VillageScene');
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
    let reward = 0;
    if (success) reward = CONFIG.reward.success;
    else if (this.harvested >= RULES.participationMin) reward = CONFIG.reward.participation;
    state.addPoints(reward);

    let rewardNote = '';
    if (!success) {
      rewardNote = reward > 0
        ? '참여 포인트를 받았어요'
        : `딸기를 ${RULES.participationMin}개 이상 수확하면 참여 포인트를 받을 수 있어요`;
    }

    this.scene.start('ResultScene', {
      gameId: 'farm',
      success,
      reward,
      reason: success
        ? `딸기 ${RULES.goal}개를 모두 수확했어요!`
        : `제한 시간이 끝났어요 (수확 ${this.harvested} / ${RULES.goal})`,
      rewardNote,
    });
  }
}
