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
