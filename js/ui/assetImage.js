// "그림이 있으면 그림, 없으면 도형"을 위한 공통 도우미. 그리기 파일(ui/*View.js)에서만 쓴다.
// 그림은 BootScene(또는 각 장면)이 불러 두고, 여기서는 불러진 그림이 있는지만 본다.

export function hasImage(scene, key) {
  return scene.textures.exists(key);
}

// 그림이 있으면 (x, y)에 지정한 크기로 놓은 이미지를, 없으면 null을 돌려준다.
// origin: 이미지에서 (x, y)에 맞출 점 (기본은 가운데)
export function addImage(scene, key, x, y, width, height, originX = 0.5, originY = 0.5) {
  if (!hasImage(scene, key)) return null;
  const image = scene.add.image(x, y, key).setOrigin(originX, originY);
  const source = scene.textures.get(key).getSourceImage();
  // 투명 스프라이트를 직사각형 슬롯에 억지로 늘리면 동물·도구가 찌그러진다.
  // 배경도 비율이 맞는 슬롯만 쓰므로 같은 규칙으로 선명하게 축소·확대한다.
  const scale = Math.min(width / source.width, height / source.height);
  image.setScale(scale);
  return image;
}

// 그림 또는 도형 한 장을 담은 컨테이너 ((x, y)가 가운데). 그림이 없으면 drawShape(graphics)로 그린다.
// 컨테이너 크기(setSize)는 끌기 판정 범위로도 쓴다. tint: 그림에 곱할 색, flipX: 좌우 뒤집기
export function createPiece(scene, x, y, key, width, height, drawShape, { tint = null, flipX = false } = {}) {
  const container = scene.add.container(x, y).setSize(width, height);
  // 그림과 도형 모두 바닥에 자연스럽게 붙도록 은은한 접지 그림자를 공통으로 둔다.
  const shadow = scene.add.ellipse(0, height * 0.34, width * 0.36, Math.max(10, height * 0.12), 0x4c2c1c, 0.16);
  container.add(shadow);
  const image = addImage(scene, key, 0, 0, width, height);
  if (image) {
    if (tint !== null) image.setTint(tint);
    image.setFlipX(flipX);
    container.add(image);
  } else {
    const g = scene.add.graphics();
    drawShape(g);
    container.add(g);
  }
  return container;
}
