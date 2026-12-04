// 끌어서 놓기 (마우스와 터치 모두). 물체는 컨테이너 안이 아닌 장면에 바로 놓여 있어야 한다.
// canDrag(): 지금 끌 수 있는지 (게임이 멈췄거나 반응을 보여 주는 중이면 false)
// onDrag(x, y, dx, dy): 끄는 동안 매번 (dx, dy는 직전 위치에서 움직인 거리)
// onDrop(x, y): 놓았을 때. true를 돌려주면 그 자리에 두고, 아니면 처음 자리로 돌아간다.
// lockY: true면 가로로만 움직인다
export function makeDraggable(obj, { canDrag = () => true, onDrag = null, onDrop = null, lockY = false } = {}) {
  obj.setInteractive({ draggable: true, useHandCursor: true });
  let home = null;
  let depth = 0;

  obj.on('dragstart', () => {
    if (!canDrag()) return;
    home = { x: obj.x, y: obj.y };
    depth = obj.depth;
    obj.setDepth(100); // 끄는 동안 다른 물체 위로
  });
  obj.on('drag', (pointer, dragX, dragY) => {
    if (!home) return;
    const x = dragX;
    const y = lockY ? obj.y : dragY;
    const dx = x - obj.x;
    const dy = y - obj.y;
    obj.setPosition(x, y);
    if (onDrag) onDrag(x, y, dx, dy);
  });
  obj.on('dragend', () => {
    if (!home || !obj.active) return;
    const kept = onDrop ? onDrop(obj.x, obj.y) : false;
    if (obj.active) {
      obj.setDepth(depth);
      if (!kept) obj.setPosition(home.x, home.y);
    }
    home = null;
  });
  return obj;
}
