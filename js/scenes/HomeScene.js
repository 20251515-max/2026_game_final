import { CONFIG, getStage } from '../config/gameConfig.js';
import { MINIGAMES } from '../data/minigameData.js';
import { ITEMS } from '../data/itemData.js';
import { state } from '../systems/state.js';
import { getOwnedItems, isCareFull, useConsumable, getPlayBlock, playWith } from '../systems/care.js';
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

const PLANNED = ['꾸미기'];
const BASE_MOOD = 'happy';
const REACTION_TIME = 2000; // 표정과 말풍선이 보이는 시간(ms)

// 쓰면 줄어드는 아이템으로 하는 돌봄 (spec.md "돌봄과 상태"). 수치는 itemData.js의 분류 효과를 따른다.
const CONSUMABLE_CARE = [
  {
    category: 'food',
    label: '먹이 주기',
    fullMood: 'full',
    fullText: '배불러요!\n지금은 안 먹을래요.',
    emptyText: '가지고 있는 음식이 없어요.\n마을의 상점에서 음식을 살 수 있어요.',
    pickTitle: '무엇을 먹일까요?',
    doneText: (item) => `냠냠! ${item.name}${josa(item.name, '이', '가')} 맛있어요!`,
    // 화면에서는 포만감 대신 배고픔으로 보여 준다 (포만감이 오른 만큼 배고픔이 줄어든다)
    gainText: (result) => `배고픔 −${result.stats.satiety}  ·  경험치 +${result.xp}`,
  },
  {
    category: 'soap',
    label: '씻기기',
    fullMood: 'normal',
    fullText: '이미 깨끗해요!\n지금은 안 씻을래요.',
    emptyText: '가지고 있는 비누가 없어요.\n마을의 상점에서 비누를 살 수 있어요.',
    pickTitle: '어떤 비누로 씻길까요?',
    doneText: () => '뽀득뽀득! 깨끗해졌어요!',
    gainText: (result) => `청결 +${result.stats.cleanliness}  ·  경험치 +${result.xp}`,
  },
];

// 놀아 주기 거절 말풍선 (spec.md: 배고프거나 씻고 싶다는 표정과 말풍선으로 거절)
const PLAY_REFUSAL = {
  hungry: '배고파요…\n먼저 밥을 먹고 싶어요.',
  dirty: '몸이 끈적끈적해요…\n먼저 씻고 싶어요.',
};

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
    CONSUMABLE_CARE.forEach((care, i) => {
      createButton(this, buttonX(i), 630, care.label, () => this.onCarePressed(care), { width: 230 });
    });
    createButton(this, buttonX(CONSUMABLE_CARE.length), 630, '놀아 주기', () => this.onPlayPressed(), { width: 230 });
    PLANNED.forEach((label, i) => {
      createButton(this, buttonX(CONSUMABLE_CARE.length + 1 + i), 630, label, () => {
        showMessage(this, '돌봄과 꾸미기 기능은 추후 구현 예정이에요.');
      }, { width: 230, lockText: '추후 구현 예정' });
    });
  }

  // 수치가 최대면 거절, 아이템이 없으면 상점 안내, 있으면 고르는 창
  onCarePressed(care) {
    if (isCareFull(care.category)) {
      this.react(care.fullMood, care.fullText);
      return;
    }
    const items = getOwnedItems(care.category);
    if (items.length === 0) {
      showMessage(this, care.emptyText);
      return;
    }
    const entries = items.map((item) => ({ item, count: state.getItemCount(item.id) }));
    showItemPicker(this, care.pickTitle, entries, (item) => this.useCareItem(care, item));
  }

  useCareItem(care, item) {
    const result = useConsumable(item);
    if (!result) return;
    this.refreshStatus();
    this.react('happy', care.doneText(item));
    this.showGain(care.gainText(result));
    if (result.growth) this.celebrate(result.growth);
  }

  // 장난감이 없으면 상점 안내, 배고프거나 씻고 싶으면 거절, 아니면 장난감 고르는 창
  onPlayPressed() {
    const toys = getOwnedItems('toy');
    if (toys.length === 0) {
      showMessage(this, '가지고 있는 장난감이 없어요.\n마을의 상점에서 장난감을 살 수 있어요.');
      return;
    }
    const block = getPlayBlock();
    if (block) {
      this.react('sad', PLAY_REFUSAL[block]);
      return;
    }
    const entries = toys.map((item) => ({ item, count: state.getItemCount(item.id) }));
    showItemPicker(this, '무엇으로 놀아 줄까요?', entries, (item) => this.play(item));
  }

  play(item) {
    const result = playWith(item);
    if (!result) return;
    const { happiness, satiety, cleanliness } = result.stats;
    this.refreshStatus();
    this.react('happy', `신나요! ${item.name} 놀이 재미있어요!`);
    // 포만감이 줄면 화면의 배고픔은 그만큼 늘어난다
    this.showGain(`행복 +${happiness}  ·  배고픔 +${-satiety}  ·  청결 −${-cleanliness}  ·  경험치 +${result.xp}`);
    if (result.growth) this.celebrate(result.growth);
  }

  // 성장 축하: 동물이 통통 튀며 커지고, 축하 창에서 새로 열린 것을 알려 준다. 확인을 누르면 화면을 새 단계로 다시 그린다.
  celebrate({ from, to, games }) {
    const { name } = state.animal;
    const lines = [
      `축하해요! ${name}${josa(name, '이', '가')} 쑥쑥 자랐어요!`,
      `${getStage(from).label} → ${getStage(to).label}`,
    ];
    games.forEach((id) => lines.push(`새 미니게임: ${MINIGAMES.find((g) => g.id === id).name}`));
    if (ITEMS.some((item) => item.unlockStage > from && item.unlockStage <= to)) lines.push('상점에 새 아이템이 들어왔어요!');

    this.time.delayedCall(800, () => {
      this.tweens.add({
        targets: this.animalView,
        scale: STAGE_SCALE[to],
        duration: 600,
        ease: 'Back.easeOut',
        onComplete: () => showMessage(this, lines.join('\n'), () => this.scene.restart()),
      });
    });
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
    const gain = addText(this, 860, 190, text, 'body').setStroke(CSS_COLORS.cream, 6);
    this.tweens.add({ targets: gain, y: 150, alpha: 0, delay: 1000, duration: 800, onComplete: () => gain.destroy() });
  }
}
