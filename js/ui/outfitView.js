// 동물이 입은 의상을 도형으로 그린다. 좌표는 동물 몸 가운데(0, 0), 몸 반지름 80 기준.
// 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// back: 몸 뒤에 그릴 부분(망토), front: 몸 앞에 그릴 부분(리본, 모자)
const OUTLINE = 0x795b46;

const OUTFITS = {
  ribbon: {
    front(g) {
      g.fillStyle(0xf5afbd, 1).fillTriangle(48, -62, 20, -80, 20, -44).fillTriangle(48, -62, 76, -80, 76, -44);
      g.lineStyle(3, OUTLINE, 1).strokeTriangle(48, -62, 20, -80, 20, -44).strokeTriangle(48, -62, 76, -80, 76, -44);
      g.fillStyle(0xf5afbd, 1).fillCircle(48, -62, 9);
      g.strokeCircle(48, -62, 9);
    },
  },
  hat: {
    front(g) {
      g.fillStyle(0x7fb8e0, 1).fillRoundedRect(-30, -122, 60, 52, 10).fillEllipse(0, -72, 116, 24);
      g.lineStyle(3, OUTLINE, 1).strokeEllipse(0, -72, 116, 24).strokeRoundedRect(-30, -122, 60, 52, 10);
      g.fillStyle(0xfff2d8, 1).fillRect(-30, -92, 60, 10);
    },
  },
  cape: {
    back(g) {
      const shape = [{ x: -50, y: -30 }, { x: 50, y: -30 }, { x: 100, y: 80 }, { x: -100, y: 80 }];
      g.fillStyle(0xe8505b, 1).fillPoints(shape, true);
      g.lineStyle(3, OUTLINE, 1).strokePoints(shape, true);
    },
    front(g) {
      g.fillStyle(0xf6b53d, 1).fillCircle(0, 66, 9);
      g.lineStyle(2, OUTLINE, 1).strokeCircle(0, 66, 9);
    },
  },
};

export function drawOutfit(back, front, outfitId) {
  back.clear();
  front.clear();
  const outfit = OUTFITS[outfitId];
  if (!outfit) return;
  if (outfit.back) outfit.back(back);
  if (outfit.front) outfit.front(front);
}
