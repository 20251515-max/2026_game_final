import { CONFIG } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { UserSelectScene } from './scenes/UserSelectScene.js';
import { VillageScene } from './scenes/VillageScene.js';
import { AdoptionScene } from './scenes/AdoptionScene.js';
import { HomeScene } from './scenes/HomeScene.js';
import { MinigameCenterScene } from './scenes/MinigameCenterScene.js';
import { MochiFactoryScene } from './scenes/MochiFactoryScene.js';
import { KimbapShopScene } from './scenes/KimbapShopScene.js';
import { StrawberryFarmScene } from './scenes/StrawberryFarmScene.js';
import { FishingScene } from './scenes/FishingScene.js';
import { BirthdayPartyScene } from './scenes/BirthdayPartyScene.js';
import { MatchingCardScene } from './scenes/MatchingCardScene.js';
import { DeliveryScene } from './scenes/DeliveryScene.js';
import { ChocolateFactoryScene } from './scenes/ChocolateFactoryScene.js';
import { CloudBasketScene } from './scenes/CloudBasketScene.js';
import { IceCreamShopScene } from './scenes/IceCreamShopScene.js';
import { SpotDifferenceScene } from './scenes/SpotDifferenceScene.js';
import { DodgeScene } from './scenes/DodgeScene.js';
import { ResultScene } from './scenes/ResultScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { DexScene } from './scenes/DexScene.js';
import { RenderScalePlugin } from './systems/renderScale.js';
import { SoundScenePlugin, sound } from './systems/sound.js';
import { bindONEstoreGame, initializeONEstore } from './systems/onestore.js';

const gameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  // 캔버스는 renderScale배 크기로 만들고, 모든 장면의 카메라가 같은 배율로 확대해 1280×720 좌표를 그대로 쓴다
  width: CONFIG.width * CONFIG.renderScale,
  height: CONFIG.height * CONFIG.renderScale,
  backgroundColor: '#B9E3F5',
  antialias: true,
  roundPixels: true,
  render: { antialias: true, pixelArt: false, roundPixels: true },
  dom: { createContainer: true }, // 이름·아이디 입력 칸
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  plugins: {
    scene: [
      { key: 'RenderScale', plugin: RenderScalePlugin, mapping: 'renderScale' },
      { key: 'SoundPlugin', plugin: SoundScenePlugin }, // 장면마다 배경음악 고르기
    ],
  },
  scene: [BootScene, TitleScene, UserSelectScene, VillageScene, AdoptionScene, HomeScene, MinigameCenterScene, MochiFactoryScene, KimbapShopScene, StrawberryFarmScene, FishingScene, IceCreamShopScene, BirthdayPartyScene, MatchingCardScene, DeliveryScene, ChocolateFactoryScene, CloudBasketScene, SpotDifferenceScene, DodgeScene, ResultScene, ShopScene, DexScene],
};

// 글꼴(본문 Jua, 제목 Bagel Fat One, assets/fonts)을 불러온 뒤 시작한다. 3초 안에 못 불러오면 기본 글꼴로 시작한다.
async function bootGame() {
  // In a regular browser initializeAsync resolves with err; the game remains playable there.
  await initializeONEstore();
  const fontReady = Promise.all([document.fonts.load('26px Jua'), document.fonts.load("26px 'Bagel Fat One'")]);
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  Promise.race([fontReady, timeout])
    .catch(() => {})
    .then(() => {
      const game = new Phaser.Game(gameConfig);
      sound.init(game);
      bindONEstoreGame(game);
    });
}

if (document.readyState === 'complete') bootGame();
else window.addEventListener('load', bootGame, { once: true });
