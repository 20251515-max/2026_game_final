import { CONFIG } from '../config/gameConfig.js';
import { ANIMALS } from '../data/animalData.js';
import { MOCHI_STEPS } from '../data/mochiData.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { createAnimal } from '../ui/animalView.js';
import { createMochiView } from '../ui/mochiView.js';
import { createBubble } from '../ui/bubbleView.js';
import { makeDraggable } from '../ui/dragHelper.js';
import { MOCHI_PROCESS, BOARD, SHELF } from './mochi/mochiSteps.js';

const RULES = CONFIG.minigames.mochi;
const REACTION_MS = 1000;
const STEP_DELAY_MS = 350; // 한 단계를 마치고 다음 단계로 넘어가기 전 잠깐 보여 주는 시간

function emptyRecipe() {
  return { dough: null, fruit: null, topping: null };
}

function randomRecipe() {
  const recipe = {};
  MOCHI_STEPS.forEach((step) => {
    recipe[step.key] = Phaser.Utils.Array.GetRandom(step.options).id;
  });
  return recipe;
}

function optionName(stepKey, id) {
  const step = MOCHI_STEPS.find((s) => s.key === stepKey);
  return step.options.find((o) => o.id === id).name;
}

export class MochiFactoryScene extends Phaser.Scene {
  constructor() {
    super('MochiFactoryScene');
  }

  create() {
    this.remaining = RULES.timeLimit;
    this.sold = 0;
    this.finished = false;
    this.busy = false; // 손님 반응을 보여 주는 동안 입력을 막는다
    this.recipe = emptyRecipe();
    this.stepIndex = 0;
    this.stepDone = false;
    this.stepObjects = [];
    this.stepListeners = [];
    this.stepTimer = null;

    createTopBar(this, () => this.confirmQuit());

    // 왼쪽: 손님과 주문 말풍선
    this.customerLayer = this.add.container(0, 0);
    this.bubble = createBubble(this, 210, 255, 360, 220);
    this.orderLayer = this.add.container(0, 0);
    this.reactionText = addText(this, 0, 0, '', 'body').setWordWrapWidth(320, true);
    this.bubble.add([this.orderLayer, this.reactionText]);

    // 가운데: 단계 이름과 안내, 작업대 / 아래: 재료 선반
    this.stepTitle = addText(this, BOARD.x, 140, '', 'body');
    this.hintText = addText(this, BOARD.x, 174, '', 'small');
    const panel = this.add.graphics();
    panel.fillStyle(COLORS.cream, 1);
    panel.fillRoundedRect(BOARD.x - BOARD.width / 2, BOARD.y - BOARD.height / 2, BOARD.width, BOARD.height, 20);
    panel.lineStyle(3, COLORS.brown, 1);
    panel.strokeRoundedRect(BOARD.x - BOARD.width / 2, BOARD.y - BOARD.height / 2, BOARD.width, BOARD.height, 20);
    panel.fillStyle(0xf3e3c8, 1);
    panel.fillRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);
    panel.strokeRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);

    // 오른쪽: 남은 시간, 판매 수, 처음부터
    this.timeText = addText(this, 1080, 160, '', 'title');
    this.soldText = addText(this, 1080, 220, '', 'body');
    createButton(this, 1080, 320, '처음부터', () => this.resetRecipe(), { width: 240, primary: false });

    this.nextCustomer();
    this.updateHud();

    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.timeText.setText(`${this.remaining}초`);
    this.soldText.setText(`판매 ${this.sold} / ${RULES.goal}`);
  }

  nextCustomer() {
    this.order = randomRecipe();
    this.customerLayer.removeAll(true);
    const species = Phaser.Utils.Array.GetRandom(ANIMALS).id;
    this.customer = createAnimal(this, 210, 520, species, { scale: 0.8 });
    this.customerLayer.add(this.customer);
    this.showOrder();
    this.resetRecipe();
  }

  showOrder() {
    this.reactionText.setText('');
    this.orderLayer.removeAll(true);
    this.orderLayer.add(addText(this, 0, -85, '주문', 'small'));
    const mini = createMochiView(this, -95, 5).setScale(0.5);
    mini.setRecipe(this.order);
    this.orderLayer.add(mini);
    MOCHI_STEPS.forEach((step, i) => {
      const name = optionName(step.key, this.order[step.key]);
      const label = step.key === 'dough' ? `${name} 반죽` : name;
      this.orderLayer.add(addText(this, 70, -40 + i * 40, label, 'body'));
    });
    this.orderLayer.setVisible(true);
  }

  showReaction(message, mood) {
    this.orderLayer.setVisible(false);
    this.reactionText.setText(message);
    this.customer.setMood(mood);
  }

  // 같은 주문으로 1단계부터 다시 만든다
  resetRecipe() {
    if (this.busy || this.finished) return;
    this.recipe = emptyRecipe();
    this.startStep(0);
  }

  isComplete() {
    return MOCHI_STEPS.every((step) => this.recipe[step.key] !== null);
  }

  // ── 단계 진행 (각 단계의 조작은 mochi/mochiSteps.js) ──
  startStep(index) {
    this.clearStep();
    this.stepIndex = index;
    this.stepDone = false;
    const step = MOCHI_PROCESS[index];
    this.stepTitle.setText(`${index + 1}/${MOCHI_PROCESS.length} ${step.label}`);
    this.setHint(step.hint);
    step.build(this);
  }

  clearStep() {
    if (this.stepTimer) this.stepTimer.remove();
    this.stepTimer = null;
    this.stepObjects.forEach((obj) => obj.destroy());
    this.stepObjects = [];
    this.stepListeners.forEach(([event, fn]) => this.input.off(event, fn));
    this.stepListeners = [];
  }

  completeStep() {
    if (this.stepDone) return;
    this.stepDone = true;
    // 마지막 단계(토핑)를 마치면 손님에게 바로 전달해 판정한다
    const last = this.stepIndex === MOCHI_PROCESS.length - 1;
    this.stepTimer = this.time.delayedCall(STEP_DELAY_MS, () => (last ? this.sell() : this.startStep(this.stepIndex + 1)));
  }

  canAct() {
    return !this.busy && !this.finished && !this.time.paused;
  }

  setHint(text) {
    this.hintText.setText(text);
  }

  track(obj) {
    this.stepObjects.push(obj);
    return obj;
  }

  listen(event, fn) {
    this.input.on(event, fn);
    this.stepListeners.push([event, fn]);
  }

  draggable(obj, options) {
    const active = () => this.canAct() && !this.stepDone;
    return makeDraggable(obj, {
      ...options,
      canDrag: active,
      onDrag: options.onDrag && ((...args) => { if (active()) options.onDrag(...args); }),
      onDrop: options.onDrop && ((...args) => active() && options.onDrop(...args)),
    });
  }

  worldPoint(pointer) {
    return this.cameras.main.getWorldPoint(pointer.x, pointer.y);
  }

  // 토핑까지 마친 모찌를 손님에게 전달하고 주문과 비교한다
  sell() {
    if (this.busy || this.finished) return;
    if (!this.isComplete()) return;

    const matched = MOCHI_STEPS.every((step) => this.recipe[step.key] === this.order[step.key]);
    this.busy = true;

    if (matched) {
      this.sold += 1;
      this.updateHud();
      this.showReaction('♥ 고마워요!\n정말 맛있겠다!', 'happy');
      if (this.sold >= RULES.goal) {
        this.timer.remove();
        this.time.delayedCall(REACTION_MS, () => this.finish(true));
        return;
      }
      this.time.delayedCall(REACTION_MS, () => {
        this.busy = false;
        this.nextCustomer();
      });
    } else {
      this.showReaction('앗, 주문이랑 달라요…\n다시 만들어 줄래요?', 'sad');
      this.time.delayedCall(REACTION_MS, () => {
        this.busy = false;
        this.customer.setMood('normal');
        this.showOrder();
        this.resetRecipe();
      });
    }
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 진행을 멈춘다.
  confirmQuit() {
    if (this.finished || this.sold >= RULES.goal) return;
    this.time.paused = true;
    this.tweens.pauseAll();
    showConfirm(this, '지금 나가면 이번 게임의 포인트를 받을 수 없어요.\n마을로 돌아갈까요?', {
      primaryLabel: '계속하기',
      secondaryLabel: '마을로 돌아가기',
      onPrimary: () => {
        this.time.paused = false;
        this.tweens.resumeAll();
      },
      onSecondary: () => {
        this.finished = true; // 중도 포기: 이번 판 포인트 없음
        this.time.paused = false;
        this.scene.start('VillageScene');
      },
    });
  }

  // 한 판에 한 번만 불린다
  finish(success) {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();

    let reward = 0;
    if (success) reward = CONFIG.reward.success;
    else if (this.sold >= RULES.participationMin) reward = CONFIG.reward.participation;
    state.addPoints(reward);

    let rewardNote = '';
    if (!success) {
      rewardNote = reward > 0
        ? '참여 포인트를 받았어요'
        : `모찌를 ${RULES.participationMin}개 이상 팔면 참여 포인트를 받을 수 있어요`;
    }

    this.scene.start('ResultScene', {
      gameId: 'mochi',
      success,
      reward,
      reason: success
        ? `주문 ${RULES.goal}개를 모두 팔았어요!`
        : `제한 시간이 끝났어요 (판매 ${this.sold} / ${RULES.goal})`,
      rewardNote,
    });
  }
}
