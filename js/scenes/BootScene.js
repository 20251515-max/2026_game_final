import { CONFIG } from '../config/gameConfig.js';
import { ASSETS } from '../data/assetList.js';
import { addText } from '../ui/theme.js';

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
    ASSETS.forEach(({ key, path }) => this.load.image(key, path));
  }

  create() {
    this.scene.start('TitleScene');
  }
}
