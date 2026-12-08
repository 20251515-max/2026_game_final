// 의상을 입히는 자리와 크기 (동물 종·성장 단계별). 그림을 바꾸면 이 파일의 숫자만 고친다.
//
// 좌표: 동물 그리기 안쪽 좌표(크기 1일 때). 가로 0이 가운데, 세로 0이 도형 동물의 몸 가운데, 아래로 갈수록 +.
//   동물 그림(정사각형, 지금은 768×768)은 가로 −160~160, 세로 −224~96에 놓인다.
//   그림 px로 잰 위치는 x = px × 320/W − 160, y = py × 320/W − 224 로 바꾼다 (W: 그림 한 변 px).
//   성장 단계 크기(STAGE_SCALE)는 게임이 따로 곱하므로 여기서는 그림 안의 위치만 맞춘다.
// 자리(slot)
//   neck: 목 가운데 (리본 가운데가 놓인다)
//   head: 머리 꼭대기 (모자 챙의 아래쪽 가운데가 놓인다)
//   body: 어깨 가운데 (망토 깃의 가운데가 놓인다)
// scale: 의상 기본 크기에 곱하는 값 (머리·몸이 클수록 크게)

// 의상마다 입는 자리와 그림 크기. 그림(outfit_{id}.png)은 의상만 그린 투명 그림이다.
// image: 몸 앞에 그리는 그림, backImage: 몸 뒤에 그리는 그림(outfit_{id}_back.png, 망토처럼 몸 뒤로 가는 부분)
//   width·height: scale 1일 때 보이는 크기, originX·originY: 그림에서 자리(slot)에 맞출 점(0~1)
export const OUTFIT_PARTS = {
  ribbon: { slot: 'neck', image: { width: 72, height: 72, originX: 0.5, originY: 0.5 } },
  hat: { slot: 'head', image: { width: 130, height: 130, originX: 0.5, originY: 0.9 } },
  cape: {
    slot: 'body',
    image: { width: 110, height: 55, originX: 0.5, originY: 0.3 },
    backImage: { width: 240, height: 120, originX: 0.5, originY: 0 },
  },
};

// 그림 동물의 자리 (종 → 단계 → 자리). 동물 그림을 바꾸면 여기를 다시 잰다.
export const OUTFIT_FIT = {
  rabbit: {
    1: { neck: { x: 16, y: -30, scale: 0.9 }, head: { x: 16, y: -124, scale: 1.0 }, body: { x: 16, y: -26, scale: 0.9 } },
    2: { neck: { x: 5, y: -40, scale: 0.95 }, head: { x: 5, y: -116, scale: 1.1 }, body: { x: 5, y: -36, scale: 0.95 } },
    3: { neck: { x: 20, y: -62, scale: 1.0 }, head: { x: 20, y: -118, scale: 1.15 }, body: { x: 20, y: -58, scale: 1.0 } },
  },
  dog: {
    1: { neck: { x: 0, y: -25, scale: 0.95 }, head: { x: 0, y: -176, scale: 1.05 }, body: { x: 0, y: -21, scale: 0.95 } },
    2: { neck: { x: 0, y: -52, scale: 1.0 }, head: { x: 0, y: -180, scale: 1.1 }, body: { x: 0, y: -48, scale: 1.0 } },
    3: { neck: { x: 5, y: -72, scale: 1.0 }, head: { x: 5, y: -182, scale: 1.1 }, body: { x: 5, y: -68, scale: 1.0 } },
  },
  penguin: {
    1: { neck: { x: 0, y: -42, scale: 1.0 }, head: { x: 0, y: -182, scale: 1.15 }, body: { x: 0, y: -38, scale: 1.05 } },
    2: { neck: { x: 0, y: -48, scale: 1.05 }, head: { x: 0, y: -184, scale: 1.2 }, body: { x: 0, y: -44, scale: 1.1 } },
    3: { neck: { x: 20, y: -55, scale: 1.05 }, head: { x: 20, y: -180, scale: 1.2 }, body: { x: 20, y: -51, scale: 1.1 } },
  },
  cat: {
    1: { neck: { x: 5, y: -45, scale: 0.95 }, head: { x: 5, y: -170, scale: 1.1 }, body: { x: 5, y: -41, scale: 0.95 } },
    2: { neck: { x: 5, y: -52, scale: 1.0 }, head: { x: 5, y: -170, scale: 1.15 }, body: { x: 5, y: -48, scale: 1.0 } },
    3: { neck: { x: 10, y: -75, scale: 1.0 }, head: { x: 10, y: -170, scale: 1.2 }, body: { x: 10, y: -71, scale: 1.0 } },
  },
  bear: {
    1: { neck: { x: 0, y: -40, scale: 1.0 }, head: { x: 0, y: -180, scale: 1.15 }, body: { x: 0, y: -36, scale: 1.05 } },
    2: { neck: { x: 0, y: -45, scale: 1.05 }, head: { x: 0, y: -178, scale: 1.2 }, body: { x: 0, y: -41, scale: 1.1 } },
    3: { neck: { x: 0, y: -65, scale: 1.05 }, head: { x: 0, y: -174, scale: 1.2 }, body: { x: 0, y: -61, scale: 1.1 } },
  },
  fox: {
    1: { neck: { x: 12, y: -40, scale: 0.95 }, head: { x: 12, y: -148, scale: 1.1 }, body: { x: 12, y: -36, scale: 0.95 } },
    2: { neck: { x: 20, y: -48, scale: 1.0 }, head: { x: 20, y: -150, scale: 1.15 }, body: { x: 20, y: -44, scale: 1.0 } },
    3: { neck: { x: 15, y: -72, scale: 1.0 }, head: { x: 15, y: -150, scale: 1.2 }, body: { x: 15, y: -68, scale: 1.05 } },
  },
};

// 위 표에 없는 종·단계의 그림 동물에 쓰는 자리 (새 동물을 넣을 때 먼저 이 값으로 보이고, 재서 표에 더한다)
export const DEFAULT_IMAGE_FIT = { neck: { x: 0, y: 0, scale: 1 }, head: { x: 0, y: -140, scale: 1.1 }, body: { x: 0, y: -2, scale: 1 } };

// 그림이 없어 도형(원 하나)으로 그린 동물의 자리 (모든 종·단계 같음)
export const SHAPE_FIT = { neck: { x: 0, y: 62, scale: 0.9 }, head: { x: 0, y: -64, scale: 1 }, body: { x: 0, y: 48, scale: 0.7 } };

export function getOutfitFit(speciesId, stage, isImage) {
  if (!isImage) return SHAPE_FIT;
  return OUTFIT_FIT[speciesId]?.[stage] ?? DEFAULT_IMAGE_FIT;
}
