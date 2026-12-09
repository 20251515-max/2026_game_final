import { getFlavor } from '../data/iceCreamData.js';
import { COLORS } from './theme.js';
import { addImage, createPiece, hasImage } from './assetImage.js';

// 아이스크림 가게의 통, 스쿱, 콘, 토핑을 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// 그림(assets/images/minigames/icecream/)이 있으면 그림, 없으면 도형.
const OUTLINE = COLORS.brown;

// 크기와 쌓는 자리 (아이스크림 안쪽 좌표: 0, 0이 콘 가운데)
export const CONE = { width: 84, height: 110 };
export const BALL = 84; // 스쿱 한 덩이 지름
const FIRST_BALL_Y = -CONE.height / 2 - 24; // 첫 스쿱 가운데
const BALL_STEP = 50; // 위로 쌓을 때마다 올라가는 높이
const TOPPING_SIZE = 56;
// 그림으로 쌓을 때: 스쿱은 콘 입구보다 조금 넓게, 첫 스쿱은 콘 입구에 묻히고 위 스쿱은 아래 스쿱 위쪽을 덮는다
const SCOOP_IMAGE = { width: 100, sink: 22, step: 0.56 }; // sink: 콘 윗변 아래로 내려오는 깊이, step: 스쿱 높이 중 한 층이 올라가는 비율

// 맛 통 (위에서 본 아이스크림이 담긴 통)
export function createTub(scene, x, y, flavorId) {
  const { color } = getFlavor(flavorId);
  return createPiece(scene, x, y, `icecream_tub_${flavorId}`, 120, 90, (g) => {
    g.fillStyle(0xdfe9f2, 1).fillRoundedRect(-58, -30, 116, 70, 12);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-58, -30, 116, 70, 12);
    g.fillStyle(color, 1).fillEllipse(0, -14, 104, 40);
    g.lineStyle(2, OUTLINE, 0.6).strokeEllipse(0, -14, 104, 40);
  });
}

// 스쿱 한 덩이
export function createScoopBall(scene, x, y, flavorId) {
  const { color } = getFlavor(flavorId);
  return createPiece(scene, x, y, `icecream_scoop_${flavorId}`, BALL, BALL, (g) => {
    g.fillStyle(color, 1).fillCircle(0, 0, BALL / 2);
    g.fillStyle(color, 1).fillEllipse(-24, 26, 26, 18).fillEllipse(0, 32, 30, 18).fillEllipse(24, 26, 26, 18); // 물결 아래 끝
    g.lineStyle(3, OUTLINE, 1).strokeCircle(0, 0, BALL / 2);
    g.fillStyle(0xffffff, 0.5).fillEllipse(-14, -16, 18, 10); // 윤기
  });
}

// 아이스크림 스쿱 도구. tool.setFlavor(id|null): 떠 낸 아이스크림을 보여 준다
export function createScoopTool(scene, x, y) {
  const tool = createPiece(scene, x, y, 'icecream_tool_scoop', 70, 150, (g) => {
    g.fillStyle(0xbfc9d3, 1).fillRoundedRect(-10, 0, 20, 72, 8); // 손잡이
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-10, 0, 20, 72, 8);
    g.fillStyle(0xdfe6ee, 1).slice(0, -30, 30, 0, Math.PI, false).fillPath(); // 오목한 머리
    g.lineStyle(3, OUTLINE, 1).slice(0, -30, 30, 0, Math.PI, false).strokePath();
  }, { angle: 90 }); // 그림은 머리가 왼쪽인 가로 그림이라 세워서 머리가 위로 오게
  let ball = null;
  tool.flavor = null;
  tool.setFlavor = (flavorId) => {
    if (ball) ball.destroy();
    ball = null;
    tool.flavor = flavorId;
    if (flavorId) {
      ball = createScoopBall(scene, 0, -38, flavorId).setScale(0.7);
      tool.add(ball);
    }
  };
  return tool;
}

// 선반의 토핑 (체리, 스프링클 통)
export function createToppingItem(scene, x, y, toppingId) {
  return createPiece(scene, x, y, `icecream_item_${toppingId}`, 90, 90, (g) => {
    if (toppingId === 'cherry') {
      drawCherry(g, 0, 10, 1.3);
      return;
    }
    g.fillStyle(0xffffff, 1).fillRoundedRect(-32, -36, 64, 76, 12);
    g.lineStyle(3, OUTLINE, 1).strokeRoundedRect(-32, -36, 64, 76, 12);
    drawSprinkles(g, 0, 4, 1);
  });
}

function drawCherry(g, x, y, s) {
  g.lineStyle(3 * s, 0x4c8a3a, 1).lineBetween(x, y - 10 * s, x + 8 * s, y - 28 * s);
  g.fillStyle(0xd7263d, 1).fillCircle(x, y, 12 * s);
  g.lineStyle(2, OUTLINE, 0.7).strokeCircle(x, y, 12 * s);
  g.fillStyle(0xffffff, 0.6).fillCircle(x - 4 * s, y - 4 * s, 3 * s);
}

function drawSprinkles(g, x, y, s) {
  const colors = [0xe8505b, 0x5aa9d6, 0xf6c94a, 0x6bb64a, 0xb48ae0];
  [[-18, -10], [12, -14], [-4, 4], [20, 8], [-20, 14], [6, 20], [-8, -22], [16, -2]].forEach(([dx, dy], i) => {
    g.fillStyle(colors[i % colors.length], 1).fillRoundedRect(x + dx * s - 5 * s, y + dy * s - 2 * s, 10 * s, 4 * s, 2 * s);
  });
}

// 콘 + 쌓은 스쿱 + 토핑. ice.setRecipe({ scoops: [아래부터 맛 id], topping })
export function createIceCream(scene, x, y) {
  const container = scene.add.container(x, y);
  container.setRecipe = ({ scoops = [], topping = null }) => {
    container.removeAll(true);
    container.add(createPiece(scene, 0, 0, 'icecream_cone', CONE.width, CONE.height, (g) => {
      g.fillStyle(0xe6b980, 1).fillTriangle(-CONE.width / 2, -CONE.height / 2, CONE.width / 2, -CONE.height / 2, 0, CONE.height / 2);
      g.lineStyle(3, OUTLINE, 1).strokeTriangle(-CONE.width / 2, -CONE.height / 2, CONE.width / 2, -CONE.height / 2, 0, CONE.height / 2);
      g.lineStyle(2, 0xc98a55, 1).lineBetween(-28, -40, 10, 20).lineBetween(28, -40, -10, 20).lineBetween(-10, -55, 18, -10).lineBetween(10, -55, -18, -10);
    }));
    const pictures = scoops.length > 0 && scoops.every((flavorId) => hasImage(scene, `icecream_scoop_${flavorId}`));
    let ty = scoops.length > 0 ? ballY(scoops.length - 1) - BALL / 2 + 4 : 0;
    if (pictures) {
      // 아래 끝(origin 1)을 기준으로 쌓아 콘과 스쿱, 스쿱과 스쿱이 떨어지지 않고 겹쳐 붙게 한다
      let bottom = -CONE.height / 2 + SCOOP_IMAGE.sink;
      scoops.forEach((flavorId) => {
        const image = addImage(scene, `icecream_scoop_${flavorId}`, 0, bottom, SCOOP_IMAGE.width, SCOOP_IMAGE.width, 0.5, 1);
        container.add(image);
        ty = bottom - image.displayHeight * 0.84;
        bottom -= image.displayHeight * SCOOP_IMAGE.step;
      });
    } else {
      scoops.forEach((flavorId, i) => container.add(createScoopBall(scene, 0, ballY(i), flavorId)));
    }
    if (topping && topping !== 'none' && scoops.length > 0) {
      const image = addImage(scene, `icecream_topping_${topping}`, 0, ty, TOPPING_SIZE, TOPPING_SIZE);
      if (image) {
        container.add(image);
      } else {
        const g = scene.add.graphics();
        if (topping === 'cherry') drawCherry(g, 0, ty - 4, 1);
        else drawSprinkles(g, 0, ty + 18, 1.1);
        container.add(g);
      }
    }
  };
  container.setRecipe({});
  return container;
}

// i번째(아래부터 0) 스쿱의 가운데 높이
export function ballY(i) {
  return FIRST_BALL_Y - i * BALL_STEP;
}
