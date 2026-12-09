import { sound } from '../systems/sound.js';
import { CARD_PICTURES, CARD_ROUNDS, makeDeck } from '../data/cardData.js';
import { roundReward } from '../systems/reward.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { CARD, createCard } from '../ui/cardView.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

// 짝꿍 카드 (spec.md "짝꿍 카드"). 뒤집힌 카드 두 장을 골라 같은 그림을 찾는다.
// 같으면 열린 채로 두고, 다르면 잠깐 보여 준 뒤 다시 뒤집는다(틀림 1번). 3라운드(8 → 12 → 16장)를 모두 찾으면 성공,
// 한 라운드에서 틀릴 수 있는 횟수를 다 쓰면 실패. 시간 제한은 없다.
const MISMATCH_MS = 800; // 다른 두 장을 보여 주는 시간
const ROUND_MS = 1200; // 라운드를 마치고 다음 라운드까지
const END_MS = 1000; // 마지막 결과를 보여 주고 결과 화면으로 가기까지

const BOARD = { x: 470, y: 405 }; // 카드 판 가운데
const GAP = 14;
const SIDE_X = 1085;
// 튜토리얼: 카드 4장(2쌍) 한 라운드, 틀려도 기회가 줄지 않는다
const TUTORIAL_ROUNDS = [{ cards: 4, columns: 4, mistakes: Infinity }];

export class MatchingCardScene extends Phaser.Scene {
  constructor() {
    super('MatchingCardScene');
  }

  create(data) {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'indoor', [{ x: SIDE_X, y: 300, width: 300, height: 400 }]);
    this.tutorial = Boolean(data?.tutorial);
    this.rounds = this.tutorial ? TUTORIAL_ROUNDS : CARD_ROUNDS;
    this.sawMismatch = false; // 튜토리얼: 서로 다른 두 장을 열어 봤는지
    this.guide = this.tutorial ? new TutorialGuide(this, 'cards') : null;
    this.round = 0;
    this.perfect = true; // 모든 라운드에서 틀린 횟수가 틀릴 수 있는 횟수의 절반 이하이면 완벽
    this.cleared = 0; // 마친 라운드 수
    this.finished = false;
    this.cards = [];
    this.opened = []; // 지금 열어 본 카드 (최대 2장)
    this.busy = false; // 카드가 뒤집히거나 다른 두 장을 보여 주는 동안 누르지 못한다

    createTopBar(this, () => this.confirmQuit(), '나가기');
    this.roundText = addText(this, SIDE_X, 170, '', 'body');
    this.pairText = addText(this, SIDE_X, 240, '', 'body');
    this.chanceText = addText(this, SIDE_X, 300, '', 'body');
    this.message = addText(this, SIDE_X, 400, '', 'small').setWordWrapWidth(280, true);

    this.startRound(0);
  }

  startRound(round) {
    this.round = round;
    const { cards, columns, mistakes } = this.rounds[round];
    this.mistakesLeft = mistakes;
    this.found = 0;
    this.opened = [];
    this.busy = false;
    this.cards.forEach((card) => card.destroy());
    const rows = cards / columns;
    // 튜토리얼: 그림 2가지를 A B A B로 놓아, 먼저 서로 다른 두 장을 열어 보고 그다음 짝을 맞춘다
    const deck = this.tutorial
      ? [...CARD_PICTURES.slice(0, 2), ...CARD_PICTURES.slice(0, 2)]
      : makeDeck(round);
    this.cards = deck.map((picture, i) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      const x = BOARD.x + (col - (columns - 1) / 2) * (CARD.width + GAP);
      const y = BOARD.y + (row - (rows - 1) / 2) * (CARD.height + GAP);
      const card = createCard(this, x, y, picture).setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => this.pick(card));
      return card;
    });
    this.message.setText(this.tutorial ? '' : '같은 그림 두 장을 찾아요!');
    this.updateHud();
    this.updateGuide();
  }

  updateHud() {
    const { cards } = this.rounds[this.round];
    this.roundText.setText(this.tutorial ? '연습' : `라운드 ${this.round + 1} / ${CARD_ROUNDS.length}`);
    this.pairText.setText(`찾은 짝 ${this.found} / ${cards / 2}`);
    this.chanceText.setText(this.tutorial ? '' : `남은 기회 ${this.mistakesLeft}번`);
  }

  // 튜토리얼: 첫 짝은 손가락이 한 장씩 알려 주고, 남은 짝은 혼자 찾는다
  // 튜토리얼: ① 서로 다른 두 장을 열어 다시 뒤집히는 것을 보고 ② 같은 그림 한 쌍을 맞히고 ③ 남은 짝은 스스로
  updateGuide() {
    if (!this.guide || this.guide.done) return;
    if (this.found > 0) {
      this.guide.say('남은 짝은 혼자 찾아봐요');
      this.guide.hideHand();
      return;
    }
    const first = this.opened[0] ?? this.cards[0];
    const same = (c) => c.picture.id === first.picture.id && c.picture.type === first.picture.type;
    if (!this.opened.length) {
      this.guide.say(this.sawMismatch ? '다른 그림은 다시 뒤집혀요. 이번엔 짝을 찾아요' : '카드를 눌러 뒤집어요');
      this.guide.tap(first.x, first.y);
      return;
    }
    const target = this.cards.find((c) => c !== first && (this.sawMismatch ? same(c) : !same(c)));
    this.guide.say(this.sawMismatch ? '같은 그림 카드를 찾아 눌러요' : '다른 카드도 뒤집어 봐요');
    this.guide.tap(target.x, target.y);
  }

  pick(card) {
    if (this.finished || this.busy || this.time.paused || card.isOpen) return;
    this.busy = true;
    sound.play('flip');
    card.flip(true, () => {
      this.opened.push(card);
      if (this.opened.length < 2) {
        this.busy = false;
        this.updateGuide();
        return;
      }
      this.compare();
    });
  }

  compare() {
    const [a, b] = this.opened;
    this.opened = [];
    if (a.picture.type === b.picture.type && a.picture.id === b.picture.id) {
      sound.play('match');
      a.setMatched();
      b.setMatched();
      this.found += 1;
      this.updateHud();
      this.busy = false;
      if (this.found >= this.rounds[this.round].cards / 2) this.clearRound();
      else this.updateGuide();
      return;
    }
    // 다르면 잠깐 보여 주고 다시 뒤집는다
    sound.play('wrong');
    this.mistakesLeft -= 1;
    this.updateHud();
    if (this.mistakesLeft <= 0) {
      this.finished = true;
      this.message.setText('기회를 모두 썼어요.');
      this.time.delayedCall(END_MS, () => this.goToResult(false));
      return;
    }
    this.message.setText('앗, 다른 그림이에요!');
    if (this.guide) {
      this.sawMismatch = true;
      this.guide.hideHand();
    }
    this.time.delayedCall(MISMATCH_MS, () => {
      a.flip(false);
      b.flip(false, () => {
        this.busy = false;
        this.updateGuide();
      });
    });
  }

  clearRound() {
    sound.play('clear');
    if (this.tutorial) {
      this.finished = true;
      this.time.delayedCall(END_MS, () => this.guide.complete());
      return;
    }
    this.cleared += 1;
    const { mistakes } = CARD_ROUNDS[this.round];
    if (mistakes - this.mistakesLeft > mistakes / 2) this.perfect = false;
    if (this.round + 1 >= CARD_ROUNDS.length) {
      this.finished = true;
      this.message.setText('짝을 모두 찾았어요!');
      this.time.delayedCall(END_MS, () => this.goToResult(true));
      return;
    }
    this.busy = true;
    this.message.setText(`라운드 ${this.round + 1} 성공!\n다음은 카드 ${CARD_ROUNDS[this.round + 1].cards}장이에요.`);
    this.time.delayedCall(ROUND_MS, () => this.startRound(this.round + 1));
  }

  // 중도 포기 확인. 팝업이 열린 동안 진행을 멈춘다.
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

  // 라운드형 보상 (systems/reward.js): 마친 라운드 30/30/40P + 완벽 보너스
  goToResult(success) {
    const { reward, title, note } = roundReward({
      cleared: this.cleared,
      total: CARD_ROUNDS.length,
      perfect: this.perfect,
      perfectHint: '라운드마다 틀린 횟수를 기회의 절반 이하로 하면',
    });
    state.addPoints(reward);

    this.scene.start('ResultScene', {
      gameId: 'cards',
      success,
      title,
      reward,
      reason: success
        ? `${CARD_ROUNDS.length}라운드의 짝을 모두 찾았어요!`
        : `기회를 모두 썼어요 (라운드 ${this.cleared} / ${CARD_ROUNDS.length})`,
      rewardNote: note,
    });
  }
}
