import { CONFIG } from '../config/gameConfig.js';
import { CARD_ROUNDS, makeDeck } from '../data/cardData.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { CARD, createCard } from '../ui/cardView.js';

// 짝꿍 카드 (spec.md "짝꿍 카드"). 뒤집힌 카드 두 장을 골라 같은 그림을 찾는다.
// 같으면 열린 채로 두고, 다르면 잠깐 보여 준 뒤 다시 뒤집는다(틀림 1번). 3라운드(8 → 12 → 16장)를 모두 찾으면 성공,
// 한 라운드에서 틀릴 수 있는 횟수를 다 쓰면 실패. 시간 제한은 없다.
const RULES = CONFIG.minigames.cards;
const MISMATCH_MS = 800; // 다른 두 장을 보여 주는 시간
const ROUND_MS = 1200; // 라운드를 마치고 다음 라운드까지
const END_MS = 1000; // 마지막 결과를 보여 주고 결과 화면으로 가기까지

const BOARD = { x: 470, y: 405 }; // 카드 판 가운데
const GAP = 14;
const SIDE_X = 1085;

export class MatchingCardScene extends Phaser.Scene {
  constructor() {
    super('MatchingCardScene');
  }

  create() {
    this.round = 0;
    this.cleared = 0; // 마친 라운드 수
    this.finished = false;
    this.cards = [];
    this.opened = []; // 지금 열어 본 카드 (최대 2장)
    this.busy = false; // 카드가 뒤집히거나 다른 두 장을 보여 주는 동안 누르지 못한다

    createTopBar(this, () => this.confirmQuit());
    this.roundText = addText(this, SIDE_X, 170, '', 'body');
    this.pairText = addText(this, SIDE_X, 240, '', 'body');
    this.chanceText = addText(this, SIDE_X, 300, '', 'body');
    this.message = addText(this, SIDE_X, 400, '', 'small').setWordWrapWidth(280, true);

    this.startRound(0);
  }

  startRound(round) {
    this.round = round;
    const { cards, columns, mistakes } = CARD_ROUNDS[round];
    this.mistakesLeft = mistakes;
    this.found = 0;
    this.opened = [];
    this.busy = false;
    this.cards.forEach((card) => card.destroy());
    const rows = cards / columns;
    this.cards = makeDeck(round).map((picture, i) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      const x = BOARD.x + (col - (columns - 1) / 2) * (CARD.width + GAP);
      const y = BOARD.y + (row - (rows - 1) / 2) * (CARD.height + GAP);
      const card = createCard(this, x, y, picture).setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => this.pick(card));
      return card;
    });
    this.message.setText('카드를 눌러 뒤집어\n같은 그림 두 장을 찾아요!');
    this.updateHud();
  }

  updateHud() {
    const { cards } = CARD_ROUNDS[this.round];
    this.roundText.setText(`라운드 ${this.round + 1} / ${CARD_ROUNDS.length}`);
    this.pairText.setText(`찾은 짝 ${this.found} / ${cards / 2}`);
    this.chanceText.setText(`남은 기회 ${this.mistakesLeft}번`);
  }

  pick(card) {
    if (this.finished || this.busy || this.time.paused || card.isOpen) return;
    this.busy = true;
    card.flip(true, () => {
      this.opened.push(card);
      if (this.opened.length < 2) {
        this.busy = false;
        return;
      }
      this.compare();
    });
  }

  compare() {
    const [a, b] = this.opened;
    this.opened = [];
    if (a.picture.type === b.picture.type && a.picture.id === b.picture.id) {
      a.setMatched();
      b.setMatched();
      this.found += 1;
      this.updateHud();
      this.busy = false;
      if (this.found >= CARD_ROUNDS[this.round].cards / 2) this.clearRound();
      return;
    }
    // 다르면 잠깐 보여 주고 다시 뒤집는다
    this.mistakesLeft -= 1;
    this.updateHud();
    if (this.mistakesLeft <= 0) {
      this.finished = true;
      this.message.setText('기회를 모두 썼어요.');
      this.time.delayedCall(END_MS, () => this.goToResult(false));
      return;
    }
    this.message.setText('앗, 다른 그림이에요!');
    this.time.delayedCall(MISMATCH_MS, () => {
      a.flip(false);
      b.flip(false, () => {
        this.busy = false;
      });
    });
  }

  clearRound() {
    this.cleared += 1;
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

  goToResult(success) {
    let reward = 0;
    if (success) reward = CONFIG.reward.success;
    else if (this.cleared >= RULES.participationMin) reward = CONFIG.reward.participation;
    state.addPoints(reward);

    let rewardNote = '';
    if (!success) {
      rewardNote = reward > 0
        ? '참여 포인트를 받았어요'
        : `${RULES.participationMin}라운드 이상 마치면 참여 포인트를 받을 수 있어요`;
    }

    this.scene.start('ResultScene', {
      gameId: 'cards',
      success,
      reward,
      reason: success
        ? `${CARD_ROUNDS.length}라운드의 짝을 모두 찾았어요!`
        : `기회를 모두 썼어요 (라운드 ${this.cleared} / ${CARD_ROUNDS.length})`,
      rewardNote,
    });
  }
}
