import { CONFIG } from '../config/gameConfig.js';
import { drawLivelyTitle } from '../ui/titleAnimalsView.js';
import { createTitleLogo, createStartButton } from '../ui/titleView.js';

// 시작 화면 (design.md "시작 화면"). 시작 그림의 동물 여섯 마리를 오려 내 제자리에서 뛰어놀게 한다(titleAnimalsView.js).
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    const { width } = CONFIG;

    drawLivelyTitle(this);
    createTitleLogo(this, width / 2, 130, '꿈빛', '동물마을');
    createStartButton(this, width / 2, 640, '시작하기', () => this.scene.start('UserSelectScene'));
  }
}
