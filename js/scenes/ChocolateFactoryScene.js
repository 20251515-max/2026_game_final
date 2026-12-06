import { CONFIG } from '../config/gameConfig.js';
import { CHOCOLATES, DISCARD, getChocolate, pickChocolate } from '../data/chocolateData.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { createDPad } from '../ui/dpadView.js';
import { createBelt, createChocolate, createBin, createPressButton } from '../ui/chocolateView.js';

// 초콜릿 공장 (spec.md "초콜릿 공장"). 벨트 위 맨 앞 초콜릿을 종류에 맞는 키로 분류한다.
// ← 딸기(하트), ↑ 밀크(네모), → 화이트(동그라미), ↓ 말차(별), SPACE 부서진 초콜릿 버리기.
// 맞히면 콤보가 쌓여 점수가 커지고, 틀리거나 벨트 끝을 지나 놓치면 콤보만 0이 된다. 시간이 갈수록 벨트가 빨라진다.
const RULES = CONFIG.minigames.chocolate;
const BELT = { left: 50, right: 930, top: 240, height: 110 };
const BELT_Y = BELT.top + BELT.height / 2;
const CHOC_SIZE = 80;
const MIN_GAP = 100; // 벨트 위 초콜릿 사이 최소 간격(px)
const BIN_Y = 520;
const BIN_GAP = 175;
const SIDE_X = 1110;
const FINISH_DELAY_MS = 800;
const KEY_CODES = { LEFT: 'left', UP: 'up', RIGHT: 'right', DOWN: 'down', SPACE: 'space' };

export class ChocolateFactoryScene extends Phaser.Scene {
  constructor() {
    super('ChocolateFactoryScene');
  }

  create() {
    this.remaining = RULES.timeLimit;
    this.elapsed = 0; // 지난 시간(초): 속도가 빨라지는 기준
    this.score = 0;
    this.combo = 0;
    this.finished = false;
    this.chocolates = []; // 벨트 위 초콜릿 (앞쪽 = 0번)
    this.spawnWait = 0; // 다음 초콜릿까지 남은 시간(초)

    createTopBar(this, () => this.confirmQuit());
    createBelt(this, BELT.left, BELT.top, BELT.right - BELT.left, BELT.height);
    addText(this, BELT.right - 40, BELT.top - 22, '끝', 'small');

    // 분류 상자: ← ↑ → ↓ 초콜릿 4종 + 버리기
    this.bins = {};
    const keys = [...CHOCOLATES.map((c) => ({ key: c.key, id: c.id, label: c.label })), { key: DISCARD.key, id: null, label: DISCARD.label }];
    keys.forEach(({ key, id, label }, i) => {
      this.bins[key] = createBin(this, 140 + i * BIN_GAP, BIN_Y, id, label);
    });

    // 맨 앞 초콜릿 표시
    this.marker = addText(this, 0, BELT.top - 22, '▼', 'body').setVisible(false);
    this.feedback = addText(this, (BELT.left + BELT.right) / 2, 170, '', 'body');

    // 오른쪽: 남은 시간, 점수, 콤보, 방향 버튼, 버리기 버튼
    this.timeText = addText(this, SIDE_X, 135, '', 'title');
    this.scoreText = addText(this, SIDE_X, 190, '', 'body');
    this.comboText = addText(this, SIDE_X, 235, '', 'body');
    createDPad(this, SIDE_X, 410, { onPress: (key) => this.press(key) });
    createPressButton(this, SIDE_X, 620, '버리기', () => this.press('space'));

    this.input.keyboard.addCapture('LEFT,UP,RIGHT,DOWN,SPACE');
    Object.entries(KEY_CODES).forEach(([code, key]) => {
      this.input.keyboard.on(`keydown-${code}`, (event) => {
        if (!event.repeat) this.press(key); // 꾹 누르고 있어도 한 번만
      });
    });

    this.updateHud();
    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  // 지난 시간에 따라 시작 값에서 끝 값으로 점점 바뀐다 (벨트 속도, 나오는 간격)
  progress(start, end) {
    return Phaser.Math.Linear(start, end, Math.min(1, this.elapsed / RULES.timeLimit));
  }

  update(time, delta) {
    if (!this.canAct()) return;
    const dt = delta / 1000;
    this.elapsed += dt;

    const speed = this.progress(RULES.speedStart, RULES.speedEnd);
    this.chocolates.forEach((c) => { c.view.x += speed * dt; });

    // 벨트 끝을 지나면 놓침
    while (this.chocolates[0] && this.chocolates[0].view.x > BELT.right - CHOC_SIZE / 2) {
      const missed = this.chocolates.shift();
      this.tweens.add({ targets: missed.view, y: missed.view.y + 80, alpha: 0, duration: 300, onComplete: () => missed.view.destroy() });
      this.breakCombo('놓쳤어요!');
    }

    // 새 초콜릿: 간격이 되었고 벨트 시작 쪽이 비어 있으면
    this.spawnWait -= dt;
    const last = this.chocolates[this.chocolates.length - 1];
    if (this.spawnWait <= 0 && (!last || last.view.x - BELT.left > MIN_GAP + CHOC_SIZE / 2)) {
      const choc = pickChocolate(RULES.brokenChance);
      choc.view = createChocolate(this, BELT.left + CHOC_SIZE / 2, BELT_Y, choc.id, choc.broken, CHOC_SIZE);
      this.chocolates.push(choc);
      this.spawnWait = this.progress(RULES.spawnStart, RULES.spawnEnd);
    }

    const front = this.chocolates[0];
    this.marker.setVisible(!!front);
    if (front) this.marker.x = front.view.x;
  }

  // 키(또는 화면 버튼)를 누른 순간: 맨 앞 초콜릿을 분류한다
  press(key) {
    if (!this.canAct()) return;
    const front = this.chocolates[0];
    if (!front) return;
    const answer = front.broken ? DISCARD.key : getChocolate(front.id).key;
    if (key !== answer) {
      this.tweens.add({ targets: front.view, angle: { from: -12, to: 12 }, duration: 60, yoyo: true, repeat: 1, onComplete: () => front.view.setAngle(0) });
      this.breakCombo(front.broken ? '부서진 초콜릿은 버려요!' : '앗, 모양을 다시 봐요!');
      return;
    }

    this.chocolates.shift();
    this.combo += 1;
    const points = Math.min(RULES.maxPoints, RULES.basePoints + Math.floor(this.combo / RULES.comboStep) * RULES.comboBonus);
    this.score += points;
    const bin = this.bins[key];
    this.tweens.add({
      targets: front.view, x: bin.x, y: bin.y, scale: 0.5, duration: 150,
      onComplete: () => front.view.destroy(),
    });
    this.tweens.add({ targets: bin, scale: 1.08, duration: 80, yoyo: true });
    this.feedback.setText(this.combo >= 2 ? `콤보 ${this.combo}! +${points}` : `+${points}`);
    this.updateHud();

    if (this.score >= RULES.goal) {
      this.finished = true; // 더 누르지 못하게 막고 잠깐 뒤 결과로
      this.timer.remove();
      this.time.delayedCall(FINISH_DELAY_MS, () => this.goToResult(true));
    }
  }

  breakCombo(text) {
    this.combo = 0;
    this.feedback.setText(text);
    this.updateHud();
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.timeText.setText(`${this.remaining}초`);
    this.scoreText.setText(`점수 ${this.score} / ${RULES.goal}`);
    this.comboText.setText(`콤보 ${this.combo}`);
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 벨트를 멈춘다.
  confirmQuit() {
    if (this.finished) return;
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
    else if (this.score >= RULES.participationMin) reward = CONFIG.reward.participation;
    state.addPoints(reward);

    let rewardNote = '';
    if (!success) {
      rewardNote = reward > 0
        ? '참여 포인트를 받았어요'
        : `${RULES.participationMin}점 이상이면 참여 포인트를 받을 수 있어요`;
    }

    this.scene.start('ResultScene', {
      gameId: 'chocolate',
      success,
      reward,
      reason: success
        ? `목표 ${RULES.goal}점을 달성했어요!`
        : `제한 시간이 끝났어요 (점수 ${this.score} / ${RULES.goal})`,
      rewardNote,
    });
  }
}
