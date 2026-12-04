import { OUTFIT_PARTS } from '../data/outfitFitData.js';
import { addImage } from './assetImage.js';

// 동물이 입은 의상을 그린다. 자리와 크기는 data/outfitFitData.js에서 정한다.
// 의상 그림(outfit_{id}, outfit_{id}_back)이 있으면 그림, 없으면 아래 도형으로 그린다.
// 도형 좌표는 입는 자리(slot)가 (0, 0)이고 크기 1 기준이다.
const OUTLINE = 0x795b46;

const SHAPES = {
  // 자리: 목 가운데 = 리본 매듭
  ribbon: {
    front(g) {
      g.fillStyle(0xf5afbd, 1).fillTriangle(0, 0, -28, -18, -28, 18).fillTriangle(0, 0, 28, -18, 28, 18);
      g.lineStyle(3, OUTLINE, 1).strokeTriangle(0, 0, -28, -18, -28, 18).strokeTriangle(0, 0, 28, -18, 28, 18);
      g.fillStyle(0xf5afbd, 1).fillCircle(0, 0, 9);
      g.strokeCircle(0, 0, 9);
    },
  },
  // 자리: 머리 꼭대기 = 모자 챙 아래쪽 가운데
  hat: {
    front(g) {
      g.fillStyle(0x7fb8e0, 1).fillRoundedRect(-30, -58, 60, 52, 10).fillEllipse(0, -8, 116, 24);
      g.lineStyle(3, OUTLINE, 1).strokeEllipse(0, -8, 116, 24).strokeRoundedRect(-30, -58, 60, 52, 10);
      g.fillStyle(0xfff2d8, 1).fillRect(-30, -28, 60, 10);
    },
  },
  // 자리: 어깨 가운데. 뒤: 몸 양옆으로 보이는 망토 자락, 앞: 어깨에 두른 깃과 단추
  cape: {
    back(g) {
      const shape = [{ x: -45, y: 0 }, { x: 45, y: 0 }, { x: 112, y: 52 }, { x: -112, y: 52 }]; // 어깨 양옆으로 퍼져 보이고 발보다 위에서 끝난다
      g.fillStyle(0xe8505b, 1).fillPoints(shape, true);
      g.lineStyle(3, OUTLINE, 1).strokePoints(shape, true);
    },
    front(g) {
      const collar = [{ x: -48, y: -4 }, { x: 48, y: -4 }, { x: 64, y: 30 }, { x: 0, y: 38 }, { x: -64, y: 30 }]; // 어깨를 덮는 짧은 망토
      g.fillStyle(0xe8505b, 1).fillPoints(collar, true);
      g.lineStyle(3, OUTLINE, 1).strokePoints(collar, true);
      g.fillStyle(0xf6b53d, 1).fillCircle(0, 8, 9);
      g.lineStyle(2, OUTLINE, 1).strokeCircle(0, 8, 9);
    },
  },
};

// back, front: 동물 몸 뒤·앞의 컨테이너. fit: 그 동물의 자리 (getOutfitFit)
export function drawOutfit(scene, back, front, outfitId, fit) {
  back.removeAll(true);
  front.removeAll(true);
  const parts = OUTFIT_PARTS[outfitId];
  if (!parts) return;
  const { x, y, scale } = fit[parts.slot];
  const shape = SHAPES[outfitId] ?? {};
  addPart(scene, front, `outfit_${outfitId}`, parts.image, shape.front, x, y, scale);
  addPart(scene, back, `outfit_${outfitId}_back`, parts.backImage, shape.back, x, y, scale);
}

function addPart(scene, layer, key, size, drawShape, x, y, scale) {
  const image = size && addImage(scene, key, x, y, size.width * scale, size.height * scale, size.originX, size.originY);
  if (image) {
    layer.add(image);
    return;
  }
  if (!drawShape) return;
  const g = scene.add.graphics({ x, y }).setScale(scale);
  drawShape(g);
  layer.add(g);
}
