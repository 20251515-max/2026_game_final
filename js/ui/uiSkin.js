// 공통 UI를 납작한 도형이 아니라 입체감 있는 그림처럼 그리는 도우미 (design.md "공통 UI 모양").
// 위에서 아래로 바뀌는 색(그라데이션), 바느질 점선, 게이지를 Graphics 하나로 그린다. Canvas·WebGL 모두 같은 모양이다.

// 표지 제목 간판과 같은 둥근 갈색 윤곽, 크림 판 색
export const SKIN = {
  outline: 0x7a4a2a,
  creamTop: 0xfffcf3,
  creamBottom: 0xffebc9,
  woodTop: 0xf9d9a6,
  woodBottom: 0xe2a96a,
  stitch: 0xe0bb8a,
  shadow: 0x3b2414,
};

// 게이지 채움 색 (윗색, 아랫색). 상태 색(COLORS)을 더 선명하게 쓴다
const GAUGE_FILL = {
  0xf5afbd: [0xffbdd2, 0xf0709a], // 분홍 (배고픔)
  0xa8d59d: [0xc8f09c, 0x68bd45], // 연두 (청결·행복·진행)
  0xb9e3f5: [0xbdeaff, 0x48ade6], // 하늘 (성장·경험치)
};

export function mixColor(a, b, t) {
  const ca = Phaser.Display.Color.IntegerToColor(a);
  const cb = Phaser.Display.Color.IntegerToColor(b);
  const mix = (p, q) => Math.round(p + (q - p) * t);
  return Phaser.Display.Color.GetColor(mix(ca.red, cb.red), mix(ca.green, cb.green), mix(ca.blue, cb.blue));
}

// 둥근 사각형의 높이 yy에서 왼쪽(오른쪽) 가장자리가 안으로 들어간 거리
function inset(y, h, r, yy) {
  let d = 0;
  if (yy < y + r) d = y + r - yy;
  else if (yy > y + h - r) d = yy - (y + h - r);
  else return 0;
  return r - Math.sqrt(Math.max(0, r * r - d * d));
}

// 둥근 사각형을 가로 띠(y0~y1)로 자른 다각형
function slice(x, y, w, h, r, y0, y1) {
  const n = 4;
  const left = [];
  const right = [];
  for (let k = 0; k <= n; k += 1) {
    const yy = y0 + ((y1 - y0) * k) / n;
    const d = inset(y, h, r, yy);
    left.push({ x: x + d, y: yy });
    right.unshift({ x: x + w - d, y: yy });
  }
  return left.concat(right);
}

// 위(top)에서 아래(bottom)로 색이 바뀌는 둥근 사각형
export function fillRoundedGradient(g, x, y, w, h, r, top, bottom) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  const steps = Math.max(4, Math.min(18, Math.round(h / 5)));
  for (let i = 0; i < steps; i += 1) {
    const y0 = y + (h * i) / steps;
    const y1 = Math.min(y + h, y + (h * (i + 1)) / steps + 0.8); // 띠 사이 틈이 보이지 않게 조금 겹친다
    g.fillStyle(mixColor(top, bottom, i / (steps - 1)), 1).fillPoints(slice(x, y, w, h, radius, y0, y1), true);
  }
  return g;
}

// 둥근 사각형 둘레의 바느질 점선
export function strokeStitch(g, x, y, w, h, r, color = SKIN.stitch, dash = 9, gap = 7) {
  const radius = Math.min(r, w / 2, h / 2);
  const pts = [];
  const corner = (cx, cy, from) => {
    for (let k = 0; k <= 6; k += 1) {
      const a = from + (Math.PI / 2) * (k / 6);
      pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
    }
  };
  corner(x + w - radius, y + radius, -Math.PI / 2);
  corner(x + w - radius, y + h - radius, 0);
  corner(x + radius, y + h - radius, Math.PI / 2);
  corner(x + radius, y + radius, Math.PI);
  pts.push(pts[0]);

  g.lineStyle(2.5, color, 1);
  let draw = true;
  let left = dash;
  for (let i = 1; i < pts.length; i += 1) {
    let ax = pts[i - 1].x;
    let ay = pts[i - 1].y;
    const bx = pts[i].x;
    const by = pts[i].y;
    let len = Math.hypot(bx - ax, by - ay);
    while (len > 0) {
      const step = Math.min(left, len);
      const nx = ax + ((bx - ax) * step) / len;
      const ny = ay + ((by - ay) * step) / len;
      if (draw) g.lineBetween(ax, ay, nx, ny);
      ax = nx;
      ay = ny;
      len -= step;
      left -= step;
      if (left <= 0) {
        draw = !draw;
        left = draw ? dash : gap;
      }
    }
  }
  return g;
}

// 게이지: 갈색 윤곽 + 안쪽이 파인 듯한 홈 + 위가 밝은 채움 + 빛 줄. (x, y)는 왼쪽 위, ratio 0~1
export function drawGauge(g, x, y, width, height, ratio, color) {
  const r = height / 2;
  g.fillStyle(SKIN.outline, 1).fillRoundedRect(x - 1.5, y - 1.5, width + 3, height + 3, r + 1.5);
  fillRoundedGradient(g, x + 1.5, y + 1.5, width - 3, height - 3, r - 1.5, 0xe6d2b5, 0xfff8ec);
  const v = Phaser.Math.Clamp(ratio, 0, 1);
  if (v > 0) {
    const [top, bottom] = GAUGE_FILL[color] || [mixColor(color, 0xffffff, 0.4), color];
    const w = Math.max(height - 3, (width - 3) * v);
    fillRoundedGradient(g, x + 1.5, y + 1.5, w, height - 3, r - 1.5, top, bottom);
    if (w > 12) g.fillStyle(0xffffff, 0.55).fillRoundedRect(x + 6, y + 4, w - 9, Math.max(3, height * 0.22), 2);
  }
  return g;
}
