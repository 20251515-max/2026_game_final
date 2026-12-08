import { CONFIG, getUnlockText } from '../config/gameConfig.js';
import { MINIGAMES, getMinigame } from '../data/minigameData.js';
import { MAP_PLACES } from '../data/minigameMapData.js';
import { imagePath } from '../data/assetList.js';
import { state } from '../systems/state.js';
import { bestRecordText, startMinigame } from '../systems/reward.js';
import { makePressable } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage, showConfirm } from '../ui/popup.js';
import { drawMapBackground, createMapPlace } from '../ui/minigameMapView.js';
import { josa } from '../utils/korean.js';

// 미니게임 센터: 장소 12곳이 길로 이어진 지도 (spec.md "미니게임 센터", design.md "미니게임 센터 지도").
// 장소를 누르면 안내 창(이름, 설명, 기록형은 최고 기록, [게임 시작] [튜토리얼], 오른쪽 위 ✕)을 먼저 띄운다. 잠긴 장소는 해금 조건을 알려 준다.
const PLACE_SIZE = { width: 200, height: 170 }; // 누르는 범위

// 지도 그림은 이 화면에서만 쓰므로 게임 시작 때가 아니라 이 화면에 들어올 때 불러온다.
// 없는 그림은 한 번만 시도하고 다음부터는 건너뛴다(도형으로 그려진다).
const MAP_IMAGES = [
  { key: 'bg_minigame_map', path: imagePath('village', 'bg_minigame_map') },
  ...MINIGAMES.map((game) => ({ key: `location_${game.id}`, path: imagePath('map', `location_${game.id}`) })),
];
const triedImages = new Set();

export class MinigameCenterScene extends Phaser.Scene {
  constructor() {
    super('MinigameCenterScene');
  }

  preload() {
    MAP_IMAGES.forEach(({ key, path }) => {
      if (this.textures.exists(key) || triedImages.has(key)) return;
      triedImages.add(key);
      this.load.image(key, path);
    });
  }

  create() {
    drawMapBackground(this);
    createTopBar(this, () => this.scene.start('VillageScene'));
    MAP_PLACES.forEach(({ id, x, y }) => this.createPlace(getMinigame(id), x, y));
  }

  createPlace(game, x, y) {
    const unlocked = state.isGameUnlocked(game.id);
    const lockText = unlocked ? (game.scene ? null : '추후 구현 예정') : getUnlockText(game.unlockLevel);
    const place = createMapPlace(this, x, y, game, lockText);
    makePressable(place, PLACE_SIZE.width, PLACE_SIZE.height, () => {
      if (lockText) {
        showMessage(this, `${game.name}${josa(game.name, '은', '는')} ${lockText}.`);
        return;
      }
      const best = game.type === 'record' ? `\n${bestRecordText(game.id)}` : '';
      showConfirm(this, `${game.name}\n${game.description}${best}`, {
        primaryLabel: '게임 시작',
        secondaryLabel: '튜토리얼',
        onPrimary: () => startMinigame(this, game.id),
        onSecondary: () => startMinigame(this, game.id, { tutorial: true }),
        closable: true,
      });
    });
  }
}
