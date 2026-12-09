import { sound } from '../systems/sound.js';
import { CONFIG } from '../config/gameConfig.js';
import { ZONES, pickFish } from '../data/fishData.js';
import { recordReward, bestRecordText } from '../systems/reward.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { createGauge } from '../ui/gaugeView.js';
import { josa } from '../utils/korean.js';
import { createPond, createRod, createBobber, createFish, createHoldButton } from '../ui/fishingView.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

// 낚시터 (spec.md "낚시터"). 물을 누른 곳으로 찌를 던지고, 찌가 쑥 가라앉는 진짜 입질 때
// [당기기](스페이스바)를 누르기 시작해 진행 막대가 찰 때까지 계속 누르면 잡는다.
// 기록형: 제한 시간이 끝날 때까지 낚고, 점수가 기록이다.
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
const PULL_AT = { x: SIDE_X, y: 560 }; // [당기기] 버튼

const TUTORIAL_FISH = 2; // 튜토리얼에서 잡아 볼 물고기 수 (첫 마리 안내, 둘째 마리 혼자)

export class FishingScene extends Phaser.Scene {
  constructor() {
    super('FishingScene');
  }

  // data.tutorial: 튜토리얼(연습 모드) — 물고기 2마리, 시간 제한·보상·기록 없음.
  // 첫 마리는 안내를 따라 한다(가짜 입질과 늦은 당기기 없음), 둘째 마리는 실제 게임처럼 혼자 한다(놓쳐도 다시 던지면 된다)
  create(data) {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'outdoor', [{ x: SIDE_X, y: 270, width: 290, height: 330 }]);
    this.tutorial = Boolean(data?.tutorial);
    this.caught = 0; // 튜토리얼: 잡은 물고기 수
    this.remaining = RULES.timeLimit;
    this.score = 0;
    this.finished = false;
    this.phase = 'idle';
    this.fish = null;
    this.held = false; // [당기기]나 스페이스바를 누르고 있는지
    this.reel = 0; // 끌어올린 정도 0~1
    this.fishTimers = [];

    createTopBar(this, () => this.confirmQuit(), '나가기');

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
    if (!this.tutorial) addText(this, SIDE_X, 256, bestRecordText('fishing'), 'small');
    this.message = addText(this, SIDE_X, 340, '', 'small').setWordWrapWidth(260, true);
    this.pullButton = createHoldButton(this, PULL_AT.x, PULL_AT.y, 260, 170, '당기기\n(스페이스바)', {
      onDown: () => this.pressPull(),
      onUp: () => this.releasePull(),
    });
    const space = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    space.on('down', () => this.pressPull());
    space.on('up', () => this.releasePull());

    this.setMessage('물을 눌러 던져요.\n깊은 곳일수록 큰 물고기!');
    this.updateHud();
    this.guide = this.tutorial ? new TutorialGuide(this, 'fishing') : null;
    this.updateGuide();
    if (!this.tutorial) this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  // 튜토리얼: 지금 단계(phase)에 맞는 안내와 손가락
  updateGuide() {
    if (!this.guide || this.guide.done) return;
    const guide = this.guide;
    if (this.solo) { // 둘째 마리: 손가락 없이 혼자
      guide.say('이번엔 혼자 낚아 봐요! 톡톡 흔들릴 땐 참아요');
      guide.hideHand();
      return;
    }
    if (this.phase === 'idle') {
      guide.say('물을 눌러 낚싯대를 던져요');
      guide.tap(POND.x, POND.y);
    } else if (this.phase === 'waiting' || this.phase === 'casting') {
      guide.say('찌가 쑥 가라앉을 때까지 기다려요');
      guide.hideHand();
    } else if (this.phase === 'biting') {
      guide.say('지금! [당기기]를 꾹 눌러요');
      guide.tap(PULL_AT.x, PULL_AT.y);
    } else if (this.phase === 'reeling') {
      guide.say('막대가 찰 때까지 계속 눌러요');
      guide.tap(PULL_AT.x, PULL_AT.y);
    } else {
      guide.hideHand();
    }
  }

  update(time, delta) {
    if (this.phase !== 'idle') this.drawLine();
    if (this.finished || this.time.paused || this.phase !== 'reeling') return;
    if (!this.held) { // 끌어올리는 중에 손을 떼면 놓친다
      this.miss('중간에 손을 뗐어요!');
      return;
    }
    this.reel = Math.min(1, this.reel + delta / 1000 / this.fish.reelTime);
    this.gauge.setValue(this.reel);
    sound.play('reel');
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
    if (this.remaining <= 0) this.finish();
  }

  updateHud() {
    this.timeText.setText(this.tutorial ? '연습' : `${this.remaining}초`);
    this.scoreText.setText(`점수 ${this.score}`);
  }

  setMessage(text) {
    this.message.setText(text);
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  // 튜토리얼 둘째 마리부터는 안내 없이 실제 게임과 같은 입질
  get solo() {
    return this.tutorial && this.caught >= 1;
  }

  // ── 던지기와 입질 ──
  cast(x, y) {
    if (!this.canAct() || this.phase !== 'idle') return;
    this.phase = 'casting';
    sound.play('cast');
    this.castAt = { x, y };
    const zone = ZONES[Phaser.Math.Clamp(Math.floor((y - POND_TOP) / BAND), 0, ZONES.length - 1)];
    this.fish = pickFish(zone.id);
    this.setMessage(`${zone.name}에 던졌어요.\n찌가 쑥 가라앉으면 당겨요!`);
    this.updateGuide();
    this.bobber.setPosition(ROD_TIP.x, ROD_TIP.y).setVisible(true);
    this.bobber.setState('float');
    this.tweens.add({ targets: this.bobber, x, y, duration: CAST_MS, ease: 'Quad.easeOut', onComplete: () => this.waitForBite() });
  }

  // 가짜 입질(톡톡) 몇 번 뒤에 진짜 입질이 온다
  waitForBite() {
    this.phase = 'waiting';
    const biteAt = Phaser.Math.Between(RULES.waitMin * 1000, RULES.waitMax * 1000);
    const nibbles = this.tutorial && !this.solo ? 0 : Phaser.Math.Between(0, RULES.maxNibbles);
    this.updateGuide();
    for (let i = 1; i <= nibbles; i++) {
      this.later((biteAt * i) / (nibbles + 1) - 300, () => this.nibble());
    }
    this.later(biteAt, () => this.bite());
  }

  nibble() {
    sound.play('nibble');
    this.bobber.setState('nibble');
    this.later(250, () => this.phase === 'waiting' && this.bobber.setState('float'));
  }

  bite() {
    this.phase = 'biting';
    sound.play('bite');
    this.bobber.setState('bite');
    this.updateGuide();
    if (this.tutorial && !this.solo) return; // 튜토리얼 첫 마리는 누를 때까지 기다린다
    this.later(this.fish.biteWindow * 1000, () => this.miss('너무 늦게 당겼어요!'));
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
      this.miss('너무 일찍 당겼어요!');
    } else if (this.phase === 'biting') {
      this.clearTimers();
      this.phase = 'reeling';
      this.reel = 0;
      this.gauge.setValue(0);
      this.gauge.setVisible(true);
      this.bobber.setState('float');
      this.setMessage('걸렸어요! 계속 눌러요!');
      this.updateGuide();
    }
  }

  releasePull() {
    this.held = false;
    this.pullButton.setPressed(false);
  }

  // ── 결과 ──
  catchFish() {
    const fish = this.fish;
    sound.play('catch');
    this.score += fish.points;
    this.updateHud();
    this.showResult(`${fish.name}${josa(fish.name, '을', '를')} 잡았어요! +${fish.points}점`);
    this.showLayer.add(createFish(this, POND.x, POND.y - 10, fish.id));
    this.showLayer.add(addText(this, POND.x, POND.y + 70, `${fish.name} (${fish.size})  +${fish.points}점`, 'body'));
    if (this.tutorial) {
      this.caught += 1;
      if (this.caught >= TUTORIAL_FISH) {
        this.finished = true;
        this.time.delayedCall(SHOW_MS, () => this.guide.complete());
      }
    }
  }

  miss(text) {
    sound.play('miss');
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
    this.updateGuide();
    this.later(SHOW_MS, () => {
      this.showLayer.removeAll(true);
      this.phase = 'idle';
      this.setMessage('물을 눌러 다시 던져요.');
      this.updateGuide();
    });
  }

  drawLine() {
    this.line.clear();
    if (!this.bobber.visible) return;
    this.line.lineStyle(2, 0xffffff, 0.9).lineBetween(ROD_TIP.x, ROD_TIP.y, this.bobber.x, this.bobber.y);
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 입질을 멈춘다.
  confirmQuit() {
    if (this.tutorial) { // 튜토리얼은 잃을 것이 없어 바로 나간다
      this.scene.start('MinigameCenterScene');
      return;
    }
    if (this.finished) return;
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
    const { reward, title, note } = recordReward('fishing', this.score);
    state.addPoints(reward);
    this.scene.start('ResultScene', {
      gameId: 'fishing',
      success: reward > 0,
      title,
      reward,
      reason: `물고기를 낚아 ${this.score}점을 얻었어요`,
      rewardNote: note,
    });
  }
}
