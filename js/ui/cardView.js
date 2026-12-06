import { COLORS } from './theme.js';
import { createPiece } from './assetImage.js';
import { createAnimal } from './animalView.js';
import { drawItemIcon } from './itemView.js';

// 짝꿍 카드 한 장. 뒷면은 그림(assets/images/minigames/cards/card_back.png)이 있으면 그림, 없으면 도형.
// 앞면 그림은 기존 동물·아이템 그림을 그대로 쓴다.
// card.flip(open, onDone): 가로로 접혔다 펴지며 뒤집힌다. card.setMatched(): 짝을 찾은 카드 표시
export const CARD = { width: 110, height: 132 };
const FLIP_MS = 140; // 반쪽(접히기·펴지기) 시간

export function createCard(scene, x, y, picture) {
  const card = scene.add.container(x, y).setSize(CARD.width, CARD.height);
  const { width: w, height: h } = CARD;

  const back = createPiece(scene, 0, 0, 'card_back', w, h, (g) => {
    g.fillStyle(COLORS.pink, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(3, COLORS.brown, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
    g.lineStyle(2, 0xffffff, 0.8).strokeRoundedRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 10);
    g.fillStyle(0xffffff, 0.9).fillCircle(0, 0, 14);
  });

  const front = scene.add.container(0, 0);
  const frontBg = scene.add.graphics();
  const drawFront = (border) => {
    frontBg.clear();
    frontBg.fillStyle(COLORS.cream, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    frontBg.lineStyle(border === 'matched' ? 5 : 3, border === 'matched' ? COLORS.green : COLORS.brown, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
  };
  drawFront(null);
  const art = picture.type === 'animal'
    ? createAnimal(scene, 0, 0, picture.id, { scale: 0.26 })
    : drawItemIcon(scene, 0, 0, picture.id);
  if (picture.type === 'item') art.setScale(art.scaleX * 0.85, art.scaleY * 0.85); // 그림은 이미 90px로 맞춰져 있으니 배율에 곱한다
  front.add([frontBg, art]);
  card.add([back, front]);
  // 동물 그림은 기준점이 발 아래라서, 실제 가운데를 카드 가운데에 맞춘다 (아이템 아이콘은 이미 가운데 기준)
  if (picture.type === 'animal') {
    const bounds = art.getBounds();
    art.x -= bounds.centerX - x;
    art.y -= bounds.centerY - y;
  }
  front.setVisible(false);

  card.picture = picture;
  card.isOpen = false;
  card.flip = (open, onDone) => {
    card.isOpen = open;
    scene.tweens.add({
      targets: card, scaleX: 0, duration: FLIP_MS, ease: 'Quad.easeIn',
      onComplete: () => {
        back.setVisible(!open);
        front.setVisible(open);
        scene.tweens.add({ targets: card, scaleX: 1, duration: FLIP_MS, ease: 'Quad.easeOut', onComplete: onDone });
      },
    });
  };
  card.setMatched = () => drawFront('matched');
  return card;
}
