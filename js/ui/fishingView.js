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
  // 그림이 없을 때: 깊이 구역 띠는 그대로 두고, 돌 테두리·물결·연잎으로 연못처럼 꾸민다 (판정 구역은 장면이 정한다)
  const g = scene.add.graphics();
  const bandHeight = area.height / bands;
  const radius = 28;
  g.fillStyle(0xe8dcc0, 1).fillRoundedRect(left - 8, top - 8, area.width + 16, area.height + 16, radius + 8); // 돌 테두리
  for (let i = 0; i < bands; i++) {
    const corner = { tl: i === 0 ? radius : 0, tr: i === 0 ? radius : 0, bl: i === bands - 1 ? radius : 0, br: i === bands - 1 ? radius : 0 };
    g.fillStyle(WATER[i], 1).fillRoundedRect(left, top + i * bandHeight, area.width, bandHeight, corner);
    // 물결: 띠마다 엇갈린 자리에 짧은 흰 곡선
    g.lineStyle(3, 0xffffff, 0.35);
    for (let k = 0; k < 5; k++) {
      const wx = left + 140 + k * 170 + (i % 2) * 80;
      const wy = top + i * bandHeight + bandHeight * (k % 2 ? 0.35 : 0.65);
      g.beginPath().arc(wx, wy, 16, Math.PI * 1.15, Math.PI * 1.85).strokePath();
      g.beginPath().arc(wx + 30, wy, 16, Math.PI * 1.15, Math.PI * 1.85).strokePath();
    }
  }
  // 연잎과 분홍 꽃 (깊은 곳 가운데·오른쪽 끝. 왼쪽 끝은 구역 이름 자리)
  [[left + area.width * 0.42, top + 34], [left + area.width - 70, top + 50], [left + area.width - 40, top + bandHeight + 30]].forEach(([lx, ly]) => {
    g.fillStyle(0x7cc35a, 1).slice(lx, ly, 26, 0.3, Math.PI * 2 - 0.3, false).fillPath();
    g.lineStyle(2, 0x4c8a3a, 1).slice(lx, ly, 26, 0.3, Math.PI * 2 - 0.3, false).strokePath();
    g.fillStyle(0xf5afbd, 1).fillCircle(lx - 6, ly - 4, 7);
  });
  g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(left, top, area.width, area.height, radius);
  return g;
}

// 낚싯대: (x, y)가 손잡이 끝. 낚싯줄이 나가는 끝은 tip
export function createRod(scene, x, y, tip) {
  const length = Phaser.Math.Distance.Between(x, y, tip.x, tip.y);
  const angle = Phaser.Math.Angle.Between(x, y, tip.x, tip.y);
  // 손잡이 끝이 (x, y), 위쪽이 낚싯대 끝을 향하도록 세운다
  if (scene.textures.exists('fishing_rod')) return createRodImage(scene, x, y, tip, length, angle);
  const rod = scene.add.container(x, y).setRotation(angle + Math.PI / 2);
  const g = scene.add.graphics();
  g.fillStyle(0x8a5a33, 1).fillRect(-4, -length, 8, length);
  g.fillStyle(0x3b3b3b, 1).fillRect(-7, -22, 14, 22); // 손잡이
  g.fillStyle(0xbfc9d3, 1).fillCircle(8, -34, 9); // 릴
  g.lineStyle(2, OUTLINE, 1).strokeCircle(8, -34, 9);
  return rod.add(g);
}

// 낚싯대 그림(fishing_rod.png): 왼쪽 아래 손잡이 끝에서 오른쪽 위 끝으로 휜 그림. 그림 속 두 점(비율)을
// 화면의 손잡이 끝과 낚싯대 끝에 맞춰 돌리고 키운다. 손잡이 쪽은 화면 아래로 조금 나가 물가에 놓인 것처럼 보인다.
const ROD_HANDLE = { x: 0.047, y: 0.9 };
const ROD_END = { x: 0.934, y: 0.094 };
const ROD_IMAGE_LENGTH = 1.6; // 그림 속 손잡이~끝 길이 = 화면의 손잡이~끝 길이 × 이 값 (끝은 그대로, 손잡이를 아래로 늘인다)

function createRodImage(scene, x, y, tip, length, angle) {
  const source = scene.textures.get('fishing_rod').getSourceImage();
  const dx = (ROD_END.x - ROD_HANDLE.x) * source.width;
  const dy = (ROD_END.y - ROD_HANDLE.y) * source.height;
  const scale = (length * ROD_IMAGE_LENGTH) / Math.hypot(dx, dy);
  // 낚싯대 끝(tip)을 기준점으로 두면 끝 자리는 그대로이고 손잡이 쪽만 길어진다
  return scene.add.image(tip.x, tip.y, 'fishing_rod').setOrigin(ROD_END.x, ROD_END.y).setScale(scale)
    .setRotation(angle - Math.atan2(dy, dx)); // 그림 속 손잡이→끝 방향을 화면의 손잡이→끝 방향으로
}

// 찌. bobber.setState('float' | 'nibble' | 'bite')
export function createBobber(scene) {
  const bobber = scene.add.container(0, 0);
  // 그림 찌는 세로로 긴 그림이라 칸을 넉넉히 준다 (도형 찌는 지름 BOBBER 그대로)
  const body = createPiece(scene, 0, 0, 'fishing_bobber', BOBBER * 1.6, BOBBER * 2, (g) => {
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
