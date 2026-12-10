import { COLORS } from './theme.js';
import { createAnimal } from './animalView.js';

// 우리 집 상태 판 맨 위의 친구 얼굴 줄 (spec.md "여러 마리와 동물 도감" 고른 친구).
// 입양한 친구만 동그란 얼굴로 보여 주고, 누르면 그 친구를 고른다. 고른 친구는 분홍 테두리로 표시한다.
const FACE = { size: 48, gap: 62 }; // 동그라미 지름, 얼굴 사이 간격(가운데끼리)
const HEAD = { scale: 0.19, y: 27 }; // 동물 그림에서 머리만 동그라미 안에 오도록 줄이고 내린 값

// panel 안 (centerX, y)에 얼굴을 가운데 맞춰 놓는다. onPick(index)
export function addFriendFaces(scene, panel, centerX, y, animals, selected, onPick) {
  const left = centerX - ((animals.length - 1) * FACE.gap) / 2;
  animals.forEach((animal, index) => {
    const x = left + index * FACE.gap;
    const chosen = index === selected;
    const r = FACE.size / 2;
    const ring = scene.add.graphics();
    ring.fillStyle(chosen ? 0xffe3ec : COLORS.cream, 1).fillCircle(x, y, r);
    ring.lineStyle(chosen ? 5 : 3, chosen ? 0xf283a9 : COLORS.brown, 1).strokeCircle(x, y, r);

    // 동그라미 밖으로 나온 몸은 가린다 (판은 움직이지 않으므로 화면 좌표로 가림막을 만든다)
    const face = createAnimal(scene, x, y + HEAD.y, animal.species, { scale: HEAD.scale, stage: animal.stage });
    const shape = scene.make.graphics({ add: false }).fillStyle(0xffffff).fillCircle(panel.x + x, panel.y + y, r - 3);
    face.setMask(shape.createGeometryMask());
    face.once('destroy', () => shape.destroy());

    const zone = scene.add.zone(x, y, FACE.size + 6, FACE.size + 6).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => {
      if (index !== selected) onPick(index);
    });
    panel.add([ring, face, zone]);
  });
}
