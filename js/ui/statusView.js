import { CONFIG } from '../config/gameConfig.js';
import { COLORS, addText } from './theme.js';
import { addImage } from './assetImage.js';

// 우리 집의 상태 판: 아이콘 + 이름 + 게이지 + 숫자. 나중에 아이콘을 이미지로 바꿀 때는 이 파일만 고친다.
// 화면에서는 어린이가 알기 쉬운 이름을 쓴다. 배고픔은 내부 포만감의 반대이므로 (최대치 − 포만감)으로 보여 준다.
const STAT_ROWS = [
  { key: 'hunger', label: '배고픔', fill: COLORS.pink, value: (a) => CONFIG.care.statMax - a.stats.satiety },
  { key: 'clean', label: '청결', fill: COLORS.green, value: (a) => a.stats.cleanliness },
  { key: 'happy', label: '행복', fill: COLORS.green, value: (a) => a.stats.happiness },
];

const GAUGE_WIDTH = 150;
const GAUGE_HEIGHT = 24;
const ROW_GAP = 52;

// (x, y)는 판의 왼쪽 위
export function createStatusPanel(scene, x, y, animal) {
  const panel = scene.add.container(x, y);
  const bg = scene.add.graphics();
  bg.fillStyle(COLORS.cream, 1);
  bg.fillRoundedRect(0, 0, 420, 228, 20);
  bg.lineStyle(3, COLORS.brown, 1);
  bg.strokeRoundedRect(0, 0, 420, 228, 20);
  panel.add(bg);

  STAT_ROWS.forEach((row, i) => {
    const value = row.value(animal);
    addRow(scene, panel, 36 + i * ROW_GAP, row.key, row.label, value / CONFIG.care.statMax, row.fill, `${value}`);
  });

  const xp = getXpProgress(animal);
  addRow(scene, panel, 36 + STAT_ROWS.length * ROW_GAP, 'xp', '경험치', xp.ratio, COLORS.sky, xp.text);
  return panel;
}

// 지금 레벨에서 다음 레벨까지 얼마나 모았는지. 마지막 레벨이면 가득 찬 게이지와 MAX
function getXpProgress(animal) {
  const stages = CONFIG.stages;
  const next = stages.find((s) => s.level === animal.stage + 1);
  if (!next) return { ratio: 1, text: 'MAX' };
  const current = stages.find((s) => s.level === animal.stage);
  // 경험치 기준이 오르기 전에 이미 성장한 예전 저장은 지금 단계 기준보다 경험치가 적을 수 있어 0~1로 맞춘다
  const ratio = Phaser.Math.Clamp((animal.xp - current.requiredXp) / (next.requiredXp - current.requiredXp), 0, 1);
  return { ratio, text: `${animal.xp} / ${next.requiredXp}` };
}

function addRow(scene, panel, y, iconKey, label, ratio, fillColor, valueText) {
  panel.add(drawStatIcon(scene, 34, y, iconKey));
  panel.add(addText(scene, 62, y, label, 'body').setOrigin(0, 0.5));

  const gauge = scene.add.graphics({ x: 164, y: y - GAUGE_HEIGHT / 2 });
  gauge.fillStyle(0xffffff, 1);
  gauge.fillRoundedRect(0, 0, GAUGE_WIDTH, GAUGE_HEIGHT, 12);
  const filled = Math.round(GAUGE_WIDTH * Phaser.Math.Clamp(ratio, 0, 1));
  if (filled > 0) {
    gauge.fillStyle(fillColor, 1);
    gauge.fillRoundedRect(0, 0, Math.max(filled, GAUGE_HEIGHT), GAUGE_HEIGHT, 12);
  }
  gauge.lineStyle(3, COLORS.brown, 1);
  gauge.strokeRoundedRect(0, 0, GAUGE_WIDTH, GAUGE_HEIGHT, 12);
  panel.add(gauge);

  panel.add(addText(scene, 364, y, valueText, 'small'));
}

const ICON = {
  // 배고픔: 밥그릇
  hunger(g) {
    g.fillStyle(0xf6b53d, 1);
    g.beginPath();
    g.arc(0, -2, 15, 0, Math.PI);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xffffff, 1).fillEllipse(0, -4, 26, 8);
    g.lineStyle(2, COLORS.brown, 1).strokeEllipse(0, -2, 30, 8);
  },
  // 청결: 물방울
  clean(g) {
    g.fillStyle(0x7fb8e0, 1).fillCircle(0, 4, 11).fillTriangle(-10, 0, 10, 0, 0, -16);
    g.fillStyle(0xffffff, 0.8).fillCircle(-4, 2, 3);
  },
  // 행복: 하트
  happy(g) {
    g.fillStyle(0xe8505b, 1).fillCircle(-7, -4, 8).fillCircle(7, -4, 8).fillTriangle(-14, 0, 14, 0, 0, 15);
  },
  // 경험치: 별
  xp(g) {
    const points = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 16 : 7;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      points.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
    }
    g.fillStyle(0xf6b53d, 1).fillPoints(points, true);
    g.lineStyle(2, COLORS.brown, 1).strokePoints(points, true);
  },
};

// 아이콘 그림 이름 (design.md)
const ICON_IMAGE = { hunger: 'icon_satiety', clean: 'icon_cleanliness', happy: 'icon_happiness', xp: 'icon_xp' };

function drawStatIcon(scene, x, y, key) {
  const image = addImage(scene, ICON_IMAGE[key], x, y, 36, 36);
  if (image) return image;
  const g = scene.add.graphics({ x, y });
  ICON[key](g);
  return g;
}
