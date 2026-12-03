import { CONFIG } from '../config/gameConfig.js';
import { DODGE_STAGES } from '../data/dodgeStageData.js';
import { state } from '../systems/state.js';
import { CSS_COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { createAnimal } from '../ui/animalView.js';
import { GROUND_Y, drawSky, drawGround, createObstacle, createItem, createGoalFlag, createLivesView } from '../ui/dodgeView.js';
import { createTouchControls } from '../ui/touchControls.js';

const RULES = CONFIG.minigames.dodge;
const PLAYER_SCALE = 0.5; // 동물 그림 크기 (몸 반지름 80 × 0.5 = 40)
const PLAYER_BODY = 40; // 몸 반지름: 바닥에서 몸 가운데까지의 높이
const PLAYER_HIT = 60; // 충돌 범위 (가로·세로)
const HIT_MARGIN = 0.8; // 장애물 충돌 범위를 조금 줄여 스치기만 해도 맞는 일을 줄인다
const ITEM_HIT = 40; // 아이템을 줍는 범위 (가로·세로)
const GOAL_REACH = 30; // 깃대에서 이 거리 안에 들어오면 목적지에 닿은 것으로 본다
const MAX_DELTA = 0.05; // 프레임이 끊겨도 한 번에 너무 많이 움직이지 않게 (초)
const FINISH_DELAY = 800; // 마지막 장면을 잠깐 보여 준 뒤 결과로 간다(ms)

export class DodgeScene extends Phaser.Scene {
  constructor() {
    super('DodgeScene');
  }

  create() {
    this.stage = DODGE_STAGES[0]; // MVP는 1스테이지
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

    createTopBar(this, () => this.confirmQuit());
    this.livesView = createLivesView(this, 160, 150, RULES.lives);
    this.timeText = addText(this, 640, 150, '', 'body').setDepth(450);
    this.itemText = addText(this, 1090, 150, '', 'body').setDepth(450);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.input.addPointer(2); // 이동 버튼과 점프 버튼을 동시에 누를 수 있게
    this.touch = createTouchControls(this);

    this.updateHud();
    this.placePlayer();
    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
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

    if (jump && p.y === 0) p.vy = RULES.jumpSpeed;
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
      this.updateHud();
      return false;
    });
  }

  // 장애물에 닿으면 생명력 −1, 그 뒤 무적 시간 동안은 줄지 않는다. 생명력이 0이면 실패.
  checkHit() {
    if (this.invincibleLeft > 0) return;
    const hit = this.obstacles.some((o) => this.overlaps(o.x, o.y, o.width * HIT_MARGIN, o.height * HIT_MARGIN));
    if (!hit) return;
    this.lives -= 1;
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
      if (this.collected >= RULES.goal) {
        this.finish(true);
        return;
      }
      this.showNotice(`아이템을 ${RULES.goal - this.collected}개 더 모아야 해요!`);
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
    this.timeText.setText(`남은 시간 ${this.remaining}초`);
    this.itemText.setText(`아이템 ${this.collected} / ${RULES.goal}`);
  }

  // 시작 지점부터 목적지까지 중 가장 멀리 간 비율 (0~1)
  get progress() {
    const { startX, goalX } = this.stage;
    return Phaser.Math.Clamp((this.farthestX - startX) / (goalX - startX), 0, 1);
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 진행을 멈춘다.
  confirmQuit() {
    if (this.finished) return;
    this.paused = true;
    this.time.paused = true;
    this.tweens.pauseAll();
    showConfirm(this, '지금 나가면 이번 게임의 포인트를 받을 수 없어요.\n마을로 돌아갈까요?', {
      primaryLabel: '계속하기',
      secondaryLabel: '마을로 돌아가기',
      onPrimary: () => {
        this.paused = false;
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

  // 한 판에 한 번만 불린다. failReason: 실패 이유 (성공이면 없음)
  finish(success, failReason = '') {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();

    const percent = Math.floor(this.progress * 100);
    let reward = 0;
    if (success) reward = CONFIG.reward.success;
    else if (this.progress >= RULES.participationDistance) reward = CONFIG.reward.participation;
    state.addPoints(reward);

    let rewardNote = '';
    if (!success) {
      rewardNote = reward > 0
        ? '참여 포인트를 받았어요'
        : `목적지까지 ${Math.round(RULES.participationDistance * 100)}% 이상 가면 참여 포인트를 받을 수 있어요`;
    }

    const result = {
      gameId: 'dodge',
      success,
      reward,
      reason: success
        ? `아이템 ${this.collected}개를 모아 목적지에 도착했어요!`
        : `${failReason} (진행 ${percent}%, 아이템 ${this.collected} / ${RULES.goal})`,
      rewardNote,
    };
    this.time.delayedCall(FINISH_DELAY, () => this.scene.start('ResultScene', result));
  }
}
