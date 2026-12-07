import { CONFIG } from '../config/gameConfig.js';
import { getAnimal } from '../data/animalData.js';
import { state } from '../systems/state.js';
import { addText, drawPanel } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { createBanner } from '../ui/banner.js';
import { drawAdoptionBackground } from '../ui/adoptionView.js';
import { createDexCard } from '../ui/dexView.js';
import { josa } from '../utils/korean.js';

// 동물 도감 (spec.md "여러 마리와 동물 도감"): 친구 자리 3줄 × Lv.1~3.
// 따로 저장하지 않고 친구 목록의 단계로 공개 여부를 정한다 (친구는 지금 단계까지의 모습을 모두 거쳐 왔다).
const ROW_Y = [318, 468, 618];
const LABEL_X = 290;
const CARD_X = [560, 800, 1040];

export class DexScene extends Phaser.Scene {
  constructor() {
    super('DexScene');
  }

  create() {
    const { width } = CONFIG;
    const stages = CONFIG.stages.map((s) => s.level);
    const animals = state.animals;
    const total = CONFIG.maxAnimals * stages.length;
    const collected = animals.reduce((sum, a) => sum + a.stage, 0);

    drawAdoptionBackground(this);
    drawPanel(this.add.graphics(), 110, 240, 1060, 470);
    createTopBar(this, () => this.scene.start('AdoptionScene'), '입양소');
    createBanner(this, width / 2, 158, '동물 도감');
    addText(this, width / 2, 220, `모은 모습 ${collected} / ${total}`, 'body');

    for (let row = 0; row < CONFIG.maxAnimals; row++) {
      const animal = animals[row];
      const y = ROW_Y[row];
      if (animal) {
        addText(this, LABEL_X, y - 16, animal.name, 'body');
        addText(this, LABEL_X, y + 20, getAnimal(animal.species).name, 'small');
      } else {
        addText(this, LABEL_X, y - 16, '새 친구 자리', 'body');
        addText(this, LABEL_X, y + 20, '아직 비어 있어요', 'small');
      }

      stages.forEach((stage, i) => {
        const revealed = Boolean(animal) && stage <= animal.stage;
        createDexCard(this, CARD_X[i], y, {
          speciesId: animal ? animal.species : null,
          stage,
          revealed,
          onPress: revealed ? null : () => showMessage(this, animal
            ? `${animal.name}${josa(animal.name, '을', '를')} Lv.${stage}까지 키우면 볼 수 있어요.`
            : '새 친구를 입양하면 채워져요.\n모든 친구가 Lv.3이 되면 입양소에서 입양할 수 있어요.'),
        });
      });
    }
  }
}
