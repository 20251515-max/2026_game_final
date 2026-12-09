import { sound } from '../systems/sound.js';
import { CONFIG } from '../config/gameConfig.js';
import { DODGE_STAGES, DODGE_TUTORIAL_STAGE } from '../data/dodgeStageData.js';
import { clearReward } from '../systems/reward.js';
import { state } from '../systems/state.js';
import { CSS_COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { createAnimal } from '../ui/animalView.js';
import { GROUND_Y, drawSky, drawGround, createObstacle, createItem, createGoalFlag, createLivesView } from '../ui/dodgeView.js';
import { createTouchControls } from '../ui/touchControls.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

const RULES = CONFIG.minigames.dodge;
const PLAYER_SCALE = 0.5; // 동물 그림 크기 (몸 반지름 80 × 0.5 = 40)
const PLAYER_BODY = 40; // 몸 반지름: 바닥에서 몸 가운데까지의 높이
const PLAYER_HIT = 60; // 충돌 범위 (가로·세로)
const HIT_MARGIN = 0.8; // 장애물 충돌 범위를 조금 줄여 스치기만 해도 맞는 일을 줄인다
const ITEM_HIT = 40; // 아이템을 줍는 범위 (가로·세로)
const GOAL_REACH = 30; // 깃대에서 이 거리 안에 들어오면 목적지에 닿은 것으로 본다
const MAX_DELTA = 0.05; // 프레임이 끊겨도 한 번에 너무 많이 움직이지 않게 (초)
const FINISH_DELAY = 800; // 마지막 장면을 잠깐 보여 준 뒤 결과로 간다(ms)
const BUTTON_Y = CONFIG.height - 100; // touchControls.js 버튼(가운데 height - 70)의 윗부분: 손가락 위치
const RIGHT_X = 220;
const JUMP_X = CONFIG.width - 100;

export class DodgeScene extends Phaser.Scene {
  constructor() {
    super('DodgeScene');
  }

  // data.tutorial: 튜토리얼(연습 모드) — 짧은 연습 맵, 시간 제한·생명력 감소·보상 없음
  create(data) {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'outdoor', [{ x: 640, y: 147, width: 1200, height: 56 }]);
    this.tutorial = Boolean(data?.tutorial);
    this.stage = this.tutorial ? DODGE_TUTORIAL_STAGE : DODGE_STAGES[0]; // MVP는 1스테이지
    this.goal = this.tutorial ? this.stage.goal : RULES.goal;
    this.lives = RULES.lives;
    this.remaining = RULES.timeLimit;
    this.collected = 0;
    this.invincibleLeft = 0; // 남은 무적 시간(초)
    this.farthestX = this.stage.startX; // 진행 거리 계산용: 가장 멀리 간 위치
    this.atGoal = false; // 깃발에 닿아 있는 동안 안내를 한 번만 띄운다
    this.paused = false; // 중도 포기 팝업이 열린 동안
    this.finished = false;

    // 맵의 모든 것은 world 안에 맵 좌표로 놓고, 동물을 따라 world를 옆으로 옮긴다 (자동 스크롤 없음)
    drawSky(this);
    this.world = this.add.container(0, 0);
    this.world.add(drawGround(this, this.stage.length));
    this.world.add(createGoalFlag(this, this.stage.goalX));
    this.items = this.stage.items.map(({ x, y }) => {
      const view = createItem(this, x, GROUND_Y - y);
      this.world.add(view);
      return view;
    });
    this.obstacles = this.stage.obstacles.map((data) => this.addObstacle(data));

    // 내 동물: x는 맵 좌표, y는 바닥 위 높이
    const animal = state.animal;
    this.player = { x: this.stage.startX, y: 0, vy: 0 };
    this.playerView = createAnimal(this, 0, 0, animal.species, { scale: PLAYER_SCALE, mood: 'happy', outfit: animal.outfit, stage: animal.stage });
    this.world.add(this.playerView);

    createTopBar(this, () => this.confirmQuit(), '나가기');
    this.livesView = createLivesView(this, 160, 150, RULES.lives);
    this.timeText = addText(this, 640, 150, '', 'body').setDepth(450);
    this.itemText = addText(this, 1090, 150, '', 'body').setDepth(450);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.input.addPointer(2); // 이동 버튼과 점프 버튼을 동시에 누를 수 있게
    this.touch = createTouchControls(this);

    this.updateHud();
    this.placePlayer();
    this.guide = this.tutorial ? new TutorialGuide(this, 'dodge') : null;
    this.guideStep = null;
    if (!this.tutorial) this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  // 튜토리얼: 동물 위치에 따라 지금 해 볼 조작을 알려 준다 (이동 → 점프 → 아이템 → 깃발)
  updateGuide() {
    const rock = this.stage.obstacles[0];
    let step = 'move';
    if (this.collected >= this.goal) step = 'flag';
    else if (this.player.x > rock.x + 60) step = 'item';
    else if (this.player.x > rock.x - 260) step = 'jump';
    if (step === this.guideStep) return;
    this.guideStep = step;
    const say = { move: '▶ 버튼을 눌러 앞으로 가요', jump: '[점프]로 돌을 뛰어넘어요', item: '아이템을 주워요', flag: '깃발까지 가요' }[step];
    this.guide.say(say);
    this.guide.tap(step === 'jump' ? JUMP_X : RIGHT_X, BUTTON_Y);
  }

  // 움직이는 장애물은 정해진 거리를 오간다
  addObstacle(data) {
    const piece = createObstacle(this, data.type, data.x, GROUND_Y - data.y - (data.type === 'rock' ? 25 : 0));
    this.world.add(piece);
    if (data.move) {
      const { axis, distance, speed } = data.move;
      this.tweens.add({
        targets: piece,
        [axis]: axis === 'x' ? piece.x + distance : piece.y - distance,
        duration: (distance / speed) * 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    return piece;
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false, '제한 시간이 끝났어요');
  }

  update(time, delta) {
    if (this.paused || this.finished) return;
    const dt = Math.min(delta / 1000, MAX_DELTA);
    this.move(dt);
    this.collectItems();
    this.checkHit();
    if (this.invincibleLeft > 0) this.invincibleLeft = Math.max(0, this.invincibleLeft - dt);
    this.placePlayer();
    if (this.tutorial) this.updateGuide();
    this.checkGoal();
  }

  // 좌우 이동과 점프 (점프는 바닥에 있을 때만)
  move(dt) {
    const p = this.player;
    const left = this.cursors.left.isDown || this.touch.left;
    const right = this.cursors.right.isDown || this.touch.right;
    const jump = this.cursors.up.isDown || this.touch.jump;

    p.x += (Number(right) - Number(left)) * RULES.moveSpeed * dt;
    p.x = Phaser.Math.Clamp(p.x, PLAYER_BODY, this.stage.length - PLAYER_BODY);
    this.farthestX = Math.max(this.farthestX, p.x);

    if (jump && p.y === 0) {
      p.vy = RULES.jumpSpeed;
      sound.play('jump');
    }
    p.vy -= RULES.gravity * dt;
    p.y += p.vy * dt;
    if (p.y <= 0) {
      p.y = 0;
      p.vy = 0;
    }
  }

  // 동물 몸 가운데(화면 y)와 어떤 물체가 겹치는지
  overlaps(x, y, width, height) {
    const px = this.player.x;
    const py = GROUND_Y - this.player.y - PLAYER_BODY;
    return Math.abs(px - x) < (PLAYER_HIT + width) / 2 && Math.abs(py - y) < (PLAYER_HIT + height) / 2;
  }

  collectItems() {
    this.items = this.items.filter((item) => {
      if (!this.overlaps(item.x, item.y, ITEM_HIT, ITEM_HIT)) return true;
      item.destroy();
      this.collected += 1;
      sound.play('star');
      this.updateHud();
      return false;
    });
  }

  // 장애물에 닿으면 생명력 −1, 그 뒤 무적 시간 동안은 줄지 않는다. 생명력이 0이면 실패.
  checkHit() {
    if (this.invincibleLeft > 0) return;
    const hit = this.obstacles.some((o) => this.overlaps(o.x, o.y, o.width * HIT_MARGIN, o.height * HIT_MARGIN));
    if (!hit) return;
    sound.play('hurt');
    if (!this.tutorial) this.lives -= 1; // 튜토리얼은 부딪혀도 생명력이 줄지 않는다
    this.invincibleLeft = RULES.invincibleTime;
    this.playerView.setMood('sad');
    this.time.delayedCall(RULES.invincibleTime * 1000, () => this.playerView.setMood('happy'));
    this.updateHud();
    if (this.lives <= 0) this.finish(false, '생명력을 모두 잃었어요');
  }

  // 깃발에 닿았을 때: 아이템을 다 모았으면 성공, 아니면 몇 개 더 필요한지 알려 준다
  checkGoal() {
    const reached = Math.abs(this.player.x - this.stage.goalX) <= GOAL_REACH;
    if (reached && !this.atGoal) {
      if (this.collected >= this.goal) {
        if (this.tutorial) {
          this.finished = true;
          this.guide.complete();
          return;
        }
        this.finish(true);
        return;
      }
      sound.play('error');
      this.showNotice(`아이템을 ${this.goal - this.collected}개 더 모아야 해요!`);
    }
    this.atGoal = reached;
  }

  showNotice(message) {
    const notice = addText(this, CONFIG.width / 2, 240, message, 'title').setDepth(450).setStroke(CSS_COLORS.cream, 8);
    this.tweens.add({ targets: notice, alpha: 0, delay: 1200, duration: 500, onComplete: () => notice.destroy() });
  }

  // 동물을 그리고, 화면이 동물을 따라가게 world를 옮긴다. 무적 동안은 깜빡인다.
  placePlayer() {
    const p = this.player;
    this.playerView.setPosition(p.x, GROUND_Y - p.y - PLAYER_BODY);
    this.playerView.setAlpha(this.invincibleLeft > 0 && Math.floor(this.invincibleLeft * 10) % 2 ? 0.35 : 1);
    this.world.x = Phaser.Math.Clamp(CONFIG.width / 2 - p.x, CONFIG.width - this.stage.length, 0);
  }

  updateHud() {
    this.livesView.setLives(this.lives);
    this.timeText.setText(this.tutorial ? '' : `남은 시간 ${this.remaining}초`); // 튜토리얼은 그 자리에 안내 줄
    this.itemText.setText(`아이템 ${this.collected} / ${this.goal}`);
  }

  // 시작 지점부터 목적지까지 중 가장 멀리 간 비율 (0~1)
  get progress() {
    const { startX, goalX } = this.stage;
    return Phaser.Math.Clamp((this.farthestX - startX) / (goalX - startX), 0, 1);
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 진행을 멈춘다.
  confirmQuit() {
    if (this.finished) return;
    if (this.tutorial) { // 튜토리얼은 잃을 것이 없어 바로 나간다
      this.finished = true;
      this.scene.start('MinigameCenterScene');
      return;
    }
    this.paused = true;
    this.time.paused = true;
    this.tweens.pauseAll();
    showQuitConfirm(this, {
      onContinue: () => {
        this.paused = false;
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

  // 한 판에 한 번만 불린다. failReason: 실패 이유 (성공이면 없음)
  finish(success, failReason = '') {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();

    // 클리어형 보상 (systems/reward.js): 모은 아이템 + 클리어 보너스 + 완벽 클리어(생명력을 잃지 않음)
    const percent = Math.floor(this.progress * 100);
    const { reward, title, note } = clearReward({
      success,
      count: this.collected,
      goal: RULES.goal,
      perUnit: RULES.perUnit,
      clearBonus: RULES.clearBonus,
      perfect: this.lives === RULES.lives,
      unit: '아이템',
      perfectHint: '생명력을 하나도 잃지 않고 도착하면',
    });
    state.addPoints(reward);

    const result = {
      gameId: 'dodge',
      success,
      title,
      reward,
      reason: success
        ? `아이템 ${this.collected}개를 모아 목적지에 도착했어요!`
        : `${failReason} (진행 ${percent}%, 아이템 ${this.collected} / ${RULES.goal})`,
      rewardNote: note,
    };
    this.time.delayedCall(FINISH_DELAY, () => this.scene.start('ResultScene', result));
  }
}
