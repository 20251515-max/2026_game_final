import { CONFIG } from '../config/gameConfig.js';
import { ANIMALS } from '../data/animalData.js';
import { INTRO_LINES, pickCloud } from '../data/cloudData.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { createAnimal } from '../ui/animalView.js';
import { createBubble } from '../ui/bubbleView.js';
import { showDialogue } from '../ui/dialogueView.js';
import { makeDraggable } from '../ui/dragHelper.js';
import { createSky, createBasket, createCloud } from '../ui/cloudView.js';

// 구름 바구니 (spec.md "구름 바구니"). 동물 친구의 인사와 설명(대화) → 하늘을 떠다니는 모양 구름을 끌어다 바구니에 담는다.
// 구름마다 방향·속도가 다르고 화면 밖으로 나가면 사라진다. 먹구름을 담으면 감점.
// 제한 시간 안에 목표 점수에 닿으면 담은 구름이 하늘로 떠오르고 친구가 고맙다고 인사한 뒤 성공.
const RULES = CONFIG.minigames.cloud;
const SKY = { left: 0, top: 90, right: 1280, bottom: 720 };
const FLY = { top: 150, bottom: 470 }; // 구름이 떠다니는 높이 (가운데 기준)
const CLOUD = { width: 140, height: 120 };
const BASKET = { x: 560, y: 645, width: 240, height: 120 };
const SIDE_X = 1150;
const CELEBRATE_MS = 3200;

export class CloudBasketScene extends Phaser.Scene {
  constructor() {
    super('CloudBasketScene');
  }

  create() {
    this.remaining = RULES.timeLimit;
    this.score = 0;
    this.finished = false;
    this.playing = false; // 대화가 끝나야 시작
    this.clouds = []; // 떠다니는 구름 { type, speed, dir, vy, view, dragging }
    this.collected = []; // 바구니에 담긴 구름 그림 (성공 연출에 쓴다)
    this.spawnWait = 0;
    this.timer = null;

    createTopBar(this, () => this.confirmQuit());
    createSky(this, SKY);
    this.basket = createBasket(this, BASKET.x, BASKET.y, BASKET.width, BASKET.height).setDepth(20);

    // 오른쪽: 남은 시간, 점수, 동물 친구와 말풍선 (구름보다 위에 보인다)
    this.timeText = addText(this, SIDE_X, 135, '', 'title').setDepth(200);
    this.scoreText = addText(this, SIDE_X, 185, '', 'body').setDepth(200);
    const bubble = createBubble(this, SIDE_X - 10, 440, 240, 110).setDepth(200);
    this.message = addText(this, 0, 0, '', 'small').setWordWrapWidth(210, true);
    bubble.add(this.message);
    this.species = Phaser.Utils.Array.GetRandom(ANIMALS).id;
    this.friend = createAnimal(this, SIDE_X, 690, this.species, { scale: 0.45 }).setDepth(200);
    this.updateHud();

    showDialogue(this, { species: this.species, lines: INTRO_LINES, onDone: () => this.startGame() });
  }

  startGame() {
    this.playing = true;
    this.say('예쁜 구름을\n바구니에 담아 줘!');
    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  canAct() {
    return this.playing && !this.finished && !this.time.paused;
  }

  update(time, delta) {
    if (!this.canAct()) return;
    const dt = delta / 1000;

    // 움직이기: 가로로 흘러가고 위아래로 천천히. 하늘 범위 끝에서 위아래만 튕긴다.
    this.clouds.forEach((c) => {
      if (c.dragging) return;
      c.view.x += c.dir * c.speed * dt;
      c.view.y += c.vy * dt;
      if ((c.view.y < FLY.top && c.vy < 0) || (c.view.y > FLY.bottom && c.vy > 0)) c.vy = -c.vy;
    });
    // 화면 밖으로 나간 구름은 사라진다
    this.clouds = this.clouds.filter((c) => {
      const out = !c.dragging && (c.view.x < SKY.left - CLOUD.width || c.view.x > SKY.right + CLOUD.width);
      if (out) c.view.destroy();
      return !out;
    });

    // 새 구름: 간격마다, 하늘에 너무 많지 않으면 왼쪽이나 오른쪽 끝에서 들어온다
    this.spawnWait -= dt;
    if (this.spawnWait <= 0 && this.clouds.length < RULES.maxClouds) {
      this.spawnCloud();
      this.spawnWait = RULES.spawnInterval;
    }
  }

  spawnCloud() {
    const cloud = pickCloud(this.clouds.filter((c) => c.type === 'dark').length);
    const x = cloud.dir > 0 ? SKY.left - CLOUD.width / 2 : SKY.right + CLOUD.width / 2;
    const y = Phaser.Math.Between(FLY.top, FLY.bottom);
    cloud.view = createCloud(this, x, y, cloud.type, CLOUD.width, CLOUD.height).setDepth(10);
    makeDraggable(cloud.view, {
      canDrag: () => this.canAct(),
      onDrag: () => { cloud.dragging = true; },
      onDrop: (dropX, dropY) => {
        cloud.dragging = false;
        if (this.inBasket(dropX, dropY)) this.collect(cloud);
        return true; // 바구니 밖에 놓으면 그 자리에서 다시 떠다닌다
      },
    });
    this.clouds.push(cloud);
  }

  inBasket(x, y) {
    return Math.abs(x - BASKET.x) <= BASKET.width / 2 + 20 && y >= BASKET.y - BASKET.height / 2 - 60;
  }

  collect(cloud) {
    if (!this.canAct()) return;
    this.clouds = this.clouds.filter((c) => c !== cloud);
    cloud.view.disableInteractive();
    if (cloud.type === 'dark') {
      this.score = Math.max(0, this.score - RULES.darkPenalty);
      this.say(`앗, 먹구름이야!\n-${RULES.darkPenalty}점`);
      this.friend.setMood('normal');
      this.tweens.add({ targets: this.basket, x: BASKET.x + 8, duration: 50, yoyo: true, repeat: 3, onComplete: () => this.basket.setX(BASKET.x) });
      this.tweens.add({ targets: cloud.view, alpha: 0, scale: 0.4, duration: 300, onComplete: () => cloud.view.destroy() });
      this.updateHud();
      return;
    }

    this.score += RULES.points;
    this.say(`예쁜 구름이야!\n+${RULES.points}점`);
    this.friend.setMood('happy');
    // 바구니 위에 작게 쌓아 둔다 (바구니보다 뒤에 그려져 아래쪽이 바구니에 담긴 것처럼 보인다)
    const n = this.collected.length;
    this.collected.push(cloud.view);
    this.tweens.add({
      targets: cloud.view,
      x: BASKET.x + ((n % 5) - 2) * 38,
      y: BASKET.y - BASKET.height / 2 - 10 - Math.floor(n / 5) * 16,
      scale: 0.38,
      duration: 200,
    });
    this.updateHud();
    if (this.score >= RULES.goal) this.celebrate();
  }

  say(text) {
    this.message.setText(text);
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

  // 목표 점수에 닿았을 때: 담은 구름이 하늘로 다시 떠오르고 친구가 고맙다고 인사한다
  celebrate() {
    this.finished = true;
    this.timer.remove();
    this.clouds.forEach((c) => {
      c.view.disableInteractive();
      this.tweens.add({ targets: c.view, alpha: 0, duration: 400 });
    });
    this.friend.setMood('happy');
    this.say('고마워! 덕분에 하늘이\n더 예뻐졌어!');
    this.collected.forEach((view, i) => {
      this.tweens.add({
        targets: view,
        x: Phaser.Math.Between(120, 1000),
        y: Phaser.Math.Between(FLY.top, FLY.bottom - 80),
        scale: 0.8,
        duration: 1400,
        delay: i * 80,
        ease: 'Sine.easeOut',
        onComplete: () => this.tweens.add({ targets: view, y: view.y - 12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }),
      });
    });
    this.tweens.add({ targets: this.friend, y: this.friend.y - 30, duration: 300, yoyo: true, repeat: 4 });
    this.time.delayedCall(CELEBRATE_MS, () => this.goToResult(true));
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 구름을 멈춘다.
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
      gameId: 'cloud',
      success,
      reward,
      reason: success
        ? `구름을 모아 ${RULES.goal}점을 달성했어요!`
        : `제한 시간이 끝났어요 (점수 ${this.score} / ${RULES.goal})`,
      rewardNote,
    });
  }
}
