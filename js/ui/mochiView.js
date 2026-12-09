import { DOUGHS, FRUITS, TOPPINGS } from '../data/mochiData.js';
import { COLORS } from './theme.js';
import { hasImage, addImage } from './assetImage.js';

// 모찌를 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// recipe: { dough, fruit, topping } — 고르지 않은 재료는 null
// 재료 그림은 재료만 잘라 낸 그림이라 겹칠 자리와 크기를 재료마다 정한다 (도형 모찌와 같은 자리).
// 접시 → 반죽 → 과일 → 토핑 순서로 겹치고, 각 그림은 비율을 지킨 채 칸(width × height) 안에 맞춘다.
const LAYER_SLOTS = {
  plate: { y: 58, width: 250, height: 90 }, // 도형 접시: 가운데 y 62, 240 × 44
  dough: { y: 8, width: 196, height: 136 }, // 도형 반죽: 가운데 y 10, 180 × 130
  fruit: { y: -46, width: 96, height: 92 }, // 반죽 꼭대기에 올린 과일 (도형 과일 가운데 y -42)
  topping: { y: -6, width: 176, height: 92 }, // 반죽과 과일 위에 뿌린 토핑
};

// 모찌 하나. container.setRecipe(recipe)로 바꾼다.
// 이번 조합에 필요한 재료 그림이 모두 있으면 그림을 겹치고, 하나라도 없으면 도형으로 그린다.
export function createMochiView(scene, x, y) {
  const container = scene.add.container(x, y);
  container.setRecipe = (recipe) => {
    container.removeAll(true);
    const keys = layerKeys(recipe);
    if (keys.every((key) => hasImage(scene, key))) {
      keys.forEach((key) => {
        const slot = LAYER_SLOTS[key.split('_')[1]];
        container.add(addImage(scene, key, 0, slot.y, slot.width, slot.height));
      });
      return;
    }
    const shape = scene.add.graphics();
    drawMochi(shape, recipe);
    container.add(shape);
  };
  return container;
}

// 이번 조합에서 겹칠 그림 이름. 반죽을 고르기 전에는 접시만, 토핑 없음은 그림 없음.
function layerKeys(recipe) {
  const keys = ['mochi_plate'];
  if (recipe.dough) keys.push(`mochi_dough_${recipe.dough}`);
  if (recipe.dough && recipe.fruit) keys.push(`mochi_fruit_${recipe.fruit}`);
  if (recipe.dough && recipe.topping && recipe.topping !== 'none') keys.push(`mochi_topping_${recipe.topping}`);
  return keys;
}

// 도형 모찌
function drawMochi(g, recipe) {
  g.clear();
  const dough = DOUGHS.find((d) => d.id === recipe.dough);
  const fruit = FRUITS.find((f) => f.id === recipe.fruit);
  const topping = TOPPINGS.find((t) => t.id === recipe.topping);

  // 접시
  g.fillStyle(0xffffff, 1);
  g.fillEllipse(0, 62, 240, 44);
  g.lineStyle(3, COLORS.brown, 0.6);
  g.strokeEllipse(0, 62, 240, 44);

  if (!dough) {
    // 아직 반죽을 고르지 않음: 점선 같은 빈 자리
    g.lineStyle(3, COLORS.brown, 0.4);
    g.strokeEllipse(0, 10, 180, 130);
    return;
  }

  // 반죽
  g.fillStyle(dough.color, 1);
  g.fillEllipse(0, 10, 180, 130);
  g.lineStyle(4, COLORS.brown, 1);
  g.strokeEllipse(0, 10, 180, 130);

  // 과일
  if (fruit) drawFruitShape(g, fruit.id);

  // 토핑
  if (topping && topping.id === 'chocolate') {
    g.lineStyle(6, topping.color, 1);
    g.beginPath();
    g.moveTo(-70, 0);
    for (let i = 1; i <= 7; i++) {
      g.lineTo(-70 + i * 20, i % 2 === 0 ? 0 : 16);
    }
    g.strokePath();
  } else if (topping && topping.id === 'sugar') {
    g.fillStyle(topping.color, 1);
    g.lineStyle(1, COLORS.brown, 0.5);
    const dots = [[-50, -10], [-25, 20], [5, -5], [30, 25], [55, 0], [-5, 40], [40, -25], [-45, 35]];
    dots.forEach(([x, y]) => {
      g.fillCircle(x, y, 5);
      g.strokeCircle(x, y, 5);
    });
  }
}

// 과일 도형 (반죽 위 (0, -42) 근처에 놓인다). 색과 모양을 함께 다르게 한다. 주방 도구 그리기(mochiKitchenView.js)도 쓴다.
export function drawFruitShape(g, fruitId) {
  const fruit = FRUITS.find((f) => f.id === fruitId);
  g.fillStyle(fruit.color, 1);
  if (fruitId === 'strawberry') {
    g.fillTriangle(-20, -52, 20, -52, 0, -18);
    g.fillCircle(-10, -52, 10);
    g.fillCircle(10, -52, 10);
    g.fillStyle(0x6aa84f, 1);
    g.fillTriangle(-12, -64, 12, -64, 0, -54);
  } else if (fruitId === 'mango') {
    g.fillEllipse(0, -42, 54, 34);
  } else if (fruitId === 'peach') {
    // 동그란 복숭아와 잎
    g.fillCircle(0, -44, 21);
    g.lineStyle(2, 0xe98b7d, 1).lineBetween(0, -62, 4, -30);
    g.fillStyle(0x6aa84f, 1).fillEllipse(14, -66, 18, 9);
  } else if (fruitId === 'melon') {
    // 반달 모양 멜론 조각: 초록 껍질 위에 주황 과육
    g.fillStyle(0x8cc26a, 1).slice(0, -26, 32, Math.PI, 0, false).fillPath();
    g.fillStyle(fruit.color, 1).slice(0, -26, 26, Math.PI, 0, false).fillPath();
  } else {
    g.fillCircle(-14, -38, 12);
    g.fillCircle(14, -38, 12);
    g.fillCircle(0, -56, 12);
  }
}
