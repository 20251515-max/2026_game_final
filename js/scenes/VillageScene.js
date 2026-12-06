import { state } from '../systems/state.js';
import { accounts } from '../systems/accounts.js';
import { addText, drawLock } from '../ui/theme.js';
import { createButton, makePressable } from '../ui/button.js';
import { createTopBar, TOP_BAR_HEIGHT } from '../ui/topBar.js';
import { showMessage, showConfirm } from '../ui/popup.js';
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
    // 상단 바 왼쪽(다른 화면의 [마을로] 자리)에 [게임 종료]
    const topBar = createTopBar(this);
    topBar.add(createButton(this, 100, TOP_BAR_HEIGHT / 2, '게임 종료', () => this.confirmQuit(), { width: 170, primary: false }));

    BUILDINGS.forEach((b) => this.createBuilding(b));

    if (!state.isAdopted) {
      const arrow = addText(this, 190, 250, '▼ 여기!', 'body').setStroke('#FFFFFF', 6);
      this.tweens.add({ targets: arrow, y: 265, duration: 500, yoyo: true, repeat: -1 });
    }

    if (!state.visitedVillage) {
      state.markVillageVisited();
      showMessage(this, '동물마을에 온 것을 환영해요!\n먼저 입양소에서 함께 지낼 동물 친구를 만나 보세요.');
    }
  }

  // 저장하고 시작 화면으로 간다. 다른 사용자는 시작 화면 → [시작하기]에서 고른다.
  confirmQuit() {
    showConfirm(this, '게임을 끝내고 시작 화면으로 갈까요?\n지금까지의 진행 상황은 저장되어 있어요.', {
      primaryLabel: '끝낼래요',
      secondaryLabel: '그만둘래요',
      onPrimary: () => {
        accounts.logout();
        this.scene.start('TitleScene');
      },
      onSecondary: () => {},
    });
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
