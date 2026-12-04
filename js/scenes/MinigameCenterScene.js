import { CONFIG, getUnlockText } from '../config/gameConfig.js';
import { MINIGAMES } from '../data/minigameData.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { josa } from '../utils/korean.js';

// 게임 카드는 크기를 고정하고 한 쪽에 2줄 × 4칸(8개)씩 놓는다. 게임이 더 많으면 [◀] [▶] 버튼이나
// 화면을 옆으로 밀어 다음 쪽을 본다. 게임은 data/minigameData.js 순서대로 놓인다.
const CARD = { width: 250, height: 215, gap: 18 };
const GRID = { columns: 4, rows: 2, top: 300 }; // top: 첫 줄 카드 가운데
const PER_PAGE = GRID.columns * GRID.rows;
const SWIPE_DISTANCE = 80; // 이만큼 옆으로 밀면 쪽을 넘긴다 (px)
const TAP_DISTANCE = 20; // 이보다 많이 움직인 뒤 뗀 것은 버튼 누름으로 보지 않는다

export class MinigameCenterScene extends Phaser.Scene {
  constructor() {
    super('MinigameCenterScene');
  }

  create() {
    const { width } = CONFIG;
    createTopBar(this, () => this.scene.start('VillageScene'));
    addText(this, width / 2, 140, '미니게임 센터', 'title');

    this.page = 0;
    this.pageCount = Math.ceil(MINIGAMES.length / PER_PAGE);
    this.pageLayer = this.add.container(0, 0);

    if (this.pageCount > 1) {
      const middleY = GRID.top + (CARD.height + CARD.gap) / 2;
      this.prevButton = createButton(this, 50, middleY, '◀', () => this.showPage(this.page - 1), { width: 64, height: 120, primary: false });
      this.nextButton = createButton(this, width - 50, middleY, '▶', () => this.showPage(this.page + 1), { width: 64, height: 120, primary: false });
      this.pageText = addText(this, width / 2, 680, '', 'small');
      // 화면을 옆으로 밀어 넘기기 (마우스로 끌어도 된다)
      const onRelease = (pointer) => {
        const dx = (pointer.upX - pointer.downX) / CONFIG.renderScale;
        const dy = (pointer.upY - pointer.downY) / CONFIG.renderScale;
        if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(dy)) return;
        this.showPage(this.page + (dx < 0 ? 1 : -1));
      };
      this.input.on('pointerup', onRelease);
      this.input.on('pointerupoutside', onRelease); // 화면 밖에서 손가락을 뗐을 때
    }
    this.showPage(0);
  }

  showPage(page) {
    if (page < 0 || page >= this.pageCount) return;
    this.page = page;
    this.pageLayer.removeAll(true);
    MINIGAMES.slice(page * PER_PAGE, (page + 1) * PER_PAGE).forEach((game, i) => {
      const col = i % GRID.columns;
      const row = Math.floor(i / GRID.columns);
      const x = CONFIG.width / 2 + (col - (GRID.columns - 1) / 2) * (CARD.width + CARD.gap);
      const y = GRID.top + row * (CARD.height + CARD.gap);
      this.pageLayer.add(this.createCard(game, x, y));
    });
    if (this.pageCount > 1) {
      this.prevButton.setAlpha(page > 0 ? 1 : 0.3);
      this.nextButton.setAlpha(page < this.pageCount - 1 ? 1 : 0.3);
      this.pageText.setText(`${page + 1} / ${this.pageCount}`);
    }
  }

  createCard(game, x, y) {
    const card = this.add.container(x, y);
    const unlocked = state.isGameUnlocked(game.id);
    const alpha = unlocked ? 1 : 0.5;

    const bg = this.add.graphics();
    bg.fillStyle(COLORS.cream, 1).fillRoundedRect(-CARD.width / 2, -CARD.height / 2, CARD.width, CARD.height, 20);
    bg.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(-CARD.width / 2, -CARD.height / 2, CARD.width, CARD.height, 20);
    card.add(bg.setAlpha(alpha));
    card.add(addText(this, 0, -72, game.name, 'body').setAlpha(alpha));
    card.add(addText(this, 0, -28, game.description, 'small').setWordWrapWidth(CARD.width - 40, true).setAlpha(alpha));

    // 화면을 밀어 넘길 때 손가락이 버튼 위에서 떨어져도 게임이 시작되지 않게 한다
    const tapOnly = (fn) => () => {
      const pointer = this.input.activePointer;
      if (pointer.getDistance() / CONFIG.renderScale > TAP_DISTANCE) return;
      fn();
    };
    if (unlocked && game.scene) {
      card.add(createButton(this, 0, 58, '플레이', tapOnly(() => this.scene.start(game.scene)), { width: CARD.width - 40, height: 76 }));
    } else {
      const lockText = unlocked ? '추후 구현 예정' : getUnlockText(game.unlockStage);
      card.add(createButton(this, 0, 58, '잠김', tapOnly(() => showMessage(this, `${game.name}${josa(game.name, '은', '는')} ${lockText}.`)),
        { width: CARD.width - 30, height: 76, lockText }));
    }
    return card;
  }
}
