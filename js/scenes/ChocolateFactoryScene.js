import { sound } from '../systems/sound.js';
import { CONFIG } from '../config/gameConfig.js';
import { CHOCOLATES, DISCARD, getChocolate, pickChocolate } from '../data/chocolateData.js';
import { recordReward, bestRecordText } from '../systems/reward.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { createDPad } from '../ui/dpadView.js';
import { createBelt, createChocolate, createBin, createPressButton } from '../ui/chocolateView.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

// 초콜릿 공장 (spec.md "초콜릿 공장"). 벨트 위 맨 앞 초콜릿을 종류에 맞는 키로 분류한다.
// ← 딸기(하트), ↑ 밀크(네모), → 화이트(동그라미), ↓ 말차(별), SPACE 부서진 초콜릿 버리기.
// 맞히면 콤보가 쌓여 점수가 커지고, 틀리거나 벨트 끝을 지나 놓치면 콤보만 0이 된다. 시간이 갈수록 벨트가 빨라진다.
// 기록형: 제한 시간이 끝날 때까지 하고, 점수가 기록이다.
const RULES = CONFIG.minigames.chocolate;
const COMBO_PITCH = [0, 2, 4, 5, 7, 9, 11, 12]; // 맞힐 때 소리 높이(반음): 콤보 1, 2, 3…번째
const BELT = { left: 50, right: 930, top: 240, height: 110 };
const BELT_Y = BELT.top + BELT.height / 2;
const CHOC_SIZE = 80;
const MIN_GAP = 100; // 벨트 위 초콜릿 사이 최소 간격(px)
const BIN_Y = 520;
const BIN_GAP = 175;
const SIDE_X = 1110;
const KEY_CODES = { LEFT: 'left', UP: 'up', RIGHT: 'right', DOWN: 'down', SPACE: 'space' };
const DPAD_Y = 410;
const DPAD_GAP = 74; // dpadView.js와 같은 간격 (손가락 위치)
const DISCARD_Y = 620;
// 튜토리얼: 안내를 따라 4종을 하나씩 + 부서진 초콜릿 하나, 그다음 안내 없이 혼자 2개(무작위), 느린 벨트
const TUTORIAL_CHOCOLATES = [...CHOCOLATES.map((c) => ({ id: c.id, broken: false })), { id: CHOCOLATES[0].id, broken: true }];
const TUTORIAL_SOLO = 2;
function tutorialQueue() {
  const solo = Array.from({ length: TUTORIAL_SOLO }, () => ({ ...pickChocolate(0.5), solo: true }));
  return [...TUTORIAL_CHOCOLATES.map((c) => ({ ...c })), ...solo];
}
const TUTORIAL_SPEED = 70;

export class ChocolateFactoryScene extends Phaser.Scene {
  constructor() {
    super('ChocolateFactoryScene');
  }

  // data.tutorial: 튜토리얼(연습 모드) — 시간 제한·보상·기록 없음
  create(data) {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'shop', [{ x: SIDE_X, y: 200, width: 230, height: 190 }]);
    this.tutorial = Boolean(data?.tutorial);
    this.tutorialQueue = tutorialQueue();
    this.remaining = RULES.timeLimit;
    this.elapsed = 0; // 지난 시간(초): 속도가 빨라지는 기준
    this.score = 0;
    this.combo = 0;
    this.finished = false;
    this.chocolates = []; // 벨트 위 초콜릿 (앞쪽 = 0번)
    this.spawnWait = 0; // 다음 초콜릿까지 남은 시간(초)

    createTopBar(this, () => this.confirmQuit(), '나가기');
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
    if (!this.tutorial) addText(this, SIDE_X, 268, bestRecordText('chocolate'), 'small');
    createDPad(this, SIDE_X, DPAD_Y, { onPress: (key) => this.press(key) });
    createPressButton(this, SIDE_X, DISCARD_Y, '버리기', () => this.press('space'));

    this.input.keyboard.addCapture('LEFT,UP,RIGHT,DOWN,SPACE');
    Object.entries(KEY_CODES).forEach(([code, key]) => {
      this.input.keyboard.on(`keydown-${code}`, (event) => {
        if (!event.repeat) this.press(key); // 꾹 누르고 있어도 한 번만
      });
    });

    this.updateHud();
    this.guide = this.tutorial ? new TutorialGuide(this, 'chocolate') : null;
    this.guideFor = null;
    if (!this.tutorial) this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  // 지난 시간에 따라 시작 값에서 끝 값으로 점점 바뀐다 (벨트 속도, 나오는 간격)
  progress(start, end) {
    return Phaser.Math.Linear(start, end, Math.min(1, this.elapsed / RULES.timeLimit));
  }

  update(time, delta) {
    if (!this.canAct()) return;
    const dt = delta / 1000;
    this.elapsed += dt;

    const speed = this.tutorial ? TUTORIAL_SPEED : this.progress(RULES.speedStart, RULES.speedEnd);
    this.chocolates.forEach((c) => { c.view.x += speed * dt; });

    // 벨트 끝을 지나면 놓침
    while (this.chocolates[0] && this.chocolates[0].view.x > BELT.right - CHOC_SIZE / 2) {
      const missed = this.chocolates.shift();
      this.tweens.add({ targets: missed.view, y: missed.view.y + 80, alpha: 0, duration: 300, onComplete: () => missed.view.destroy() });
      this.breakCombo('놓쳤어요!');
      if (this.tutorial) this.tutorialQueue.unshift({ id: missed.id, broken: missed.broken, solo: missed.solo }); // 놓치면 같은 초콜릿이 다시 온다
    }

    if (this.tutorial) {
      this.updateTutorial();
      return;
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

  // 튜토리얼: 벨트가 비면 다음 초콜릿을 하나 올리고, 눌러야 할 버튼을 손가락으로 가리킨다. 다 분류하면 끝
  updateTutorial() {
    if (!this.chocolates.length) {
      if (!this.tutorialQueue.length) {
        this.finished = true;
        this.marker.setVisible(false);
        this.guide.complete();
        return;
      }
      const choc = this.tutorialQueue.shift();
      choc.view = createChocolate(this, BELT.left + CHOC_SIZE / 2, BELT_Y, choc.id, choc.broken, CHOC_SIZE);
      this.chocolates.push(choc);
    }
    const front = this.chocolates[0];
    this.marker.setVisible(true);
    this.marker.x = front.view.x;
    if (this.guideFor === front) return;
    this.guideFor = front;
    if (front.solo) { // 마지막 몇 개는 손가락 없이 혼자
      const left = this.tutorialQueue.filter((c) => c.solo).length + 1;
      this.guide.say(`이번엔 혼자 분류해 봐요! (남은 ${left}개)`);
      this.guide.hideHand();
      return;
    }
    if (front.broken) {
      this.guide.say('부서진 초콜릿은 [버리기] (SPACE 키)');
      this.guide.tap(SIDE_X, DISCARD_Y);
      return;
    }
    const choc = getChocolate(front.id);
    const [dx, dy, arrow] = { left: [-DPAD_GAP, 0, '◀'], up: [0, -DPAD_GAP, '▲'], right: [DPAD_GAP, 0, '▶'], down: [0, DPAD_GAP, '▼'] }[choc.key];
    this.guide.say(`${choc.name} 초콜릿은 ${arrow} 버튼 (${choc.label} 키)`);
    this.guide.tap(SIDE_X + dx, DPAD_Y + dy);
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
    sound.play('correct', { pitch: COMBO_PITCH[Math.min(this.combo, COMBO_PITCH.length) - 1] }); // 콤보가 쌓일수록 높은 음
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
  }

  breakCombo(text) {
    sound.play('wrong');
    this.combo = 0;
    this.feedback.setText(text);
    this.updateHud();
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish();
  }

  updateHud() {
    this.timeText.setText(this.tutorial ? '연습' : `${this.remaining}초`);
    this.scoreText.setText(`점수 ${this.score}`);
    this.comboText.setText(`콤보 ${this.combo}`);
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 벨트를 멈춘다.
  confirmQuit() {
    if (this.finished) return;
    if (this.tutorial) { // 튜토리얼은 잃을 것이 없어 바로 나간다
      this.finished = true;
      this.scene.start('MinigameCenterScene');
      return;
    }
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

  // 시간이 끝났을 때 (한 판에 한 번)
  finish() {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();
    this.goToResult();
  }

  // 기록형 보상 (systems/reward.js): 점수 구간 + 새 기록 보너스, 최고 기록 저장
  goToResult() {
    const { reward, title, note } = recordReward('chocolate', this.score);
    state.addPoints(reward);
    this.scene.start('ResultScene', {
      gameId: 'chocolate',
      success: reward > 0,
      title,
      reward,
      reason: `초콜릿을 분류해 ${this.score}점을 얻었어요`,
      rewardNote: note,
    });
  }
}
