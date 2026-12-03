import { CONFIG } from '../config/gameConfig.js';
import { SPOT_PICTURE } from '../data/spotData.js';
import { imagePath } from '../data/assetList.js';
import { state } from '../systems/state.js';
import { drawNextPuzzle } from '../systems/spotDeck.js';
import { CSS_COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { createSpotPicture, drawFoundMark, showWrongMark } from '../ui/spotView.js';

const RULES = CONFIG.minigames.spot;
const PICTURE_TOP = 205;
const PICTURE_LEFT = [80, 660]; // 왼쪽: 원래 그림, 오른쪽: 바뀐 그림
const FINISH_DELAY = 800; // 마지막 차이점 표시를 잠깐 보여 준 뒤 결과로 간다(ms)

export class SpotDifferenceScene extends Phaser.Scene {
  constructor() {
    super('SpotDifferenceScene');
  }

  // 이번 판 문제를 정하고, 그 문제의 그림만 불러온다 (없으면 도형으로 그린다)
  preload() {
    this.puzzle = drawNextPuzzle();
    Object.values(this.puzzle.images).forEach((key) => {
      if (!this.textures.exists(key)) this.load.image(key, imagePath('minigames/spot', key));
    });
  }

  create() {
    this.remaining = RULES.timeLimit;
    this.found = new Set(); // 찾은 차이점 번호
    this.finished = false;

    createTopBar(this, () => this.confirmQuit());

    this.timeText = addText(this, 200, 155, '', 'body');
    addText(this, 640, 155, `두 그림에서 다른 곳 ${RULES.goal}개를 찾아 보세요`, 'body');
    this.foundText = addText(this, 1080, 155, '', 'body');

    // 어느 쪽 그림을 눌러도 된다. 누른 자리는 그림 안 좌표로 받는다.
    this.pictures = PICTURE_LEFT.map((left, i) => {
      const picture = createSpotPicture(this, left, PICTURE_TOP, this.puzzle, i === 1);
      const zone = this.add.zone(left, PICTURE_TOP, SPOT_PICTURE.width, SPOT_PICTURE.height).setOrigin(0).setInteractive();
      zone.on('pointerdown', (pointer, localX, localY) => this.onPicturePressed(picture, localX, localY));
      return picture;
    });

    this.updateHud();
    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.timeText.setText(`남은 시간 ${this.remaining}초`);
    this.foundText.setText(`찾은 개수 ${this.found.size} / ${RULES.goal}`);
  }

  // 아직 찾지 않은 차이점 안을 누르면 찾은 것으로 하고 양쪽 그림에 표시한다.
  // 이미 찾은 차이점 안은 무시하고, 그 밖의 곳은 오답이다.
  onPicturePressed(picture, x, y) {
    if (this.finished) return;
    const inside = (d) => Phaser.Math.Distance.Between(x, y, d.x, d.y) <= d.r;
    const index = this.puzzle.differences.findIndex((d, i) => !this.found.has(i) && inside(d));
    if (index < 0) {
      if (!this.puzzle.differences.some(inside)) this.onWrong(picture, x, y);
      return;
    }

    this.found.add(index);
    this.pictures.forEach((picture) => drawFoundMark(this, picture, this.puzzle.differences[index]));
    this.updateHud();
    if (this.found.size >= RULES.goal) {
      this.finished = true;
      this.timer.remove();
      this.time.delayedCall(FINISH_DELAY, () => this.showResult(true));
    }
  }

  // 오답: 누른 자리에 ✕를 띄우고 시간을 줄인다
  onWrong(picture, x, y) {
    showWrongMark(this, picture, x, y);
    this.remaining = Math.max(0, this.remaining - RULES.wrongPenalty);
    this.updateHud();
    const penalty = addText(this, this.timeText.x, this.timeText.y + 30, `−${RULES.wrongPenalty}초`, 'body', '#E8505B')
      .setStroke(CSS_COLORS.cream, 6);
    this.tweens.add({ targets: penalty, y: penalty.y + 20, alpha: 0, duration: 700, onComplete: () => penalty.destroy() });
    if (this.remaining <= 0) this.finish(false);
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 진행을 멈춘다.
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

  // 시간이 끝났을 때 한 번만 불린다
  finish(success) {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();
    this.showResult(success);
  }

  showResult(success) {
    const count = this.found.size;
    let reward = 0;
    if (success) reward = CONFIG.reward.success;
    else if (count >= RULES.participationMin) reward = CONFIG.reward.participation;
    state.addPoints(reward);

    let rewardNote = '';
    if (!success) {
      rewardNote = reward > 0
        ? '참여 포인트를 받았어요'
        : `다른 곳을 ${RULES.participationMin}개 이상 찾으면 참여 포인트를 받을 수 있어요`;
    }

    this.scene.start('ResultScene', {
      gameId: 'spot',
      success,
      reward,
      reason: success
        ? `다른 곳 ${RULES.goal}개를 모두 찾았어요!`
        : `제한 시간이 끝났어요 (찾은 개수 ${count} / ${RULES.goal})`,
      rewardNote,
    });
  }
}
