import { CONFIG } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { UserSelectScene } from './scenes/UserSelectScene.js';
import { VillageScene } from './scenes/VillageScene.js';
import { AdoptionScene } from './scenes/AdoptionScene.js';
import { HomeScene } from './scenes/HomeScene.js';
import { MinigameCenterScene } from './scenes/MinigameCenterScene.js';
import { MochiFactoryScene } from './scenes/MochiFactoryScene.js';
import { SpotDifferenceScene } from './scenes/SpotDifferenceScene.js';
import { DodgeScene } from './scenes/DodgeScene.js';
import { ResultScene } from './scenes/ResultScene.js';
import { ShopScene } from './scenes/ShopScene.js';

const gameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: CONFIG.width,
  height: CONFIG.height,
  backgroundColor: '#B9E3F5',
  dom: { createContainer: true }, // 이름·아이디 입력 칸
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, TitleScene, UserSelectScene, VillageScene, AdoptionScene, HomeScene, MinigameCenterScene, MochiFactoryScene, SpotDifferenceScene, DodgeScene, ResultScene, ShopScene],
};

// 글꼴(Jua)을 불러온 뒤 시작한다. 3초 안에 못 불러오면 기본 글꼴로 시작한다.
window.addEventListener('load', () => {
  const fontReady = document.fonts.load('26px Jua');
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  Promise.race([fontReady, timeout])
    .catch(() => {})
    .then(() => new Phaser.Game(gameConfig));
});
