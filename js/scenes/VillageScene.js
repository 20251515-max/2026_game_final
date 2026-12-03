import { state } from '../systems/state.js';
import { addText, drawLock } from '../ui/theme.js';
import { makePressable } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { drawVillageBackground, createBuildingView } from '../ui/villageView.js';

// 마을 건물. 장면이 없는 건물은 "추후 구현 예정" 안내를 띄운다.
const BUILDINGS = [
  { id: 'adoption', name: '입양소', x: 190, y: 420, scene: 'AdoptionScene', needsAnimal: false },
  { id: 'home', name: '우리 집', x: 490, y: 500, scene: 'HomeScene', needsAnimal: true },
  { id: 'center', name: '미니게임 센터', x: 790, y: 420, scene: 'MinigameCenterScene', needsAnimal: true },
  { id: 'shop', name: '상점', x: 1090, y: 500, scene: 'ShopScene', needsAnimal: true },
];

export class VillageScene extends Phaser.Scene {
  constructor() {
    super('VillageScene');
  }

  create() {
    drawVillageBackground(this);
    createTopBar(this);

    BUILDINGS.forEach((b) => this.createBuilding(b));

    if (!state.isAdopted) {
      const arrow = addText(this, 190, 250, '▼ 여기!', 'body');
      this.tweens.add({ targets: arrow, y: 265, duration: 500, yoyo: true, repeat: -1 });
    }

    if (!state.visitedVillage) {
      state.markVillageVisited();
      showMessage(this, '동물마을에 온 것을 환영해요!\n먼저 입양소에서 함께 지낼 동물 친구를 만나 보세요.');
    }
  }

  createBuilding(b) {
    const locked = b.needsAnimal && !state.isAdopted;
    const building = createBuildingView(this, b.x, b.y, b.id, b.name);

    if (locked) {
      building.add(drawLock(this, 0, -10));
      building.add(addText(this, 0, 146, '입양 후 열려요', 'small'));
      building.setAlpha(0.5);
    } else if (!b.scene) {
      building.add(addText(this, 0, 146, '추후 구현 예정', 'small'));
    }

    makePressable(building, 260, 290, () => {
      if (locked) {
        showMessage(this, '먼저 입양소에서 동물 친구를 입양해 주세요!');
      } else if (!b.scene) {
        showMessage(this, `${b.name}은 추후 구현 예정이에요.`);
      } else {
        this.scene.start(b.scene);
      }
    });
  }
}
