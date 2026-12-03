import { COLORS } from './theme.js';

// 아이템 아이콘을 도형으로 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// shape: 그리는 방법, color/accent: 색
const OUTLINE = COLORS.brown;

const ITEM_STYLE = {
  carrot_cookie: { shape: 'cookie', color: 0xe3b877, accent: 0xf08a3c },
  apple: { shape: 'fruit', color: 0xe8505b, accent: 0x6aa84f },
  milk: { shape: 'carton', color: 0xffffff, accent: 0x7fb8e0 },
  strawberry: { shape: 'berry', color: 0xe8505b, accent: 0x6aa84f },
  mochi: { shape: 'dome', color: 0xf9c6d2, accent: 0xffffff },
  cake: { shape: 'cake', color: 0xfff5e6, accent: 0xf5afbd },
  sandwich: { shape: 'sandwich', color: 0xf1d29a, accent: 0x8cc66d },

  bubble_soap: { shape: 'soap', color: 0xd6eef9, accent: 0xffffff },
  strawberry_soap: { shape: 'soap', color: 0xf9c6d2, accent: 0xe8505b },
  rainbow_soap: { shape: 'soap', color: 0xfff2a8, accent: 0xb59ce0 },

  ball: { shape: 'ball', color: 0xf6b53d, accent: 0xffffff },
  doll: { shape: 'doll', color: 0xc9a27e, accent: 0xf5afbd },
  frisbee: { shape: 'frisbee', color: 0x7fb8e0, accent: 0xffffff },

  cushion: { shape: 'cushion', color: 0xf5afbd, accent: 0xf9d6de },
  small_table: { shape: 'table', color: 0xc49a6c, accent: 0xa77b4f },
  plant: { shape: 'plant', color: 0x8cc66d, accent: 0xd08a5a },
  bookshelf: { shape: 'shelf', color: 0xb98a5e, accent: 0x7fb8e0 },
  sofa: { shape: 'sofa', color: 0xa8d59d, accent: 0x86b87a },
  bed: { shape: 'bed', color: 0xb9e3f5, accent: 0xffffff },

  wall_basic: { shape: 'swatch', color: 0xfff2d8, pattern: 'none' },
  wall_stripe: { shape: 'swatch', color: 0xfff2d8, accent: 0xf5afbd, pattern: 'stripe' },
  wall_dot: { shape: 'swatch', color: 0xdff1f9, accent: 0xffffff, pattern: 'dot' },
  wall_star: { shape: 'swatch', color: 0xfdf6c8, accent: 0xf6b53d, pattern: 'star' },
  floor_basic: { shape: 'swatch', color: 0xe8c9a0, pattern: 'none' },
  floor_wood: { shape: 'swatch', color: 0xd1a574, accent: 0xb5885a, pattern: 'plank' },
  floor_check: { shape: 'swatch', color: 0xffffff, accent: 0xa8d59d, pattern: 'check' },
  floor_carpet: { shape: 'swatch', color: 0xf5afbd, accent: 0xfff2d8, pattern: 'border' },

  ribbon: { shape: 'ribbon', color: 0xf5afbd },
  hat: { shape: 'hat', color: 0x7fb8e0, accent: 0xfff2d8 },
  cape: { shape: 'cape', color: 0xe8505b, accent: 0xf6b53d },
};

// 아이템의 색·무늬 정보 (우리 집 벽지·바닥을 그릴 때도 같은 색을 쓴다)
export function getItemStyle(itemId) {
  return ITEM_STYLE[itemId];
}

const ICON_SIZE = 90;

// (x, y)를 가운데로 약 90×90 크기의 아이콘을 그린다.
// 그림이 있으면 그림: 아이템은 item_{id}, 벽지·바닥은 우리 집 그림(파일 이름 = id)의 왼쪽 끝을 정사각형으로 잘라 보여 준다.
export function drawItemIcon(scene, x, y, itemId) {
  const icon = scene.textures.exists(`item_${itemId}`)
    ? scene.add.image(x, y, `item_${itemId}`).setDisplaySize(ICON_SIZE, ICON_SIZE)
    : drawSwatchImage(scene, x, y, itemId);
  if (icon) return icon;

  const style = ITEM_STYLE[itemId];
  const g = scene.add.graphics({ x, y });
  DRAW[style.shape](g, style);
  return g;
}

// 벽지·바닥 아이콘: 우리 집 그림의 왼쪽 끝 정사각형 부분. 그림이 없으면 null
function drawSwatchImage(scene, x, y, itemId) {
  if (ITEM_STYLE[itemId].shape !== 'swatch' || !scene.textures.exists(itemId)) return null;
  const image = scene.add.image(x - ICON_SIZE / 2, y - ICON_SIZE / 2, itemId).setOrigin(0, 0);
  const side = image.height;
  return image.setCrop(0, 0, side, side).setScale(ICON_SIZE / side);
}

function outline(g, width = 3) {
  g.lineStyle(width, OUTLINE, 1);
}

const DRAW = {
  cookie(g, s) {
    g.fillStyle(s.color, 1).fillCircle(0, 0, 36);
    outline(g); g.strokeCircle(0, 0, 36);
    g.fillStyle(s.accent, 1).fillTriangle(-6, -14, 6, -14, 0, 14);
  },
  fruit(g, s) {
    g.fillStyle(s.color, 1).fillCircle(0, 6, 34);
    outline(g); g.strokeCircle(0, 6, 34);
    g.fillStyle(s.accent, 1).fillEllipse(12, -32, 22, 12);
  },
  carton(g, s) {
    g.fillStyle(s.color, 1).fillRect(-24, -20, 48, 60);
    g.fillTriangle(-24, -20, 24, -20, 0, -42);
    outline(g); g.strokeRect(-24, -20, 48, 60); g.strokeTriangle(-24, -20, 24, -20, 0, -42);
    g.fillStyle(s.accent, 1).fillRect(-24, 4, 48, 14);
  },
  berry(g, s) {
    g.fillStyle(s.color, 1).fillTriangle(-30, -18, 30, -18, 0, 38);
    g.fillCircle(-15, -18, 15).fillCircle(15, -18, 15);
    g.fillStyle(s.accent, 1).fillTriangle(-16, -36, 16, -36, 0, -24);
  },
  dome(g, s) {
    g.fillStyle(s.color, 1).fillEllipse(0, 8, 84, 64);
    outline(g); g.strokeEllipse(0, 8, 84, 64);
    g.fillStyle(s.accent, 0.8).fillEllipse(-14, -6, 20, 10);
  },
  cake(g, s) {
    g.fillStyle(s.color, 1).fillRect(-36, -14, 72, 50);
    outline(g); g.strokeRect(-36, -14, 72, 50);
    g.fillStyle(s.accent, 1).fillRect(-36, 4, 72, 10);
    g.fillStyle(0xe8505b, 1).fillCircle(0, -24, 10);
  },
  sandwich(g, s) {
    g.fillStyle(s.color, 1).fillTriangle(-40, 30, 40, 30, 0, -36);
    outline(g); g.strokeTriangle(-40, 30, 40, 30, 0, -36);
    g.lineStyle(6, s.accent, 1).lineBetween(-30, 16, 30, 16);
  },
  soap(g, s) {
    g.fillStyle(s.color, 1).fillRoundedRect(-36, -22, 72, 48, 16);
    outline(g); g.strokeRoundedRect(-36, -22, 72, 48, 16);
    g.fillStyle(s.accent, 1).fillCircle(-22, -30, 8).fillCircle(-6, -38, 6).fillCircle(20, -32, 7);
  },
  ball(g, s) {
    g.fillStyle(s.color, 1).fillCircle(0, 0, 36);
    outline(g); g.strokeCircle(0, 0, 36);
    g.lineStyle(5, s.accent, 1).lineBetween(-34, 0, 34, 0);
  },
  doll(g, s) {
    g.fillStyle(s.color, 1).fillCircle(-22, -26, 12).fillCircle(22, -26, 12).fillCircle(0, 0, 32);
    outline(g); g.strokeCircle(0, 0, 32);
    g.fillStyle(OUTLINE, 1).fillCircle(-10, -4, 4).fillCircle(10, -4, 4);
    g.fillStyle(s.accent, 1).fillEllipse(0, 12, 18, 10);
  },
  frisbee(g, s) {
    g.fillStyle(s.color, 1).fillEllipse(0, 0, 90, 40);
    outline(g); g.strokeEllipse(0, 0, 90, 40);
    g.lineStyle(3, s.accent, 1).strokeEllipse(0, 0, 50, 20);
  },
  cushion(g, s) {
    g.fillStyle(s.color, 1).fillEllipse(0, 8, 90, 50);
    outline(g); g.strokeEllipse(0, 8, 90, 50);
    g.fillStyle(s.accent, 1).fillCircle(0, 6, 6);
  },
  table(g, s) {
    g.fillStyle(s.accent, 1).fillRect(-30, -6, 10, 40).fillRect(20, -6, 10, 40);
    g.fillStyle(s.color, 1).fillRoundedRect(-42, -18, 84, 16, 6);
    outline(g); g.strokeRoundedRect(-42, -18, 84, 16, 6);
  },
  plant(g, s) {
    g.fillStyle(s.color, 1).fillCircle(-14, -20, 18).fillCircle(14, -20, 18).fillCircle(0, -34, 18);
    const pot = [{ x: -26, y: 0 }, { x: 26, y: 0 }, { x: 16, y: 38 }, { x: -16, y: 38 }];
    g.fillStyle(s.accent, 1).fillPoints(pot, true);
    outline(g); g.strokePoints(pot, true);
  },
  shelf(g, s) {
    g.fillStyle(s.color, 1).fillRect(-34, -42, 68, 84);
    outline(g); g.strokeRect(-34, -42, 68, 84);
    g.lineBetween(-34, -14, 34, -14).lineBetween(-34, 14, 34, 14);
    g.fillStyle(s.accent, 1).fillRect(-26, -36, 10, 20).fillRect(-12, -36, 10, 20).fillRect(6, -8, 10, 20);
  },
  sofa(g, s) {
    g.fillStyle(s.accent, 1).fillRoundedRect(-44, -26, 88, 34, 12);
    g.fillStyle(s.color, 1).fillRoundedRect(-44, 0, 88, 26, 10);
    g.fillRoundedRect(-48, -12, 16, 40, 8).fillRoundedRect(32, -12, 16, 40, 8);
    outline(g); g.strokeRoundedRect(-48, -26, 96, 54, 12);
  },
  bed(g, s) {
    g.fillStyle(0xc49a6c, 1).fillRect(-44, -30, 10, 64).fillRect(34, 0, 10, 34);
    g.fillStyle(s.color, 1).fillRoundedRect(-34, 0, 68, 24, 6);
    g.fillStyle(s.accent, 1).fillRoundedRect(-32, -8, 22, 12, 5);
    outline(g); g.strokeRoundedRect(-34, 0, 68, 24, 6);
  },
  swatch(g, s) {
    g.fillStyle(s.color, 1).fillRoundedRect(-40, -40, 80, 80, 10);
    if (s.pattern === 'stripe') {
      g.fillStyle(s.accent, 1);
      for (let x = -32; x < 40; x += 20) g.fillRect(x, -40, 8, 80);
    } else if (s.pattern === 'dot') {
      g.fillStyle(s.accent, 1);
      [[-20, -20], [20, -20], [0, 0], [-20, 20], [20, 20]].forEach(([x, y]) => g.fillCircle(x, y, 7));
    } else if (s.pattern === 'star') {
      g.fillStyle(s.accent, 1);
      [[-18, -18], [18, 18]].forEach(([x, y]) => {
        g.fillTriangle(x - 12, y + 4, x + 12, y + 4, x, y - 14).fillTriangle(x - 12, y - 6, x + 12, y - 6, x, y + 12);
      });
    } else if (s.pattern === 'plank') {
      g.lineStyle(3, s.accent, 1);
      for (let y = -20; y < 40; y += 20) g.lineBetween(-40, y, 40, y);
    } else if (s.pattern === 'check') {
      g.fillStyle(s.accent, 1);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(-40 + i * 20, -40 + j * 20, 20, 20);
    } else if (s.pattern === 'border') {
      g.lineStyle(6, s.accent, 1).strokeRoundedRect(-30, -30, 60, 60, 6);
    }
    outline(g); g.strokeRoundedRect(-40, -40, 80, 80, 10);
  },
  ribbon(g, s) {
    g.fillStyle(s.color, 1).fillTriangle(0, 0, -40, -24, -40, 24).fillTriangle(0, 0, 40, -24, 40, 24);
    outline(g); g.strokeTriangle(0, 0, -40, -24, -40, 24); g.strokeTriangle(0, 0, 40, -24, 40, 24);
    g.fillStyle(s.color, 1).fillCircle(0, 0, 10); g.strokeCircle(0, 0, 10);
  },
  hat(g, s) {
    g.fillStyle(s.color, 1).fillRoundedRect(-26, -36, 52, 50, 10).fillEllipse(0, 16, 96, 22);
    outline(g); g.strokeEllipse(0, 16, 96, 22); g.strokeRoundedRect(-26, -36, 52, 50, 10);
    g.fillStyle(s.accent, 1).fillRect(-26, 0, 52, 10);
  },
  cape(g, s) {
    const shape = [{ x: -16, y: -34 }, { x: 16, y: -34 }, { x: 40, y: 38 }, { x: -40, y: 38 }];
    g.fillStyle(s.color, 1).fillPoints(shape, true);
    outline(g); g.strokePoints(shape, true);
    g.fillStyle(s.accent, 1).fillCircle(0, -32, 8);
  },
};
