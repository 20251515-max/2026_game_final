import { CONFIG } from '../config/gameConfig.js';
import { ASSETS } from '../data/assetList.js';
import { addText } from '../ui/theme.js';
import { reportLoadingProgress, startONEstoreGame } from '../systems/onestore.js';

// 게임을 열 때 그림을 불러오는 장면. 없는 그림은 건너뛰고(도형으로 그려진다) 시작 화면으로 간다.
// 개발자 도구에 없는 파일이 404로 보이는 것은 정상이다.
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    const text = addText(this, CONFIG.width / 2, CONFIG.height / 2, '불러오는 중…', 'body');
    this.load.on('progress', (value) => text.setText(`불러오는 중… ${Math.round(value * 100)}%`));
    this.load.on('loaderror', () => {}); // 없는 그림: 건너뛴다
    this.load.on('progress', reportLoadingProgress);
    ASSETS.forEach(({ key, path }) => this.load.image(key, path));
  }

  async create() {
    const result = await startONEstoreGame();
    if (!result.shouldStart) {
      addText(this, CONFIG.width / 2, CONFIG.height / 2, '게임을 시작할 수 없어요. 잠시 후 다시 시도해 주세요.', 'body');
      return;
    }
    this.scene.start('TitleScene');
  }
}
