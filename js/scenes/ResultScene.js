import { CONFIG } from '../config/gameConfig.js';
import { getMinigame } from '../data/minigameData.js';
import { state } from '../systems/state.js';
import { COLORS, CSS_COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { createAnimal, STAGE_SCALE } from '../ui/animalView.js';

// 모든 미니게임이 함께 쓰는 결과 화면. 보상은 미니게임 장면에서 이미 지급하고 여기서는 보여 주기만 한다.
// data: { gameId, success, reward, reason, rewardNote }
export class ResultScene extends Phaser.Scene {
  constructor() {
    super('ResultScene');
  }

  create(data) {
    const { width } = CONFIG;
    const game = getMinigame(data.gameId);
    createTopBar(this);

    const panel = this.add.graphics();
    panel.fillStyle(COLORS.cream, 1);
    panel.fillRoundedRect(width / 2 - 420, 140, 840, 400, 24);
    panel.lineStyle(4, COLORS.brown, 1);
    panel.strokeRoundedRect(width / 2 - 420, 140, 840, 400, 24);

    addText(this, width / 2, 190, game.name, 'body');
    addText(this, width / 2, 250, data.success ? '★ 성공! ★' : '아쉽게 실패했어요', 'title');
    addText(this, width / 2, 310, data.reason, 'body');

    const rewardText = addText(this, width / 2 + 80, 400, `+${data.reward}P`, 'title');
    rewardText.setStroke(data.reward > 0 ? CSS_COLORS.green : CSS_COLORS.cream, 8);
    addText(this, width / 2 - 80, 400, '획득 포인트', 'body');
    if (data.rewardNote) addText(this, width / 2, 470, data.rewardNote, 'small');

    const animal = state.animal;
    createAnimal(this, width / 2 - 330, 440, animal.species, {
      scale: STAGE_SCALE[animal.stage] * 0.6,
      mood: data.success ? 'happy' : 'normal',
      stage: animal.stage,
    });

    // 보상은 이미 지급했으므로 버튼은 화면 이동만 한다 (다시 하기는 새 판으로 시작)
    createButton(this, width / 2 - 300, 630, '다시 하기', () => this.scene.start(game.scene), { width: 270 });
    createButton(this, width / 2, 630, '다른 게임 하기', () => this.scene.start('MinigameCenterScene'),
      { width: 270, primary: false });
    createButton(this, width / 2 + 300, 630, '마을로 돌아가기', () => this.scene.start('VillageScene'),
      { width: 270, primary: false });
  }
}
