import { state } from '../systems/state.js';
import { accounts } from '../systems/accounts.js';
import { addText, drawLock } from '../ui/theme.js';
import { createButton, makePressable } from '../ui/button.js';
import { createTopBar, TOP_BAR_HEIGHT } from '../ui/topBar.js';
import { showMessage, showConfirm } from '../ui/popup.js';
import { drawVillageBackground, createBuildingView } from '../ui/villageView.js';

// 마을 건물. 장면이 없는 건물은 "추후 구현 예정" 안내를 띄운다.
// x, y: 건물 그림 가운데, size: 그림 크기. 마을 배경(bg_village)의 풀밭과 집 자리에 맞춘다
//   입양소: 왼쪽 풀밭, 우리 집: 위쪽 가운데 집 자리, 상점: 오른쪽 위 풀밭, 미니게임 센터: 오른쪽 아래 풀밭
const BUILDINGS = [
  { id: 'adoption', name: '입양소', x: 170, y: 440, size: 270, scene: 'AdoptionScene', needsAnimal: false },
  { id: 'home', name: '우리 집', x: 670, y: 205, size: 210, scene: 'HomeScene', needsAnimal: true },
  { id: 'center', name: '미니게임 센터', x: 1130, y: 525, size: 260, scene: 'MinigameCenterScene', needsAnimal: true },
  { id: 'shop', name: '상점', x: 1135, y: 270, size: 240, scene: 'ShopScene', needsAnimal: true },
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
      // 입양소 지붕 위
      const adoption = BUILDINGS[0];
      const arrowY = adoption.y - adoption.size * 0.4 - 20;
      const arrow = addText(this, adoption.x, arrowY, '▼ 여기!', 'body').setStroke('#FFFFFF', 6);
      this.tweens.add({ targets: arrow, y: arrowY + 15, duration: 500, yoyo: true, repeat: -1 });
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
      secondaryLabel: '더 놀래요', // [끝낼래요]와 헷갈리지 않게 반대 뜻이 바로 보이는 말
      onPrimary: () => {
        accounts.logout();
        this.scene.start('TitleScene');
      },
      onSecondary: () => {},
    });
  }

  createBuilding(b) {
    const locked = b.needsAnimal && !state.isAdopted;
    const building = createBuildingView(this, b.x, b.y, b.id, b.name, b.size);

    // 잠김·안내 글은 이름판 아래 자리가 화면 밖일 수 있어 건물 가운데에 겹쳐 보여 준다
    if (locked) {
      building.list.forEach((part) => part.setAlpha(0.5)); // 잠김 글씨는 흐리지 않는다
      building.add(drawLock(this, 0, -14));
      building.add(addText(this, 0, 22, '입양 후 열려요', 'small').setStroke('#FFFFFF', 5));
    } else if (!b.scene) {
      building.add(addText(this, 0, 22, '추후 구현 예정', 'small').setStroke('#FFFFFF', 5));
    }

    // 누르는 자리: 건물 그림과 이름판 (가운데 기준 위아래 같은 높이라 이름판 아래 끝까지 닿게)
    makePressable(building, b.size * 0.8, b.size * 0.9 + 70, () => {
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
