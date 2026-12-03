import { CONFIG } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { COLORS, addText, drawLock } from '../ui/theme.js';
import { makePressable } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';

// 마을 건물. 장면이 없는 건물은 "추후 구현 예정" 안내를 띄운다.
const BUILDINGS = [
  { id: 'adoption', name: '입양소', x: 190, y: 420, roof: COLORS.pink, scene: 'AdoptionScene', needsAnimal: false },
  { id: 'home', name: '우리 집', x: 490, y: 500, roof: COLORS.brown, scene: 'HomeScene', needsAnimal: true },
  { id: 'center', name: '미니게임 센터', x: 790, y: 420, roof: COLORS.green, scene: 'MinigameCenterScene', needsAnimal: true },
  { id: 'shop', name: '상점', x: 1090, y: 500, roof: COLORS.pink, scene: null, needsAnimal: true },
];

export class VillageScene extends Phaser.Scene {
  constructor() {
    super('VillageScene');
  }

  create() {
    const { width, height } = CONFIG;

    const bg = this.add.graphics();
    bg.fillStyle(COLORS.cream, 0.9);
    bg.fillEllipse(300, 190, 180, 60);
    bg.fillEllipse(980, 170, 220, 70);
    bg.fillStyle(COLORS.green, 1);
    bg.fillRect(0, 380, width, height - 380);
    bg.fillEllipse(260, 390, 700, 120);
    bg.fillEllipse(1000, 390, 760, 120);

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
    const building = this.add.container(b.x, b.y);

    const g = this.add.graphics();
    g.fillStyle(b.roof, 1);
    g.fillTriangle(-125, -50, 125, -50, 0, -140);
    g.lineStyle(4, COLORS.brown, 1);
    g.strokeTriangle(-125, -50, 125, -50, 0, -140);
    g.fillStyle(COLORS.cream, 1);
    g.fillRoundedRect(-100, -50, 200, 120, 12);
    g.strokeRoundedRect(-100, -50, 200, 120, 12);
    g.fillStyle(COLORS.brown, 1);
    g.fillRoundedRect(-24, 10, 48, 60, { tl: 20, tr: 20, bl: 0, br: 0 });
    building.add(g);

    const sign = this.add.graphics();
    sign.fillStyle(COLORS.cream, 1);
    sign.fillRoundedRect(-95, 84, 190, 44, 22);
    sign.lineStyle(3, COLORS.brown, 1);
    sign.strokeRoundedRect(-95, 84, 190, 44, 22);
    building.add(sign);
    building.add(addText(this, 0, 106, b.name, 'body'));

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
