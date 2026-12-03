import { CONFIG, getStage } from '../config/gameConfig.js';
import { MINIGAMES } from '../data/minigameData.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { josa } from '../utils/korean.js';

export class MinigameCenterScene extends Phaser.Scene {
  constructor() {
    super('MinigameCenterScene');
  }

  create() {
    const { width } = CONFIG;
    createTopBar(this, () => this.scene.start('VillageScene'));
    addText(this, width / 2, 160, '미니게임 센터', 'title');

    MINIGAMES.forEach((game, i) => {
      const x = width / 2 + (i - 1) * 380;
      const y = 420;
      const unlocked = state.isGameUnlocked(game.id);

      const card = this.add.graphics();
      card.fillStyle(COLORS.cream, 1);
      card.fillRoundedRect(x - 170, y - 170, 340, 340, 20);
      card.lineStyle(3, COLORS.brown, 1);
      card.strokeRoundedRect(x - 170, y - 170, 340, 340, 20);
      if (!unlocked) card.setAlpha(0.5);

      addText(this, x, y - 110, game.name, 'title').setAlpha(unlocked ? 1 : 0.5);
      addText(this, x, y - 30, game.description, 'small').setWordWrapWidth(280, true).setAlpha(unlocked ? 1 : 0.5);

      if (unlocked && game.scene) {
        createButton(this, x, y + 100, '플레이', () => this.scene.start(game.scene), { width: 260 });
      } else {
        const lockText = unlocked ? '추후 구현 예정' : `${getStage(game.unlockStage).label}이 되면 열려요`;
        createButton(this, x, y + 100, '잠김', () => showMessage(this, `${game.name}${josa(game.name, '은', '는')} ${lockText}.`),
          { width: 280, lockText });
      }
    });
  }
}
