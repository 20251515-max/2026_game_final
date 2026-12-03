import { CONFIG, getStage } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar, TOP_BAR_HEIGHT } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { createAnimal, STAGE_SCALE } from '../ui/animalView.js';

const PLANNED = ['먹이 주기', '씻기기', '놀아 주기', '꾸미기'];

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('HomeScene');
  }

  create() {
    const { width, height } = CONFIG;
    const animal = state.animal;

    const room = this.add.graphics();
    room.fillStyle(COLORS.cream, 1);
    room.fillRect(0, TOP_BAR_HEIGHT, width, 360 - TOP_BAR_HEIGHT);
    room.fillStyle(0xe8c9a0, 1); // 바닥
    room.fillRect(0, 360, width, height - 360);

    createTopBar(this, () => this.scene.start('VillageScene'));

    createAnimal(this, width / 2, 400, animal.species, { scale: STAGE_SCALE[animal.stage], mood: 'happy' });
    addText(this, width / 2, 520, `${animal.name} · ${animal.stage}단계 ${getStage(animal.stage).label}`, 'body');

    PLANNED.forEach((label, i) => {
      createButton(this, width / 2 + (i - 1.5) * 250, 630, label, () => {
        showMessage(this, '돌봄과 꾸미기 기능은 추후 구현 예정이에요.');
      }, { width: 230, lockText: '추후 구현 예정' });
    });
  }
}
