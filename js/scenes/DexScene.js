import { CONFIG, getStage } from '../config/gameConfig.js';
import { ANIMALS } from '../data/animalData.js';
import { state } from '../systems/state.js';
import { addText, drawPanel } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { createBanner } from '../ui/banner.js';
import { drawAdoptionBackground } from '../ui/adoptionView.js';
import { createDexCard } from '../ui/dexView.js';
import { josa } from '../utils/korean.js';

// 동물 도감 (spec.md "여러 마리와 동물 도감"): 6종 × 별 3단계(★☆☆~★★★) = 18칸.
// 따로 저장하지 않고, 종마다 친구가 도달한 가장 높은 단계까지 공개한다 (친구는 지금 단계까지의 모습을 모두 거쳐 왔다).
const HEADER_Y = 266;
const ROW_Y = [349, 484, 619];
const COLUMN_GAP = 178;

export class DexScene extends Phaser.Scene {
  constructor() {
    super('DexScene');
  }

  create() {
    const { width } = CONFIG;
    const stages = CONFIG.stages.map((s) => s.level);
    // 종마다 키워 본 가장 높은 단계 (입양하지 않았으면 0)
    const reached = (speciesId) => state.animals
      .filter((a) => a.species === speciesId)
      .reduce((top, a) => Math.max(top, a.stage), 0);
    const collected = ANIMALS.reduce((sum, a) => sum + reached(a.id), 0);

    drawAdoptionBackground(this);
    drawPanel(this.add.graphics(), 90, 238, 1100, 472);
    createTopBar(this, () => this.scene.start('AdoptionScene'), '입양소');
    createBanner(this, width / 2, 158, '동물 도감');
    addText(this, width / 2, 220, `모은 모습 ${collected} / ${ANIMALS.length * stages.length}`, 'body');

    ANIMALS.forEach((animal, i) => {
      const x = width / 2 + (i - (ANIMALS.length - 1) / 2) * COLUMN_GAP;
      const top = reached(animal.id);
      addText(this, x, HEADER_Y, animal.name, 'body');

      stages.forEach((stage, row) => {
        let look = 'hidden';
        if (stage <= top) look = 'shown';
        else if (top === 0 && stage === 1) look = 'faded';
        const hint = top === 0
          ? `${animal.name}${josa(animal.name, '을', '를')} 입양하면 만날 수 있어요.`
          : `${animal.name}${josa(animal.name, '을', '를')} ${getStage(stage).label}까지 키우면 볼 수 있어요.`;
        createDexCard(this, x, ROW_Y[row], {
          speciesId: animal.id,
          stage,
          look,
          onPress: look === 'shown' ? null : () => showMessage(this, hint),
        });
      });
    });
  }
}
