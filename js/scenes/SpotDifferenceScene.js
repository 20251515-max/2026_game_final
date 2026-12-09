import { sound } from '../systems/sound.js';
import { CONFIG } from '../config/gameConfig.js';
import { SPOT_PICTURE, SPOT_PUZZLES } from '../data/spotData.js';
import { imagePath } from '../data/assetList.js';
import { clearReward } from '../systems/reward.js';
import { state } from '../systems/state.js';
import { drawNextPuzzle } from '../systems/spotDeck.js';
import { CSS_COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { createSpotPicture, drawFoundMark, showWrongMark } from '../ui/spotView.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

const RULES = CONFIG.minigames.spot;
const PICTURE_TOP = 205;
const PICTURE_LEFT = [80, 660]; // 왼쪽: 원래 그림, 오른쪽: 바뀐 그림
const FINISH_DELAY = 800; // 마지막 차이점 표시를 잠깐 보여 준 뒤 결과로 간다(ms)
const TUTORIAL_GOAL = 2; // 튜토리얼: 2곳만 찾는다 (첫 곳은 손가락이 알려 준다)

export class SpotDifferenceScene extends Phaser.Scene {
  constructor() {
    super('SpotDifferenceScene');
  }

  // 이번 판 문제를 정하고, 그 문제의 그림만 불러온다 (없으면 도형으로 그린다)
  // 튜토리얼(data.tutorial)은 첫 번째 문제로 하고 출제 순서(spotDeck)를 건드리지 않는다
  init(data) {
    this.tutorial = Boolean(data?.tutorial);
  }

  preload() {
    this.puzzle = this.tutorial ? SPOT_PUZZLES[0] : drawNextPuzzle();
    Object.values(this.puzzle.images).forEach((key) => {
      if (!this.textures.exists(key)) this.load.image(key, imagePath('minigames/spot', key));
    });
  }

  create() {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'indoor', [{ x: 640, y: 152, width: 1140, height: 60 }]);
    this.goal = this.tutorial ? TUTORIAL_GOAL : RULES.goal;
    this.remaining = RULES.timeLimit;
    this.found = new Set(); // 찾은 차이점 번호
    this.wrongs = 0; // 오답 수 (0이면 완벽 클리어)
    this.finished = false;

    createTopBar(this, () => this.confirmQuit(), '나가기');

    this.timeText = addText(this, 200, 155, '', 'body');
    if (!this.tutorial) addText(this, 640, 155, `다른 곳 ${RULES.goal}개를 찾아요`, 'body');
    this.foundText = addText(this, 1080, 155, '', 'body');

    // 어느 쪽 그림을 눌러도 된다. 누른 자리는 그림 안 좌표로 받는다.
    this.pictures = PICTURE_LEFT.map((left, i) => {
      const picture = createSpotPicture(this, left, PICTURE_TOP, this.puzzle, i === 1);
      const zone = this.add.zone(left, PICTURE_TOP, SPOT_PICTURE.width, SPOT_PICTURE.height).setOrigin(0).setInteractive();
      zone.on('pointerdown', (pointer, localX, localY) => this.onPicturePressed(picture, localX, localY));
      return picture;
    });

    this.updateHud();
    this.guide = null;
    if (this.tutorial) {
      this.guide = new TutorialGuide(this, 'spot');
      this.guide.say('왼쪽 그림에서 다른 곳을 눌러요');
      const first = this.puzzle.differences[0];
      this.guide.tap(PICTURE_LEFT[0] + first.x, PICTURE_TOP + first.y); // 왼쪽 그림에서 누르기
    } else {
      this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
    }
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.timeText.setText(this.tutorial ? '연습' : `남은 시간 ${this.remaining}초`);
    this.foundText.setText(`찾은 개수 ${this.found.size} / ${this.goal}`);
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
    sound.play('correct');
    this.pictures.forEach((picture) => drawFoundMark(this, picture, this.puzzle.differences[index]));
    this.updateHud();
    if (this.tutorial) {
      if (this.found.size >= this.goal) {
        this.finished = true;
        this.time.delayedCall(FINISH_DELAY, () => this.guide.complete());
      } else {
        this.guide.say('잘했어요! 다른 곳을 하나 더 찾아봐요');
        this.guide.hideHand();
      }
      return;
    }
    if (this.found.size >= RULES.goal) {
      this.finished = true;
      this.timer.remove();
      this.time.delayedCall(FINISH_DELAY, () => this.showResult(true));
    }
  }

  // 오답: 누른 자리에 ✕를 띄우고 시간을 줄인다
  onWrong(picture, x, y) {
    sound.play('wrong');
    showWrongMark(this, picture, x, y);
    if (this.tutorial) return; // 튜토리얼은 시간이 줄지 않는다
    this.wrongs += 1;
    this.remaining = Math.max(0, this.remaining - RULES.wrongPenalty);
    this.updateHud();
    const penalty = addText(this, this.timeText.x, this.timeText.y + 30, `−${RULES.wrongPenalty}초`, 'body', '#E8505B')
      .setStroke(CSS_COLORS.cream, 6);
    this.tweens.add({ targets: penalty, y: penalty.y + 20, alpha: 0, duration: 700, onComplete: () => penalty.destroy() });
    if (this.remaining <= 0) this.finish(false);
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 진행을 멈춘다.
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

  // 시간이 끝났을 때 한 번만 불린다
  finish(success) {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();
    this.showResult(success);
  }

  // 클리어형 보상 (systems/reward.js): 찾은 곳 + 클리어 보너스 + 완벽 클리어(오답 없음)
  showResult(success) {
    const count = this.found.size;
    const { reward, title, note } = clearReward({
      success,
      count,
      goal: RULES.goal,
      perUnit: RULES.perUnit,
      clearBonus: RULES.clearBonus,
      perfect: this.wrongs === 0,
      unit: '찾은 곳',
      perfectHint: '오답 없이 모두 찾으면',
    });
    state.addPoints(reward);

    this.scene.start('ResultScene', {
      gameId: 'spot',
      success,
      title,
      reward,
      reason: success
        ? `다른 곳 ${RULES.goal}개를 모두 찾았어요!`
        : `제한 시간이 끝났어요 (찾은 개수 ${count} / ${RULES.goal})`,
      rewardNote: note,
    });
  }
}
