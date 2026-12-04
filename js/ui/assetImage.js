// "그림이 있으면 그림, 없으면 도형"을 위한 공통 도우미. 그리기 파일(ui/*View.js)에서만 쓴다.
// 그림은 BootScene(또는 각 장면)이 불러 두고, 여기서는 불러진 그림이 있는지만 본다.

export function hasImage(scene, key) {
  return scene.textures.exists(key);
}

// 그림이 있으면 (x, y)에 지정한 크기로 놓은 이미지를, 없으면 null을 돌려준다.
// origin: 이미지에서 (x, y)에 맞출 점 (기본은 가운데)
export function addImage(scene, key, x, y, width, height, originX = 0.5, originY = 0.5) {
  if (!hasImage(scene, key)) return null;
  return scene.add.image(x, y, key).setOrigin(originX, originY).setDisplaySize(width, height);
}

// 그림 또는 도형 한 장을 담은 컨테이너 ((x, y)가 가운데). 그림이 없으면 drawShape(graphics)로 그린다.
// 컨테이너 크기(setSize)는 끌기 판정 범위로도 쓴다. tint: 그림에 곱할 색, flipX: 좌우 뒤집기
export function createPiece(scene, x, y, key, width, height, drawShape, { tint = null, flipX = false } = {}) {
  const container = scene.add.container(x, y).setSize(width, height);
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
