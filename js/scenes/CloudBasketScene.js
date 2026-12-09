import { sound } from '../systems/sound.js';
import { CONFIG } from '../config/gameConfig.js';
import { ANIMALS } from '../data/animalData.js';
import { INTRO_LINES, pickCloud } from '../data/cloudData.js';
import { recordReward, bestRecordText } from '../systems/reward.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { createAnimal } from '../ui/animalView.js';
import { createBubble } from '../ui/bubbleView.js';
import { showDialogue } from '../ui/dialogueView.js';
import { makeDraggable } from '../ui/dragHelper.js';
import { createSky, createBasket, createCloud } from '../ui/cloudView.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

// 구름 바구니 (spec.md "구름 바구니"). 동물 친구의 인사와 설명(대화) → 하늘을 떠다니는 모양 구름을 끌어다 바구니에 담는다.
// 구름마다 방향·속도가 다르고 화면 밖으로 나가면 사라진다. 먹구름을 담으면 감점.
// 기록형: 제한 시간이 끝날 때까지 하고 점수가 기록이다. 시간이 끝나면 담은 구름이 하늘로 떠오르고 친구가 인사한 뒤 결과로.
const RULES = CONFIG.minigames.cloud;
const SKY = { left: 0, top: 90, right: 1280, bottom: 720 };
const FLY = { top: 150, bottom: 470 }; // 구름이 떠다니는 높이 (가운데 기준)
const CLOUD = { width: 140, height: 120 };
const BASKET = { x: 560, y: 645, width: 240, height: 120 };
const SIDE_X = 1150;
const CELEBRATE_MS = 3200;
// 튜토리얼: 모양 구름 2개를 담고, 먹구름 1개는 지나가게 둔다. 구름은 하나씩 천천히 왼쪽에서 들어온다
const TUTORIAL_CLOUDS = ['heart', 'star', 'dark'];
const TUTORIAL_SPEED = 45;
const TUTORIAL_DARK_SPEED = 140; // 먹구름은 금방 지나가게
const TUTORIAL_Y = 300;
const NOTICE_Y = 440; // 큰 안내: 구름 줄과 바구니 사이

export class CloudBasketScene extends Phaser.Scene {
  constructor() {
    super('CloudBasketScene');
  }

  // data.tutorial: 튜토리얼(연습 모드) — 대화 없이 바로, 시간 제한·보상·기록 없음
  create(data) {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'outdoor', [{ x: SIDE_X, y: 175, width: 230, height: 130 }]);
    this.tutorial = Boolean(data?.tutorial);
    this.tutorialQueue = [...TUTORIAL_CLOUDS];
    this.remaining = RULES.timeLimit;
    this.score = 0;
    this.finished = false;
    this.playing = false; // 대화가 끝나야 시작
    this.clouds = []; // 떠다니는 구름 { type, speed, dir, vy, view, dragging }
    this.collected = []; // 바구니에 담긴 구름 그림 (성공 연출에 쓴다)
    this.spawnWait = 0;
    this.timer = null;

    createTopBar(this, () => this.confirmQuit(), '나가기');
    createSky(this, SKY);
    this.basket = createBasket(this, BASKET.x, BASKET.y, BASKET.width, BASKET.height).setDepth(20);

    // 오른쪽: 남은 시간, 점수, 동물 친구와 말풍선 (구름보다 위에 보인다)
    this.timeText = addText(this, SIDE_X, 135, '', 'title').setDepth(200);
    this.scoreText = addText(this, SIDE_X, 185, '', 'body').setDepth(200);
    if (!this.tutorial) addText(this, SIDE_X, 220, bestRecordText('cloud'), 'small').setDepth(200);
    const bubble = createBubble(this, SIDE_X - 10, 440, 240, 110).setDepth(200);
    this.message = addText(this, 0, 0, '', 'small').setWordWrapWidth(210, true);
    bubble.add(this.message);
    this.species = Phaser.Utils.Array.GetRandom(ANIMALS).id;
    this.friend = createAnimal(this, SIDE_X, 690, this.species, { scale: 0.45 }).setDepth(200);
    this.updateHud();

    this.guide = null;
    if (this.tutorial) {
      this.guide = new TutorialGuide(this, 'cloud');
      this.startGame();
      return;
    }
    showDialogue(this, { species: this.species, lines: INTRO_LINES, onDone: () => this.startGame() });
  }

  startGame() {
    this.playing = true;
    this.say('예쁜 구름을\n바구니에 담아 줘!');
    if (!this.tutorial) this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  // 튜토리얼: 하늘이 비면 다음 구름을 하나 보낸다. 모양 구름을 놓치면 같은 구름이 다시 온다.
  // 먹구름이 지나가면(또는 담으면) 끝난다
  updateTutorial() {
    const cloud = this.clouds[0];
    if (!cloud) {
      if (this.tutorialQueue.length === 0) {
        this.finished = true;
        this.guide.complete();
        return;
      }
      const type = this.tutorialQueue[0];
      this.spawnCloud({ type, speed: type === 'dark' ? TUTORIAL_DARK_SPEED : TUTORIAL_SPEED, dir: 1, vy: 0 }, TUTORIAL_Y);
      this.guideAt = null;
      return;
    }
    if (cloud.type === 'dark') {
      if (this.guideAt !== 'dark') {
        this.guideAt = 'dark';
        this.guide.say('먹구름은 담지 말고 그냥 둬요');
        this.guide.hideHand();
        this.guide.notice('먹구름은 담지 마세요!', CONFIG.width / 2, NOTICE_Y); // 나타나는 순간 크게
      }
      return;
    }
    // 움직이는 구름을 따라 손가락 시작점을 옮긴다
    if (cloud.dragging) return;
    if (this.guideAt === null || Math.abs(cloud.view.x - this.guideAt) > 60) {
      this.guideAt = cloud.view.x;
      this.guide.say('구름을 끌어 바구니에 담아요');
      this.guide.drag({ x: Math.max(cloud.view.x, 80), y: cloud.view.y }, { x: BASKET.x, y: BASKET.y - 20 });
    }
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
      if (out && this.tutorial && c.type === 'dark') this.tutorialQueue.shift(); // 먹구름은 지나가면 끝
      return !out;
    });

    if (this.tutorial) {
      this.updateTutorial();
      return;
    }
    // 새 구름: 간격마다, 하늘에 너무 많지 않으면 왼쪽이나 오른쪽 끝에서 들어온다
    this.spawnWait -= dt;
    if (this.spawnWait <= 0 && this.clouds.length < RULES.maxClouds) {
      this.spawnCloud();
      this.spawnWait = RULES.spawnInterval;
    }
  }

  // cloud·y: 튜토리얼에서 정한 구름과 높이 (없으면 무작위)
  spawnCloud(cloud = pickCloud(this.clouds.filter((c) => c.type === 'dark').length), y = Phaser.Math.Between(FLY.top, FLY.bottom)) {
    const x = cloud.dir > 0 ? SKY.left - CLOUD.width / 2 : SKY.right + CLOUD.width / 2;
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
    if (this.tutorial) this.tutorialQueue.shift(); // 담은 구름은 다음 차례로
    this.clouds = this.clouds.filter((c) => c !== cloud);
    cloud.view.disableInteractive();
    if (cloud.type === 'dark') {
      sound.play('thunder');
      this.score = Math.max(0, this.score - RULES.darkPenalty);
      this.say(`앗, 먹구름이야!\n-${RULES.darkPenalty}점`);
      this.friend.setMood('normal');
      this.tweens.add({ targets: this.basket, x: BASKET.x + 8, duration: 50, yoyo: true, repeat: 3, onComplete: () => this.basket.setX(BASKET.x) });
      this.tweens.add({ targets: cloud.view, alpha: 0, scale: 0.4, duration: 300, onComplete: () => cloud.view.destroy() });
      this.updateHud();
      return;
    }

    sound.play('collect');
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
  }

  say(text) {
    this.message.setText(text);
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

  // 시간이 끝났을 때 (한 판에 한 번). 구름을 1개 이상 담았으면 끝 연출 뒤 결과로, 아니면 바로 결과로
  finish() {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();
    if (this.collected.length > 0) this.celebrate();
    else this.goToResult();
  }

  // 끝 연출: 담은 구름이 하늘로 다시 떠오르고 친구가 고맙다고 인사한다
  celebrate() {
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
    this.time.delayedCall(CELEBRATE_MS, () => this.goToResult());
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 구름을 멈춘다.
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

  // 기록형 보상 (systems/reward.js): 점수 구간 + 새 기록 보너스, 최고 기록 저장
  goToResult() {
    const { reward, title, note } = recordReward('cloud', this.score);
    state.addPoints(reward);
    this.scene.start('ResultScene', {
      gameId: 'cloud',
      success: reward > 0,
      title,
      reward,
      reason: `구름 ${this.collected.length}개를 담아 ${this.score}점을 얻었어요`,
      rewardNote: note,
    });
  }
}
