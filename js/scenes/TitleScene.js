import { CONFIG } from '../config/gameConfig.js';
import { ANIMALS } from '../data/animalData.js';
import { addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createAnimal } from '../ui/animalView.js';
import { drawTitleBackground } from '../ui/villageView.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    const { width } = CONFIG;

    drawTitleBackground(this);

    addText(this, width / 2, 150, '몽글몽글 동물마을', 'title');
    addText(this, width / 2, 230, '동물 친구와 함께하는 나만의 마을 생활', 'body');

    // 모든 동물을 한 줄로 가운데 정렬한다
    const gap = 190;
    ANIMALS.forEach((animal, i) => {
      createAnimal(this, width / 2 + (i - (ANIMALS.length - 1) / 2) * gap, 440, animal.id, { scale: 0.6, mood: 'happy' });
    });

    createButton(this, width / 2, 620, '시작하기', () => this.scene.start('UserSelectScene'), { width: 300 });
  }
}
