import { CONFIG } from '../config/gameConfig.js';
import { ZONES, pickFish } from '../data/fishData.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { createGauge } from '../ui/gaugeView.js';
import { josa } from '../utils/korean.js';
import { createPond, createRod, createBobber, createFish, createHoldButton } from '../ui/fishingView.js';

// 낚시터 (spec.md "낚시터"). 물을 누른 곳으로 찌를 던지고, 찌가 쑥 가라앉는 진짜 입질 때
// [당기기](스페이스바)를 누르기 시작해 진행 막대가 찰 때까지 계속 누르면 잡는다.
// 진행: idle(던지기 전) → casting(날아가는 중) → waiting(가짜 입질) → biting(진짜 입질) → reeling(끌어올리는 중) → showing(결과 보여 주기) → idle
const RULES = CONFIG.minigames.fishing;
const SHOW_MS = 1000; // 잡거나 놓친 결과를 보여 주는 시간
const CAST_MS = 400; // 찌가 날아가는 시간

// 화면 배치: 왼쪽 연못(위가 깊은 곳)과 아래 물가의 낚싯대, 오른쪽 시간·점수·안내·[당기기]
const POND = { x: 520, y: 335, width: 920, height: 450 };
const POND_TOP = POND.y - POND.height / 2;
const BAND = POND.height / ZONES.length;
const ROD_BASE = { x: 520, y: 700 };
const ROD_TIP = { x: 600, y: 560 };
const SIDE_X = 1130;

export class FishingScene extends Phaser.Scene {
  constructor() {
    super('FishingScene');
  }

  create() {
    this.remaining = RULES.timeLimit;
    this.score = 0;
    this.finished = false;
    this.phase = 'idle';
    this.fish = null;
    this.held = false; // [당기기]나 스페이스바를 누르고 있는지
    this.reel = 0; // 끌어올린 정도 0~1
    this.fishTimers = [];

    createTopBar(this, () => this.confirmQuit());

    // 연못과 물가
    createPond(this, POND, ZONES.length);
    ZONES.forEach((zone, i) => addText(this, POND.x - POND.width / 2 + 60, POND_TOP + BAND * (i + 0.5), zone.name, 'small'));
    const shore = this.add.graphics();
    shore.fillStyle(0xe9d2a6, 1).fillRect(POND.x - POND.width / 2, POND.y + POND.height / 2, POND.width, CONFIG.height - (POND.y + POND.height / 2));
    createRod(this, ROD_BASE.x, ROD_BASE.y, ROD_TIP);
    this.line = this.add.graphics();
    this.bobber = createBobber(this).setVisible(false);
    this.gauge = createGauge(this, 800, 630, 280);
    this.gauge.setVisible(false);
    this.showLayer = this.add.container(0, 0);

    // 물을 누르면 그곳으로 던진다
    const water = this.add.zone(POND.x, POND.y, POND.width, POND.height).setInteractive();
    water.on('pointerdown', (pointer) => {
      const p = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.cast(p.x, p.y);
    });

    // 오른쪽: 남은 시간, 점수, 안내, [당기기]
    this.timeText = addText(this, SIDE_X, 160, '', 'title');
    this.scoreText = addText(this, SIDE_X, 220, '', 'body');
    this.message = addText(this, SIDE_X, 340, '', 'small').setWordWrapWidth(260, true);
    this.pullButton = createHoldButton(this, SIDE_X, 560, 260, 170, '당기기\n(스페이스바)', {
      onDown: () => this.pressPull(),
      onUp: () => this.releasePull(),
    });
    const space = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    space.on('down', () => this.pressPull());
    space.on('up', () => this.releasePull());

    this.setMessage('물을 눌러 낚싯대를 던져요.\n멀고 깊은 곳일수록 큰 물고기가 살아요.');
    this.updateHud();
    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  update(time, delta) {
    if (this.phase !== 'idle') this.drawLine();
    if (this.finished || this.time.paused || this.phase !== 'reeling') return;
    if (!this.held) { // 끌어올리는 중에 손을 떼면 놓친다
      this.miss('중간에 손을 떼서 물고기가 도망갔어요.');
      return;
    }
    this.reel = Math.min(1, this.reel + delta / 1000 / this.fish.reelTime);
    this.gauge.setValue(this.reel);
    // 찌가 물가 쪽으로 끌려온다
    this.bobber.setPosition(
      Phaser.Math.Linear(this.castAt.x, ROD_TIP.x, this.reel * 0.8),
      Phaser.Math.Linear(this.castAt.y, ROD_TIP.y, this.reel * 0.8),
    );
    if (this.reel >= 1) this.catchFish();
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.timeText.setText(`${this.remaining}초`);
    this.scoreText.setText(`점수 ${this.score} / ${RULES.goal}`);
  }

  setMessage(text) {
    this.message.setText(text);
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  // ── 던지기와 입질 ──
  cast(x, y) {
    if (!this.canAct() || this.phase !== 'idle') return;
    this.phase = 'casting';
    this.castAt = { x, y };
    const zone = ZONES[Phaser.Math.Clamp(Math.floor((y - POND_TOP) / BAND), 0, ZONES.length - 1)];
    this.fish = pickFish(zone.id);
    this.setMessage(`${zone.name}에 던졌어요.\n찌가 쑥 가라앉을 때 [당기기]를 눌러요!`);
    this.bobber.setPosition(ROD_TIP.x, ROD_TIP.y).setVisible(true);
    this.bobber.setState('float');
    this.tweens.add({ targets: this.bobber, x, y, duration: CAST_MS, ease: 'Quad.easeOut', onComplete: () => this.waitForBite() });
  }

  // 가짜 입질(톡톡) 몇 번 뒤에 진짜 입질이 온다
  waitForBite() {
    this.phase = 'waiting';
    const biteAt = Phaser.Math.Between(RULES.waitMin * 1000, RULES.waitMax * 1000);
    const nibbles = Phaser.Math.Between(0, RULES.maxNibbles);
    for (let i = 1; i <= nibbles; i++) {
      this.later((biteAt * i) / (nibbles + 1) - 300, () => this.nibble());
    }
    this.later(biteAt, () => this.bite());
  }

  nibble() {
    this.bobber.setState('nibble');
    this.later(250, () => this.phase === 'waiting' && this.bobber.setState('float'));
  }

  bite() {
    this.phase = 'biting';
    this.bobber.setState('bite');
    this.later(this.fish.biteWindow * 1000, () => this.miss('너무 늦게 당겼어요.\n물고기가 미끼만 먹고 갔어요.'));
  }

  later(ms, fn) {
    this.fishTimers.push(this.time.delayedCall(Math.max(0, ms), fn));
  }

  clearTimers() {
    this.fishTimers.forEach((t) => t.remove());
    this.fishTimers = [];
  }

  // ── 당기기 ──
  pressPull() {
    if (this.held) return; // 스페이스바를 누르고 있을 때 반복되는 입력은 무시
    this.held = true;
    this.pullButton.setPressed(true);
    if (!this.canAct()) return;
    if (this.phase === 'waiting') {
      this.miss('너무 일찍 당겼어요.\n물고기가 놀라서 도망갔어요.');
    } else if (this.phase === 'biting') {
      this.clearTimers();
      this.phase = 'reeling';
      this.reel = 0;
      this.gauge.setValue(0);
      this.gauge.setVisible(true);
      this.bobber.setState('float');
      this.setMessage('걸렸어요! 끝까지 계속 누르고 있어요!');
    }
  }

  releasePull() {
    this.held = false;
    this.pullButton.setPressed(false);
  }

  // ── 결과 ──
  catchFish() {
    const fish = this.fish;
    this.score += fish.points;
    this.updateHud();
    this.showResult(`${fish.name}${josa(fish.name, '을', '를')} 잡았어요! +${fish.points}점`);
    this.showLayer.add(createFish(this, POND.x, POND.y - 10, fish.id));
    this.showLayer.add(addText(this, POND.x, POND.y + 70, `${fish.name} (${fish.size})  +${fish.points}점`, 'body'));
    if (this.score >= RULES.goal) {
      this.finished = true; // 더 조작하지 못하게 막고 잠깐 뒤 결과로
      this.timer.remove();
      this.time.delayedCall(SHOW_MS, () => this.goToResult(true));
    }
  }

  miss(text) {
    this.showResult(text);
  }

  // 잡거나 놓친 결과를 잠깐 보여 주고 다시 던질 수 있게 한다
  showResult(text) {
    this.clearTimers();
    this.phase = 'showing';
    this.setMessage(text);
    this.bobber.setVisible(false);
    this.gauge.setVisible(false);
    this.line.clear();
    this.later(SHOW_MS, () => {
      this.showLayer.removeAll(true);
      this.phase = 'idle';
      this.setMessage('물을 눌러 다시 던져요.');
    });
  }

  drawLine() {
    this.line.clear();
    if (!this.bobber.visible) return;
    this.line.lineStyle(2, 0xffffff, 0.9).lineBetween(ROD_TIP.x, ROD_TIP.y, this.bobber.x, this.bobber.y);
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 입질을 멈춘다.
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
        : `${RULES.participationMin}점 이상 얻으면 참여 포인트를 받을 수 있어요`;
    }

    this.scene.start('ResultScene', {
      gameId: 'fishing',
      success,
      reward,
      reason: success
        ? `목표 ${RULES.goal}점을 달성했어요!`
        : `제한 시간이 끝났어요 (점수 ${this.score} / ${RULES.goal})`,
      rewardNote,
    });
  }
}
