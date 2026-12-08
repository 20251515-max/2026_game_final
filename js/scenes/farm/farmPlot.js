import { sound } from '../../systems/sound.js';
import { CONFIG } from '../../config/gameConfig.js';
import { addText } from '../../ui/theme.js';
import { createGauge } from '../../ui/gaugeView.js';
import { PLOT, createSoil, createPlant, createStrawberry, drawWaterDrop } from '../../ui/farmView.js';

// 딸기 농장 밭 한 칸 (spec.md "딸기 농장"). 상태:
//   empty(빈 밭) → planted(씨앗을 심음, 물을 기다림) → growing(물을 주면 저절로 자람) → ripe(익음, 딸기를 딸 수 있음) → 따면 empty
// 자라는 동안 새싹 → 꽃 → 초록 딸기 순서로 모습이 바뀐다.
const RULES = CONFIG.minigames.farm;
const GROW_STAGES = ['sprout', 'flower', 'green']; // growTime을 셋으로 나눠 차례로 보여 준다

// onRipe(plot, berry): 딸기가 익어 딸 수 있게 되면 불린다 (장면이 딸기를 끌 수 있게 만든다)
export function createFarmPlot(scene, x, y, onRipe) {
  const plot = { x, y, state: 'empty', water: 0, grow: 0, berry: null };
  let soil = scene.add.container(x, y);
  const plantLayer = scene.add.container(x, y).setDepth(1);
  const drops = scene.add.graphics().setDepth(5);
  const gauge = createGauge(scene, x, y + PLOT.height / 2 - 18, PLOT.width - 40).setVisible(false).setDepth(4);
  const label = addText(scene, x, y - PLOT.height / 2 + 18, '', 'small').setDepth(4);
  let shownStage = null;

  const setSoil = (watered) => {
    soil.destroy();
    soil = createSoil(scene, x, y, watered);
  };
  const showPlant = (stage) => {
    if (shownStage === stage) return;
    shownStage = stage;
    plantLayer.removeAll(true);
    if (stage) plantLayer.add(createPlant(scene, 0, -6, stage));
  };
  setSoil(false);

  plot.contains = (px, py) => Math.abs(px - x) <= PLOT.width / 2 && Math.abs(py - y) <= PLOT.height / 2;

  // 씨앗 심기 (빈 밭만)
  plot.plant = () => {
    if (plot.state !== 'empty') return false;
    plot.state = 'planted';
    plot.water = 0;
    sound.play('plant');
    showPlant('seed');
    gauge.setValue(0);
    gauge.setVisible(true);
    label.setText('물 주세요');
    return true;
  };

  // 물 주기: 물뿌리개를 움직인 거리만큼 물이 찬다. 다 차면 자라기 시작한다.
  plot.addWater = (amount) => {
    if (plot.state !== 'planted') return;
    plot.water += amount;
    sound.play('water');
    drops.clear();
    for (let i = 0; i < 6; i++) drawWaterDrop(drops, x + Phaser.Math.Between(-70, 70), y + Phaser.Math.Between(-50, 40));
    gauge.setValue(plot.water / RULES.waterDistance);
    if (plot.water < RULES.waterDistance) return;
    drops.clear();
    plot.state = 'growing';
    sound.play('step');
    plot.grow = 0;
    gauge.setVisible(false);
    label.setText('');
    setSoil(true);
    showPlant(GROW_STAGES[0]);
  };

  // 매 프레임 (초 단위). 게임이 멈춘 동안에는 장면이 부르지 않는다.
  plot.update = (seconds) => {
    if (plot.state !== 'growing') return;
    plot.grow += seconds;
    const progress = plot.grow / RULES.growTime;
    if (progress < 1) {
      showPlant(GROW_STAGES[Math.min(GROW_STAGES.length - 1, Math.floor(progress * GROW_STAGES.length))]);
      return;
    }
    plot.state = 'ripe';
    sound.play('ripe');
    showPlant('ripe');
    plot.berry = createStrawberry(scene, x, y - 20).setDepth(3);
    onRipe(plot, plot.berry);
  };

  // 딸기를 바구니에 담은 뒤: 빈 밭으로 돌아간다
  plot.harvest = () => {
    if (plot.state !== 'ripe') return;
    plot.berry.destroy();
    plot.berry = null;
    plot.state = 'empty';
    showPlant(null);
    setSoil(false);
  };

  return plot;
}
