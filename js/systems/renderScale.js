import { CONFIG } from '../config/gameConfig.js';

// 모든 장면의 기본 카메라를 renderScale배로 확대한다.
// 캔버스는 (1280×720) × renderScale 크기이고, 장면 코드는 지금처럼 1280×720 좌표로 그린다.
// 장면이 시작(다시 시작 포함)될 때마다 카메라를 새로 맞춘다.
export class RenderScalePlugin extends Phaser.Plugins.ScenePlugin {
  boot() {
    this.systems.events.on(Phaser.Scenes.Events.START, this.apply, this);
  }

  apply() {
    this.systems.cameras.main.setOrigin(0, 0).setZoom(CONFIG.renderScale);
  }
}

// 입력 칸 같은 DOM 요소를 (x, y)가 가운데가 되게 놓는다.
// Phaser는 DOM 요소를 기준점(origin) 둘레로 카메라 배율만큼 키우므로, 기준점이 가운데이면 확대한 만큼 자리가 어긋난다.
// 그래서 기준점을 왼쪽 위로 두고, 요소의 CSS 크기(width, height)만큼 직접 빼서 가운데를 맞춘다.
export function addCenteredDom(scene, x, y, element) {
  const width = parseFloat(element.style.width);
  const height = parseFloat(element.style.height);
  return scene.add.dom(x - width / 2, y - height / 2, element).setOrigin(0, 0);
}
