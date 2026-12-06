import { CONFIG } from '../config/gameConfig.js';
import { getMinigame } from '../data/minigameData.js';
import { state } from '../systems/state.js';
import { CSS_COLORS, addText, drawPanel } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { createAnimal, STAGE_SCALE } from '../ui/animalView.js';
import { createBanner } from '../ui/banner.js';
import { drawResultBackground, drawRewardPlate } from '../ui/resultView.js';

// 모든 미니게임이 함께 쓰는 결과 화면. 보상은 미니게임 장면에서 이미 지급하고 여기서는 보여 주기만 한다.
// data: { gameId, success, reward, reason, rewardNote, title? } (title이 있으면 성공·실패 문구 대신 보여 준다)
const TEXT_SHIFT = 110; // 글자 칸 가운데: 화면 가운데에서 오른쪽으로 (왼쪽 220px은 동물 칸)
const TEXT_WIDTH = 580; // 글자 칸 너비 (창 오른쪽 끝까지)
export class ResultScene extends Phaser.Scene {
  constructor() {
    super('ResultScene');
  }

  create(data) {
    const { width } = CONFIG;
    const game = getMinigame(data.gameId);
    drawResultBackground(this, data.success);
    createTopBar(this);

    drawPanel(this.add.graphics(), width / 2 - 420, 140, 840, 400);

    // 창 왼쪽 칸에 동물, 오른쪽 칸에 글자를 두어 겹치지 않게 한다. 긴 글은 글자 칸 너비에서 줄을 바꾼다.
    const textX = width / 2 + TEXT_SHIFT;
    addText(this, textX, 190, game.name, 'body');
    createBanner(this, textX, 250, data.title || (data.success ? '★ 성공! ★' : '아쉽게 실패했어요'));
    addText(this, textX, 310, data.reason, 'body').setWordWrapWidth(TEXT_WIDTH, true);

    drawRewardPlate(this, textX, 400, 400, data.reward > 0);
    const rewardText = addText(this, textX + 80, 400, `+${data.reward}P`, 'title');
    rewardText.setStroke(data.reward > 0 ? CSS_COLORS.green : CSS_COLORS.cream, 8);
    addText(this, textX - 80, 400, '획득 포인트', 'body');
    if (data.rewardNote) addText(this, textX, 470, data.rewardNote, 'small').setWordWrapWidth(TEXT_WIDTH, true);

    const animal = state.animal;
    createAnimal(this, width / 2 - 310, 470, animal.species, {
      scale: STAGE_SCALE[animal.stage] * 0.6,
      mood: data.success ? 'happy' : 'normal',
      stage: animal.stage,
      outfit: animal.outfit,
    });

    // 보상은 이미 지급했으므로 버튼은 화면 이동만 한다 (다시 하기는 새 판으로 시작)
    createButton(this, width / 2 - 300, 630, '다시 하기', () => this.scene.start(game.scene), { width: 270 });
    createButton(this, width / 2, 630, '다른 게임 하기', () => this.scene.start('MinigameCenterScene'),
      { width: 270, primary: false });
    createButton(this, width / 2 + 300, 630, '마을로 돌아가기', () => this.scene.start('VillageScene'),
      { width: 270, primary: false });
  }
}
