import { CONFIG } from '../config/gameConfig.js';
import { addImage, hasImage } from './assetImage.js';
import { drawTitleBackground } from './villageView.js';

// 시작 화면의 뛰어노는 동물들 (design.md "시작 화면").
// 시작 그림(bg_title)에서 동물 여섯 마리와 공을 오려 낸 그림(title_animal_*)을, 동물을 지운 배경(title_scene_bg) 위
// 원래 자리에 놓고 제자리에서 움직인다. 땅 그림자는 배경에 남아 있어 뛰어오르면 그림자는 땅에 그대로 있다.
// 그림이 하나라도 없으면 예전처럼 bg_title 한 장만 보여 준다.

// 원래 그림에서 오려 낸 자리(가운데)와 크기. 그림을 다시 오리면 함께 고친다
const ACTORS = {
  rabbit: { x: 138, y: 448, w: 161, h: 227 },
  dog: { x: 306, y: 438, w: 202, h: 133 },
  penguin: { x: 482, y: 403, w: 172, h: 180 },
  cat: { x: 648, y: 483, w: 180, h: 198 },
  ball: { x: 746, y: 423, w: 102, h: 104 },
  bear: { x: 890, y: 402, w: 175, h: 205 },
  fox: { x: 1038, y: 483, w: 213, h: 200 },
};

// 동물마다 노는 모습. 움직이는 폭은 지운 자리가 거의 드러나지 않을 만큼만 둔다
const MOTIONS = {
  rabbit: (scene, s) => nibble(scene, s, 3, 2, 420), // 딸기를 오물오물
  dog: (scene, s) => sway(scene, s, 4, 900), // 고개를 갸웃갸웃
  penguin: (scene, s) => hop(scene, s, 18, 420, 500), // 날개를 펴고 콩콩
  cat: (scene, s) => hop(scene, s, 12, 380, 400),
  ball: (scene, s) => bounce(scene, s, 34, 380, 400), // 고양이와 같은 박자로 통통
  bear: (scene, s) => dance(scene, s, 6, 10, 700), // 몸을 흔들며 들썩들썩
  fox: (scene, s) => hop(scene, s, 14, 340, 700),
};

const KEYS = ['title_scene_bg', ...Object.keys(ACTORS).map((id) => `title_animal_${id}`)];

export function drawLivelyTitle(scene) {
  if (!KEYS.every((key) => hasImage(scene, key))) return drawTitleBackground(scene);
  addImage(scene, 'title_scene_bg', 0, 0, CONFIG.width, CONFIG.height, 0, 0);
  Object.entries(ACTORS).forEach(([id, a]) => {
    // 아래 끝을 기준점으로 두어 뛰고 기울 때 발이 땅에 붙어 있는 것처럼 보이게 한다
    const sprite = scene.add.image(a.x, a.y + a.h / 2, `title_animal_${id}`).setOrigin(0.5, 1);
    MOTIONS[id](scene, sprite);
  });
  return null;
}

// 위로 뛰었다가 내려앉으며 살짝 눌린다
function hop(scene, sprite, height, upMs, restMs) {
  const baseY = sprite.y;
  scene.tweens.chain({
    targets: sprite,
    loop: -1,
    loopDelay: restMs,
    delay: Math.random() * 400,
    tweens: [
      { scaleY: 0.94, scaleX: 1.04, duration: 110, ease: 'Quad.easeOut' },
      { y: baseY - height, scaleY: 1.04, scaleX: 0.97, duration: upMs, ease: 'Quad.easeOut' },
      { y: baseY, scaleY: 1, scaleX: 1, duration: upMs * 0.8, ease: 'Quad.easeIn' },
      { scaleY: 0.95, scaleX: 1.04, duration: 90, yoyo: true, ease: 'Quad.easeOut' },
    ],
  });
}

// 공: 위로 튀었다가 떨어지며 한 바퀴 조금 돈다
function bounce(scene, sprite, height, upMs, restMs) {
  sprite.setOrigin(0.5, 0.5).setPosition(sprite.x, sprite.y - sprite.height / 2);
  const baseY = sprite.y;
  scene.tweens.chain({
    targets: sprite,
    loop: -1,
    loopDelay: restMs,
    tweens: [
      { y: baseY - height, angle: '+=40', duration: upMs + 110, ease: 'Quad.easeOut' },
      { y: baseY, angle: '+=40', duration: upMs * 0.8 + 90, ease: 'Quad.easeIn' },
    ],
  });
}

// 제자리에서 작게 끄덕이며 기울기
function nibble(scene, sprite, height, angle, ms) {
  scene.tweens.add({ targets: sprite, y: sprite.y - height, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: sprite, angle: { from: -angle, to: angle }, duration: ms * 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

// 좌우로 천천히 갸웃
function sway(scene, sprite, angle, ms) {
  scene.tweens.add({ targets: sprite, angle: { from: -angle, to: angle }, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

// 좌우로 흔들며 박자마다 들썩
function dance(scene, sprite, angle, height, ms) {
  scene.tweens.add({ targets: sprite, angle: { from: -angle, to: angle }, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: sprite, y: sprite.y - height, duration: ms / 2, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });
}
