import { sound } from '../../systems/sound.js';
import { CONFIG } from '../../config/gameConfig.js';
import { ANIMALS } from '../../data/animalData.js';
import { state } from '../../systems/state.js';
import { COLORS, addText } from '../../ui/theme.js';
import { createButton } from '../../ui/button.js';
import { createTopBar } from '../../ui/topBar.js';
import { showQuitConfirm } from '../../ui/popup.js';
import { createAnimal } from '../../ui/animalView.js';
import { createBubble } from '../../ui/bubbleView.js';
import { makeDraggable } from '../../ui/dragHelper.js';
import { goalReward } from '../../systems/reward.js';
import { TutorialGuide } from '../../ui/tutorialGuide.js';
import { BOARD, SHELF, CUSTOMER, BUBBLE, TITLE, HUD_X } from './kitchenLayout.js';
import { drawKitchenBackground, drawTableShadow, counterMask } from '../../ui/kitchenBackgroundView.js';

const REACTION_MS = 1000;
const STEP_DELAY_MS = 350; // 한 단계를 마치고 다음 단계로 넘어가기 전 잠깐 보여 주는 시간

// 손님 주문대로 요리를 직접 만들어 파는 미니게임의 공통 장면 (모찌 공장, 김밥 가게).
// 손님·주문 말풍선, 제한 시간, 판매 수, 단계 진행, 판정, 보상, 중도 포기, 결과 화면 이동을 맡는다.
// 게임마다 상속해서 아래를 정한다:
//   constructor: super(장면 이름, { gameId, itemName, process, background })
//     gameId: CONFIG.minigames의 키이자 결과 화면 id, itemName: 안내 문구에 쓰는 이름('모찌')
//     process: 단계 목록 [{ label, hint, build(scene) }] — 마지막 단계를 마치면 바로 판정한다
//     background: 가게 배경 그림 이름(예: 'bg_mochi'). 그림이 없으면 같은 구도를 도형으로 그린다
//   emptyRecipe(), randomOrder(), isComplete(), matches(): 만드는 중인 요리(this.recipe)와 주문(this.order)
//   tutorialOrder(): 튜토리얼에서 만들 정해진 주문
// 튜토리얼({ tutorial: true }): 정해진 주문 1개, 시간 제한 없음, 보상 없음. 단계마다 guide(scene, guide)가 손가락을 보여 준다.
//   drawOrder(layer): 주문 말풍선 안 내용
// 단계 build(scene)에 주는 것: recipe, track(obj), listen(event, fn), draggable(obj, options),
//   worldPoint(pointer), setHint(text), completeStep(), canAct(), stepDone, saveUndo()
// [← 되돌리기]: 마지막 행동 하나를 취소한다. 단계 build는 지금 recipe대로 화면을 그려야 한다(되돌린 뒤 다시 그리므로).
//   한 단계에서 여러 번 하는 행동(스쿱, 재료 등)은 recipe를 바꾸기 직전에 saveUndo()를 부른다.
//   saveUndo()를 부르지 않은 단계는 마치는 순간 그 단계를 시작할 때의 상태가 기록된다(되돌리면 그 단계를 다시 한다).
export class CookingOrderScene extends Phaser.Scene {
  constructor(key, { gameId, itemName, process, background = null }) {
    super(key);
    this.background = background;
    this.gameId = gameId;
    this.itemName = itemName;
    this.process = process;
    this.rules = CONFIG.minigames[gameId];
  }

  create(data) {
    this.tutorial = Boolean(data?.tutorial);
    this.goal = this.tutorial ? 1 : this.rules.goal;
    this.remaining = this.rules.timeLimit;
    this.sold = 0;
    this.finished = false;
    this.busy = false; // 손님 반응을 보여 주는 동안 입력을 막는다
    this.retryTimer = null; // 주문과 달라 다시 만들기 전 반응을 보여 주는 타이머
    this.recipe = this.emptyRecipe();
    this.stepIndex = 0;
    this.stepDone = false;
    this.stepObjects = [];
    this.stepListeners = [];
    this.stepTimer = null;
    this.history = []; // 되돌리기 기록 [{ stepIndex, recipe }]

    // 화면 배치는 kitchenLayout.js: 창턱 너머 손님과 왼쪽 주문 말풍선, 탁자 위 작업대와 선반, 오른쪽 시간·버튼
    drawKitchenBackground(this, this.background);
    createTopBar(this, () => this.confirmQuit(), '나가기');

    // 위: 창턱 너머에 선 손님(창턱 아래는 가려짐)과 왼쪽 주문 말풍선(꼬리는 손님 쪽)
    this.customerLayer = this.add.container(0, 0);
    this.customerLayer.setMask(counterMask(this));
    this.bubble = createBubble(this, BUBBLE.x, BUBBLE.y, BUBBLE.width, BUBBLE.height,
      { side: 'right', tailY: BUBBLE.tailY, tailTipX: BUBBLE.tipX - BUBBLE.x });
    this.orderLayer = this.add.container(0, 0);
    this.reactionText = addText(this, 0, 0, '', 'body').setWordWrapWidth(320, true);
    this.bubble.add([this.orderLayer, this.reactionText]);

    // 단계 이름과 안내(창 오른쪽) / 탁자 위: 작업대와 재료 선반
    this.stepTitle = addText(this, TITLE.x, TITLE.y - 17, '', 'body');
    this.hintText = addText(this, TITLE.x, TITLE.y + 17, '', 'small').setWordWrapWidth(TITLE.width - 30, true);
    const panel = this.add.graphics();
    drawTableShadow(panel, BOARD.x - BOARD.width / 2, BOARD.y - BOARD.height / 2, BOARD.width, BOARD.height, 20);
    drawTableShadow(panel, SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);
    panel.fillStyle(COLORS.cream, 1);
    panel.fillRoundedRect(BOARD.x - BOARD.width / 2, BOARD.y - BOARD.height / 2, BOARD.width, BOARD.height, 20);
    panel.lineStyle(3, COLORS.brown, 1);
    panel.strokeRoundedRect(BOARD.x - BOARD.width / 2, BOARD.y - BOARD.height / 2, BOARD.width, BOARD.height, 20);
    panel.fillStyle(0xf3e3c8, 1);
    panel.fillRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);
    panel.strokeRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);

    // 오른쪽: 남은 시간, 판매 수, 되돌리기, 처음부터
    this.timeText = addText(this, HUD_X, 160, '', 'title');
    this.soldText = addText(this, HUD_X, 220, '', 'body');
    this.undoButton = createButton(this, HUD_X, 320, '← 되돌리기', () => this.undo(), { width: 210, primary: false });
    createButton(this, HUD_X, 430, '처음부터', () => this.pressReset(), { width: 210, primary: false });

    this.guide = this.tutorial ? new TutorialGuide(this, this.gameId, { barY: null }) : null;
    this.nextCustomer();
    this.updateHud();

    if (!this.tutorial) this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.timeText.setText(this.tutorial ? '연습' : `${this.remaining}초`);
    this.soldText.setText(this.tutorial ? '' : `판매 ${this.sold} / ${this.goal}`);
  }

  nextCustomer() {
    this.order = this.tutorial ? this.tutorialOrder() : this.randomOrder();
    this.customerLayer.removeAll(true);
    const species = Phaser.Utils.Array.GetRandom(ANIMALS).id;
    this.customer = createAnimal(this, CUSTOMER.x, CUSTOMER.y, species, { scale: CUSTOMER.scale });
    this.customerLayer.add(this.customer);
    this.showOrder();
    this.resetRecipe();
  }

  showOrder() {
    this.reactionText.setText('');
    this.orderLayer.removeAll(true);
    this.orderLayer.add(addText(this, 0, -85, '주문', 'small'));
    this.drawOrder(this.orderLayer);
    this.orderLayer.setVisible(true);
  }

  showReaction(message, mood) {
    this.orderLayer.setVisible(false);
    this.reactionText.setText(message);
    this.customer.setMood(mood);
  }

  // [처음부터]: 언제 눌러도 바로 같은 주문으로 1단계부터 다시 만든다.
  // 주문과 달라 아쉬워하는 중이면 반응을 끝내고 바로 다시 시작한다. 정상 판매 반응 중에는 곧 다음 손님이 온다.
  pressReset() {
    if (this.finished || this.time.paused) return;
    if (this.retryTimer) {
      this.retryTimer.remove();
      this.retry();
      return;
    }
    this.resetRecipe();
  }

  // 같은 주문으로 1단계부터 다시 만든다
  resetRecipe() {
    if (this.busy || this.finished) return;
    this.recipe = this.emptyRecipe();
    this.history = [];
    this.startStep(0);
  }

  // ── 되돌리기 ──
  // 단계가 recipe를 바꾸기 직전에 부른다: 지금 상태를 기록한다
  saveUndo() {
    this.history.push({ stepIndex: this.stepIndex, recipe: structuredClone(this.recipe) });
    this.stepSaved = true;
    this.updateUndoButton();
  }

  // 마지막 기록으로 돌아가 그 단계를 다시 그린다 (판정 직전에 누르면 판정도 취소된다)
  undo() {
    if (!this.canAct() || this.history.length === 0) return;
    const { stepIndex, recipe } = this.history.pop();
    this.recipe = recipe;
    this.startStep(stepIndex);
  }

  updateUndoButton() {
    this.undoButton.setAlpha(this.history.length > 0 ? 1 : 0.4);
  }

  // ── 단계 진행 (각 단계의 조작은 게임별 Steps 파일) ──
  startStep(index) {
    this.clearStep();
    this.stepIndex = index;
    this.stepDone = false;
    this.stepSaved = false; // 이 단계에서 saveUndo()를 불렀는지
    this.stepPhase = 0; // 한 단계 안의 차례 (튜토리얼 손가락용. 예: 김밥 밥 펴기 0 밥공기 → 1 주걱)
    this.stepStart = structuredClone(this.recipe); // 이 단계를 시작할 때의 상태
    this.updateUndoButton();
    const step = this.process[index];
    this.stepTitle.setText(`${index + 1}/${this.process.length} ${step.label}`);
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
    if (!this.stepSaved) { // 한 번에 끝나는 단계: 되돌리면 이 단계를 다시 한다
      this.history.push({ stepIndex: this.stepIndex, recipe: this.stepStart });
      this.updateUndoButton();
    }
    // 마지막 단계를 마치면 손님에게 바로 전달해 판정한다
    const last = this.stepIndex === this.process.length - 1;
    if (!last) sound.play('step');
    this.stepTimer = this.time.delayedCall(STEP_DELAY_MS, () => (last ? this.sell() : this.startStep(this.stepIndex + 1)));
  }

  canAct() {
    return !this.busy && !this.finished && !this.time.paused;
  }

  // 단계 안내. 튜토리얼이면 손가락도 지금 할 조작으로 바꾼다
  setHint(text) {
    this.hintText.setText(text);
    if (this.guide) this.process[this.stepIndex].guide?.(this, this.guide);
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
    obj.on('dragstart', () => { if (active()) sound.play('pick'); });
    return makeDraggable(obj, {
      ...options,
      canDrag: active,
      onDrag: options.onDrag && ((...args) => { if (active()) options.onDrag(...args); }),
      onDrop: options.onDrop && ((...args) => {
        const kept = active() && options.onDrop(...args);
        if (kept) sound.play('drop');
        return kept;
      }),
    });
  }

  worldPoint(pointer) {
    return this.cameras.main.getWorldPoint(pointer.x, pointer.y);
  }

  // 다 만든 요리를 손님에게 전달하고 주문과 비교한다
  sell() {
    if (this.busy || this.finished) return;
    if (!this.isComplete()) return;

    const matched = this.matches();
    this.busy = true;

    if (matched) {
      this.sold += 1;
      this.updateHud();
      sound.play('sell');
      this.showReaction('♥ 고마워요!\n정말 맛있겠다!', 'happy');
      if (this.tutorial) {
        this.guide.hideHand();
        this.time.delayedCall(REACTION_MS, () => this.guide.complete());
        return;
      }
      if (this.sold >= this.goal) {
        this.timer.remove();
        this.time.delayedCall(REACTION_MS, () => this.finish(true));
        return;
      }
      this.time.delayedCall(REACTION_MS, () => {
        this.busy = false;
        this.nextCustomer();
      });
    } else {
      sound.play('wrong');
      this.showReaction('앗, 주문이랑 달라요…\n다시 만들어 줄래요?', 'sad');
      this.retryTimer = this.time.delayedCall(REACTION_MS, () => this.retry());
    }
  }

  // 주문과 달랐을 때: 손님 표정과 주문을 되돌리고 같은 주문으로 다시 만든다
  retry() {
    this.retryTimer = null;
    this.busy = false;
    this.customer.setMood('normal');
    this.showOrder();
    this.resetRecipe();
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 진행을 멈춘다.
  confirmQuit() {
    if (this.tutorial) { // 튜토리얼은 잃을 것이 없어 바로 나간다
      this.scene.start('MinigameCenterScene');
      return;
    }
    if (this.finished || this.sold >= this.goal) return;
    this.time.paused = true;
    this.tweens.pauseAll();
    showQuitConfirm(this, {
      onContinue: () => {
        this.time.paused = false;
        this.tweens.resumeAll();
      },
      onLeave: (target) => {
        this.finished = true; // 중도 포기: 이번 판 포인트 없음
        this.time.paused = false;
        this.scene.start(target);
      },
    });
  }

  // 한 판에 한 번만 불린다
  finish(success) {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();

    // 목표 달성형 보상 (systems/reward.js)
    const rules = this.rules;
    const { reward, title, note } = goalReward({
      success, remaining: this.remaining, count: this.sold, failPerUnit: rules.failPerUnit, unit: '판매',
    });
    state.addPoints(reward);

    this.scene.start('ResultScene', {
      gameId: this.gameId,
      success,
      title,
      reward,
      reason: success
        ? `주문 ${rules.goal}개를 모두 팔았어요!`
        : `제한 시간이 끝났어요 (판매 ${this.sold} / ${rules.goal})`,
      rewardNote: note,
    });
  }
}
