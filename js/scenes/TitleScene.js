import { CONFIG } from '../config/gameConfig.js';
import { ANIMALS } from '../data/animalData.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createAnimal } from '../ui/animalView.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    const { width, height } = CONFIG;

    const ground = this.add.graphics();
    ground.fillStyle(COLORS.green, 1);
    ground.fillEllipse(width / 2, height + 40, width * 1.4, 360);

    addText(this, width / 2, 150, '몽글몽글 동물마을', 'title');
    addText(this, width / 2, 230, '동물 친구와 함께하는 나만의 마을 생활', 'body');

    ANIMALS.forEach((animal, i) => {
      createAnimal(this, width / 2 + (i - 1) * 200, 440, animal.id, { scale: 0.8, mood: 'happy' });
    });

    createButton(this, width / 2, 620, '시작하기', () => this.scene.start('VillageScene'), { width: 300 });
  }
}
