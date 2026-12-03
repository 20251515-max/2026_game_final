import { CONFIG, getStage } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { createAnimal, STAGE_SCALE } from '../ui/animalView.js';
import { drawRoom } from '../ui/roomView.js';
import { createStatusPanel } from '../ui/statusView.js';

const PLANNED = ['먹이 주기', '씻기기', '놀아 주기', '꾸미기'];

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('HomeScene');
  }

  create() {
    const { width } = CONFIG;
    const animal = state.animal;

    drawRoom(this);

    createTopBar(this, () => this.scene.start('VillageScene'));
    createStatusPanel(this, 30, 122, animal);

    createAnimal(this, width / 2, 400, animal.species, { scale: STAGE_SCALE[animal.stage], mood: 'happy' });
    addText(this, width / 2, 520, `${animal.name} · ${getStage(animal.stage).label}`, 'body');

    PLANNED.forEach((label, i) => {
      createButton(this, width / 2 + (i - 1.5) * 250, 630, label, () => {
        showMessage(this, '돌봄과 꾸미기 기능은 추후 구현 예정이에요.');
      }, { width: 230, lockText: '추후 구현 예정' });
    });
  }
}
