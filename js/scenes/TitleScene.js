import { CONFIG } from '../config/gameConfig.js';
import { drawTitleBackground } from '../ui/villageView.js';
import { createTitleLogo, createSubtitleRibbon, createStartButton } from '../ui/titleView.js';

// 시작 화면 (design.md "시작 화면"). 배경 그림(bg_title)에 동물 여섯 마리가 이미 그려져 있어 동물을 따로 놓지 않는다.
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    const { width } = CONFIG;

    drawTitleBackground(this);
    createTitleLogo(this, width / 2, 130, '꿈빛', '동물마을');
    createSubtitleRibbon(this, width / 2, 250, '동물 친구들과 함께하는 나만의 마을 생활');
    createStartButton(this, width / 2, 640, '시작하기', () => this.scene.start('UserSelectScene'));
  }
}
