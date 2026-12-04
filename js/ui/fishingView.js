import { getFish } from '../data/fishData.js';
import { COLORS, addText, darken } from './theme.js';
import { addImage, createPiece } from './assetImage.js';

// 낚시터의 연못, 낚싯대, 찌, 물고기, [당기기] 버튼을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/fishing/)이 있으면 그림, 없으면 도형.
const OUTLINE = COLORS.brown;
const WATER = [0x4f8fc0, 0x6faad3, 0x92c4e3]; // 깊은 곳 → 물가
export const BOBBER = 30;

// 연못: area { x, y, width, height }(가운데 기준)를 깊이 구역 수만큼 위에서부터 나눠 칠한다
export function createPond(scene, area, bands) {
  const left = area.x - area.width / 2;
  const top = area.y - area.height / 2;
  const image = addImage(scene, 'fishing_pond', area.x, area.y, area.width, area.height);
  if (image) return image;
  const g = scene.add.graphics();
  const bandHeight = area.height / bands;
  for (let i = 0; i < bands; i++) g.fillStyle(WATER[i], 1).fillRect(left, top + i * bandHeight, area.width, bandHeight);
  g.lineStyle(3, OUTLINE, 1).strokeRect(left, top, area.width, area.height);
  return g;
}

// 낚싯대: (x, y)가 손잡이 끝. 낚싯줄이 나가는 끝은 tip
export function createRod(scene, x, y, tip) {
  const length = Phaser.Math.Distance.Between(x, y, tip.x, tip.y);
  const angle = Phaser.Math.Angle.Between(x, y, tip.x, tip.y);
  // 손잡이 끝이 (x, y), 위쪽이 낚싯대 끝을 향하도록 세운다
  const rod = scene.add.container(x, y).setRotation(angle + Math.PI / 2);
  const image = addImage(scene, 'fishing_rod', 0, 0, 40, length, 0.5, 1);
  if (image) return rod.add(image);
  const g = scene.add.graphics();
  g.fillStyle(0x8a5a33, 1).fillRect(-4, -length, 8, length);
  g.fillStyle(0x3b3b3b, 1).fillRect(-7, -22, 14, 22); // 손잡이
  g.fillStyle(0xbfc9d3, 1).fillCircle(8, -34, 9); // 릴
  g.lineStyle(2, OUTLINE, 1).strokeCircle(8, -34, 9);
  return rod.add(g);
}

// 찌. bobber.setState('float' | 'nibble' | 'bite')
export function createBobber(scene) {
  const bobber = scene.add.container(0, 0);
  const body = createPiece(scene, 0, 0, 'fishing_bobber', BOBBER, BOBBER, (g) => {
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, BOBBER / 2);
    g.fillStyle(0xe8505b, 1).slice(0, 0, BOBBER / 2, Math.PI, 0, false).fillPath();
    g.lineStyle(2, OUTLINE, 1).strokeCircle(0, 0, BOBBER / 2);
  });
  const ripple = scene.add.graphics();
  const mark = addText(scene, 0, -44, '!', 'title').setColor('#e8505b').setVisible(false);
  bobber.add([ripple, body, mark]);
  bobber.setState = (state) => {
    ripple.clear();
    body.setY(state === 'bite' ? 10 : 0).setAlpha(state === 'bite' ? 0.6 : 1); // 진짜 입질: 쑥 가라앉는다
    mark.setVisible(state === 'bite');
    if (state !== 'float') ripple.lineStyle(2, 0xffffff, 0.8).strokeEllipse(0, 8, state === 'bite' ? 70 : 46, state === 'bite' ? 22 : 14);
  };
  bobber.setState('float');
  return bobber;
}

// 잡은 물고기 (크기는 fish.length)
export function createFish(scene, x, y, fishId) {
  const { length, color } = getFish(fishId);
  const height = length * 0.45;
  return createPiece(scene, x, y, `fishing_fish_${fishId}`, length, height, (g) => {
    const bodyWidth = length * 0.75;
    const cx = -length / 2 + bodyWidth / 2;
    g.fillStyle(color, 1).fillTriangle(length / 2, -height / 2, length / 2, height / 2, cx + bodyWidth / 2 - 6, 0); // 꼬리
    g.lineStyle(2, OUTLINE, 1).strokeTriangle(length / 2, -height / 2, length / 2, height / 2, cx + bodyWidth / 2 - 6, 0);
    g.fillStyle(color, 1).fillEllipse(cx, 0, bodyWidth, height);
    g.lineStyle(3, OUTLINE, 1).strokeEllipse(cx, 0, bodyWidth, height);
    g.fillStyle(0x3b2a20, 1).fillCircle(cx - bodyWidth * 0.3, -height * 0.1, Math.max(3, length / 30)); // 눈
  });
}

// 누르고 있는 동안 당기는 버튼. 누르면 onDown, 손을 떼거나 버튼 밖으로 나가면 onUp
export function createHoldButton(scene, x, y, width, height, label, { onDown, onUp }) {
  const button = scene.add.container(x, y);
  const bg = scene.add.graphics();
  const draw = (color) => {
    bg.clear();
    bg.fillStyle(color, 1).fillRoundedRect(-width / 2, -height / 2, width, height, 20);
    bg.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-width / 2, -height / 2, width, height, 20);
  };
  draw(COLORS.pink);
  button.add([bg, addText(scene, 0, 0, label, 'body')]);
  button.setSize(width, height).setInteractive({ useHandCursor: true });
  button.setPressed = (down) => draw(down ? darken(COLORS.pink) : COLORS.pink);
  button.on('pointerdown', onDown);
  ['pointerup', 'pointerout', 'pointerupoutside'].forEach((event) => button.on(event, onUp));
  return button;
}
