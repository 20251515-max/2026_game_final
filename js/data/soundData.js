// 소리 설정값 (systems/sound.js). 크기는 0~1
export const SOUND = {
  musicVolume: 0.5, // 배경음악 전체 크기
  sfxVolume: 0.8, // 효과음 전체 크기
  reverb: 0.3, // 배경음악 잔향 크기
  // 같은 효과음을 이 시간(ms) 안에 또 부르면 건너뛴다 (끄는 동안 계속 부르는 소리가 겹쳐 시끄럽지 않게)
  minGapMs: { default: 50, rub: 160, shake: 120, water: 150, reel: 90 },
};

// 장면별 배경음악 (music.js TRACKS). 없는 장면(BootScene)은 지금 음악을 그대로 둔다.
// 같은 곡이 이어지는 장면으로 옮겨 가면 음악을 새로 틀지 않고 계속 이어서 연주한다.
const VILLAGE = ['TitleScene', 'UserSelectScene', 'VillageScene', 'AdoptionScene', 'HomeScene', 'ShopScene', 'DexScene', 'MinigameCenterScene', 'ResultScene'];
const GAMES = ['MochiFactoryScene', 'KimbapShopScene', 'IceCreamShopScene', 'StrawberryFarmScene', 'FishingScene', 'CloudBasketScene', 'ChocolateFactoryScene', 'DeliveryScene', 'SpotDifferenceScene', 'MatchingCardScene', 'DodgeScene', 'BirthdayPartyScene'];
export const SCENE_MUSIC = Object.fromEntries([...VILLAGE.map((k) => [k, 'village']), ...GAMES.map((k) => [k, 'game'])]);
