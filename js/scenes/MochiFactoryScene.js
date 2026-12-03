import { CONFIG } from '../config/gameConfig.js';
import { ANIMALS } from '../data/animalData.js';
import { MOCHI_STEPS } from '../data/mochiData.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { createAnimal } from '../ui/animalView.js';
import { drawMochi } from '../ui/mochiView.js';

const RULES = CONFIG.minigames.mochi;
const REACTION_MS = 1000;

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

    createTopBar(this, () => this.confirmQuit());

    // 왼쪽: 손님과 주문 말풍선
    this.customerLayer = this.add.container(0, 0);
    this.bubble = this.add.container(210, 255);
    const bubbleBg = this.add.graphics();
    bubbleBg.fillStyle(COLORS.cream, 1);
    bubbleBg.fillRoundedRect(-180, -110, 360, 220, 20);
    bubbleBg.fillTriangle(-20, 108, 20, 108, 0, 135);
    bubbleBg.lineStyle(3, COLORS.brown, 1);
    bubbleBg.strokeRoundedRect(-180, -110, 360, 220, 20);
    this.bubble.add(bubbleBg);
    this.orderLayer = this.add.container(0, 0);
    this.reactionText = addText(this, 0, 0, '', 'body').setWordWrapWidth(320, true);
    this.bubble.add([this.orderLayer, this.reactionText]);

    // 가운데: 만드는 중인 모찌
    const panel = this.add.graphics();
    panel.fillStyle(COLORS.cream, 1);
    panel.fillRoundedRect(440, 130, 400, 280, 20);
    panel.lineStyle(3, COLORS.brown, 1);
    panel.strokeRoundedRect(440, 130, 400, 280, 20);
    this.mochiGraphics = this.add.graphics({ x: 640, y: 250 });
    this.summaryText = addText(this, 640, 380, '', 'small');

    // 오른쪽: 남은 시간, 판매 수, 처음부터, 판매하기
    this.timeText = addText(this, 1080, 160, '', 'title');
    this.soldText = addText(this, 1080, 220, '', 'body');
    createButton(this, 1080, 330, '처음부터', () => this.resetRecipe(), { width: 240, primary: false });
    this.sellButton = createButton(this, 1080, 450, '판매하기', () => this.sell(), { width: 240 });

    // 아래: 단계 탭과 재료 버튼
    this.controls = this.add.container(0, 0);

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
    const mini = this.add.graphics({ x: -95, y: 5 }).setScale(0.5);
    drawMochi(mini, this.order);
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

  resetRecipe() {
    if (this.busy) return;
    this.recipe = emptyRecipe();
    this.stepIndex = 0;
    this.renderRecipe();
  }

  selectOption(stepKey, id) {
    if (this.busy) return;
    this.recipe[stepKey] = id;
    if (this.stepIndex < MOCHI_STEPS.length - 1) this.stepIndex += 1;
    this.renderRecipe();
  }

  isComplete() {
    return MOCHI_STEPS.every((step) => this.recipe[step.key] !== null);
  }

  renderRecipe() {
    drawMochi(this.mochiGraphics, this.recipe);
    const chosen = MOCHI_STEPS.filter((s) => this.recipe[s.key]).map((s) => optionName(s.key, this.recipe[s.key]));
    this.summaryText.setText(chosen.length ? chosen.join(' · ') : '반죽부터 골라 주세요');
    this.sellButton.setAlpha(this.isComplete() ? 1 : 0.5);

    this.controls.removeAll(true);

    // 단계 탭: 누르면 그 단계로 돌아가 재료를 바꿀 수 있다
    MOCHI_STEPS.forEach((step, i) => {
      const done = this.recipe[step.key] !== null;
      const label = `${i + 1}. ${step.label}${done ? ' ✓' : ''}`;
      const tab = createButton(this, 640 + (i - 1) * 196, 480, label, () => {
        if (this.busy) return;
        this.stepIndex = i;
        this.renderRecipe();
      }, { width: 180, primary: i === this.stepIndex });
      this.controls.add(tab);
    });

    // 현재 단계의 재료 버튼
    const step = MOCHI_STEPS[this.stepIndex];
    const count = step.options.length;
    step.options.forEach((option, i) => {
      const selected = this.recipe[step.key] === option.id;
      const x = 640 + (i - (count - 1) / 2) * 200;
      const button = createButton(this, x, 630, selected ? `✓ ${option.name}` : option.name,
        () => this.selectOption(step.key, option.id), { width: 190, primary: false });
      this.controls.add(button);
    });
  }

  sell() {
    if (this.busy || this.finished) return;
    if (!this.isComplete()) {
      this.summaryText.setText('⚠ 토핑까지 골라야 팔 수 있어요');
      return;
    }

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
