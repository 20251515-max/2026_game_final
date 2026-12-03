import { DOUGHS, FRUITS, TOPPINGS } from '../data/mochiData.js';
import { COLORS } from './theme.js';

// 모찌를 도형으로 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// recipe: { dough, fruit, topping } — 고르지 않은 재료는 null
export function drawMochi(g, recipe) {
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

  // 과일: 색과 모양을 함께 다르게
  if (fruit) {
    g.fillStyle(fruit.color, 1);
    if (fruit.id === 'strawberry') {
      g.fillTriangle(-20, -52, 20, -52, 0, -18);
      g.fillCircle(-10, -52, 10);
      g.fillCircle(10, -52, 10);
      g.fillStyle(0x6aa84f, 1);
      g.fillTriangle(-12, -64, 12, -64, 0, -54);
    } else if (fruit.id === 'mango') {
      g.fillEllipse(0, -42, 54, 34);
    } else {
      g.fillCircle(-14, -38, 12);
      g.fillCircle(14, -38, 12);
      g.fillCircle(0, -56, 12);
    }
  }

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
