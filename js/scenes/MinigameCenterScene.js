import { CONFIG, getUnlockText } from '../config/gameConfig.js';
import { MINIGAMES } from '../data/minigameData.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { josa } from '../utils/korean.js';

// 게임 카드: 게임 수에 맞춰 너비를 줄여 한 줄(화면 너비 1280 안)에 넣는다. 좁으면 이름 글자를 작게.
const CARD_GAP = 16;
const CARD_MAX_WIDTH = 280;
const ROW_WIDTH = 1200;
function cardLayout(count) {
  const width = Math.min(CARD_MAX_WIDTH, Math.floor((ROW_WIDTH - CARD_GAP * (count - 1)) / count));
  return { width, gap: CARD_GAP, nameSize: width < 260 ? 'body' : 'title' };
}
const CARD = cardLayout(MINIGAMES.length);

export class MinigameCenterScene extends Phaser.Scene {
  constructor() {
    super('MinigameCenterScene');
  }

  create() {
    const { width } = CONFIG;
    createTopBar(this, () => this.scene.start('VillageScene'));
    addText(this, width / 2, 160, '미니게임 센터', 'title');

    // 게임 수에 맞춰 카드를 한 줄로 가운데 정렬한다
    MINIGAMES.forEach((game, i) => {
      const x = width / 2 + (i - (MINIGAMES.length - 1) / 2) * (CARD.width + CARD.gap);
      const y = 420;
      const half = CARD.width / 2;
      const unlocked = state.isGameUnlocked(game.id);

      const card = this.add.graphics();
      card.fillStyle(COLORS.cream, 1);
      card.fillRoundedRect(x - half, y - 170, CARD.width, 340, 20);
      card.lineStyle(3, COLORS.brown, 1);
      card.strokeRoundedRect(x - half, y - 170, CARD.width, 340, 20);
      if (!unlocked) card.setAlpha(0.5);

      addText(this, x, y - 110, game.name, CARD.nameSize).setAlpha(unlocked ? 1 : 0.5);
      addText(this, x, y - 30, game.description, 'small').setWordWrapWidth(CARD.width - 40, true).setAlpha(unlocked ? 1 : 0.5);

      if (unlocked && game.scene) {
        createButton(this, x, y + 100, '플레이', () => this.scene.start(game.scene), { width: CARD.width - 40 });
      } else {
        const lockText = unlocked ? '추후 구현 예정' : getUnlockText(game.unlockStage);
        createButton(this, x, y + 100, '잠김', () => showMessage(this, `${game.name}${josa(game.name, '은', '는')} ${lockText}.`),
          { width: CARD.width - 30, lockText });
      }
    });
  }
}
