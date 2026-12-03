import { CONFIG, getStage } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { getOwnedItems, isCareFull, useConsumable } from '../systems/care.js';
import { CSS_COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { createAnimal, STAGE_SCALE } from '../ui/animalView.js';
import { drawRoom } from '../ui/roomView.js';
import { createStatusPanel } from '../ui/statusView.js';
import { createBubble } from '../ui/bubbleView.js';
import { showItemPicker } from '../ui/itemPicker.js';
import { josa } from '../utils/korean.js';

const PLANNED = ['씻기기', '놀아 주기', '꾸미기'];
const BASE_MOOD = 'happy';
const REACTION_TIME = 2000; // 표정과 말풍선이 보이는 시간(ms)

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('HomeScene');
  }

  create() {
    const { width } = CONFIG;
    const animal = state.animal;

    drawRoom(this);

    createTopBar(this, () => this.scene.start('VillageScene'));
    this.statusPanel = createStatusPanel(this, 30, 122, animal);

    this.animalView = createAnimal(this, width / 2, 400, animal.species, { scale: STAGE_SCALE[animal.stage], mood: BASE_MOOD });
    addText(this, width / 2, 520, `${animal.name} · ${getStage(animal.stage).label}`, 'body');

    const buttonX = (i) => width / 2 + (i - 1.5) * 250;
    createButton(this, buttonX(0), 630, '먹이 주기', () => this.onFeedPressed(), { width: 230 });
    PLANNED.forEach((label, i) => {
      createButton(this, buttonX(i + 1), 630, label, () => {
        showMessage(this, '돌봄과 꾸미기 기능은 추후 구현 예정이에요.');
      }, { width: 230, lockText: '추후 구현 예정' });
    });
  }

  // 배가 부르면 거절, 음식이 없으면 상점 안내, 있으면 고르는 창
  onFeedPressed() {
    if (isCareFull('food')) {
      this.react('full', '배불러요!\n지금은 안 먹을래요.');
      return;
    }
    const foods = getOwnedItems('food');
    if (foods.length === 0) {
      showMessage(this, '가지고 있는 음식이 없어요.\n마을의 상점에서 음식을 살 수 있어요.');
      return;
    }
    const entries = foods.map((item) => ({ item, count: state.getItemCount(item.id) }));
    showItemPicker(this, '무엇을 먹일까요?', entries, (item) => this.feed(item));
  }

  feed(item) {
    const result = useConsumable(item);
    if (!result) return;
    this.refreshStatus();
    this.react('happy', `냠냠! ${item.name}${josa(item.name, '이', '가')} 맛있어요!`);
    // 화면에서는 포만감 대신 배고픔으로 보여 준다 (포만감이 오른 만큼 배고픔이 줄어든다)
    this.showGain(`배고픔 −${result.stats.satiety}  ·  경험치 +${result.xp}`);
  }

  refreshStatus() {
    this.statusPanel.destroy();
    this.statusPanel = createStatusPanel(this, 30, 122, state.animal);
  }

  // 표정을 바꾸고 말풍선을 띄운 뒤, 잠시 후 원래 표정으로 돌아간다
  react(mood, message) {
    if (this.reaction) {
      this.reaction.timer.remove();
      this.reaction.bubble.destroy();
    }
    this.animalView.setMood(mood);
    const bubble = createBubble(this, 900, 290, 380, 110);
    bubble.add(addText(this, 0, 0, message, 'body').setLineSpacing(6));
    const timer = this.time.delayedCall(REACTION_TIME, () => {
      bubble.destroy();
      this.animalView.setMood(BASE_MOOD);
      this.reaction = null;
    });
    this.reaction = { bubble, timer };
  }

  // 수치 변화량이 동물 위로 떠올랐다가 사라진다
  showGain(text) {
    const gain = addText(this, CONFIG.width / 2, 200, text, 'body').setStroke(CSS_COLORS.cream, 6);
    this.tweens.add({ targets: gain, y: 160, alpha: 0, delay: 1000, duration: 800, onComplete: () => gain.destroy() });
  }
}
