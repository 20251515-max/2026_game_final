import { CONFIG, getUnlockText } from '../config/gameConfig.js';
import { MINIGAMES } from '../data/minigameData.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { josa } from '../utils/korean.js';

// 게임 카드 (너비 280: 4개가 화면 너비 1280 안에 들어간다)
const CARD = { width: 280, gap: 20, nameSize: 'title' };

export class MinigameCenterScene extends Phaser.Scene {
  constructor() {
    super('MinigameCenterScene');
  }

  create() {
    const { width } = CONFIG;
    createTopBar(this, () => this.scene.start('VillageScene'));
    addText(this, width / 2, 160, '미니게임 센터', 'title');

    // 게임 수에 맞춰 카드를 한 줄로 가운데 정렬한다 (4개까지 한 화면에 들어간다)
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
