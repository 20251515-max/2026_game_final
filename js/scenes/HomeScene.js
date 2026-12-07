import { CONFIG, getStage } from '../config/gameConfig.js';
import { MINIGAMES } from '../data/minigameData.js';
import { ITEMS } from '../data/itemData.js';
import { state } from '../systems/state.js';
import { getOwnedItems, isCareFull, useConsumable, getPlayBlock, playWith, getStatusMood } from '../systems/care.js';
import { COLORS, CSS_COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage, showConfirm, showMenu } from '../ui/popup.js';
import { createAnimal, STAGE_SCALE } from '../ui/animalView.js';
import { drawRoom } from '../ui/roomView.js';
import { createFurniture, clampFurniture, FURNITURE_START } from '../ui/furnitureView.js';
import { createStatusPanel } from '../ui/statusView.js';
import { createBubble } from '../ui/bubbleView.js';
import { playConfetti, playSparkles } from '../ui/effectsView.js';
import { showItemPicker } from '../ui/itemPicker.js';
import { josa } from '../utils/korean.js';

const REACTION_TIME = 2000; // 표정과 말풍선이 보이는 시간(ms)
const TAP_DISTANCE = 10; // 가구를 이만큼도 끌지 않고 떼면 누른 것으로 본다(px)

// 쓰면 줄어드는 아이템으로 하는 돌봄 (spec.md "돌봄과 상태"). 수치는 itemData.js의 분류 효과를 따른다.
const CONSUMABLE_CARE = [
  {
    category: 'food',
    label: '먹이 주기',
    fullMood: 'normal',
    fullText: '배불러요!\n지금은 안 먹을래요.',
    emptyText: '가지고 있는 음식이 없어요.\n상점에서 음식을 살 수 있어요.',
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
    emptyText: '가지고 있는 비누가 없어요.\n상점에서 비누를 살 수 있어요.',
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

// 꾸미기에서 바꿀 수 있는 방의 부분
const ROOM_PARTS = [
  { key: 'wallpaper', category: 'wallpaper', label: '벽지', pickTitle: '어떤 벽지로 바꿀까요?' },
  { key: 'floor', category: 'floor', label: '바닥', pickTitle: '어떤 바닥으로 바꿀까요?' },
];

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('HomeScene');
  }

  create() {
    const { width } = CONFIG;
    const animal = state.animal;

    this.roomView = drawRoom(this, state.room);
    state.room.furniture.forEach((placed) => {
      // 예전에 상태 판·돌봄 버튼 뒤로 놓인 가구는 보이는 자리로 옮겨 저장한다
      const pos = clampFurniture(placed.x, placed.y);
      if (pos.x !== placed.x || pos.y !== placed.y) state.moveFurniture(placed, pos.x, pos.y);
      this.addFurniturePiece(placed);
    });

    createTopBar(this, () => this.scene.start('VillageScene'));
    this.statusPanel = createStatusPanel(this, 30, 122, animal);

    this.animalView = createAnimal(this, width / 2, 400, animal.species,
      { scale: STAGE_SCALE[animal.stage], mood: getStatusMood(), outfit: animal.outfit, stage: animal.stage });
    // 이름표: 흰 둥근 판 + 분홍 테두리
    const nameText = addText(this, width / 2, 520, `${animal.name} · ${getStage(animal.stage).label}`, 'body');
    const plateW = nameText.width + 60;
    this.add.graphics()
      .fillStyle(0xffffff, 0.9).fillRoundedRect(width / 2 - plateW / 2, 496, plateW, 48, 24)
      .lineStyle(3, COLORS.pink, 1).strokeRoundedRect(width / 2 - plateW / 2, 496, plateW, 48, 24);
    this.children.bringToTop(nameText);
    // 친구가 2마리 이상이면 이름표 양옆의 [◀] [▶]로 함께 지내는 친구를 바꾼다
    if (state.animals.length > 1) {
      [-1, 1].forEach((step) => {
        createButton(this, width / 2 + step * (plateW / 2 + 44), 520, step < 0 ? '◀' : '▶', () => {
          state.switchAnimal(step);
          this.scene.restart();
        }, { width: 64, height: 52, primary: false });
      });
    }

    const buttonX = (i) => width / 2 + (i - 1.5) * 250;
    CONSUMABLE_CARE.forEach((care, i) => {
      createButton(this, buttonX(i), 630, care.label, () => this.onCarePressed(care), { width: 230 });
    });
    createButton(this, buttonX(CONSUMABLE_CARE.length), 630, '놀아 주기', () => this.onPlayPressed(), { width: 230 });
    createButton(this, buttonX(CONSUMABLE_CARE.length + 1), 630, '꾸미기', () => this.onDecoratePressed(), { width: 230 });
  }

  // 필요한 아이템이 없을 때: 안내와 함께 상점의 그 분류 탭으로 바로 갈 수 있게 한다
  suggestShop(message, category) {
    showConfirm(this, message, {
      primaryLabel: '상점으로 이동',
      secondaryLabel: '닫기',
      onPrimary: () => this.scene.start('ShopScene', { category }),
      onSecondary: () => {},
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
      this.suggestShop(care.emptyText, care.category);
      return;
    }
    const entries = items.map((item) => ({ item, note: `${state.getItemCount(item.id)}개` }));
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
      this.suggestShop('가지고 있는 장난감이 없어요.\n상점에서 장난감을 살 수 있어요.', 'toy');
      return;
    }
    const block = getPlayBlock();
    if (block) {
      this.react(block, PLAY_REFUSAL[block]); // 배고픔(hungry) 또는 꼬질꼬질함(dirty) 표정
      return;
    }
    // 장난감은 써도 줄지 않으므로 개수 대신 "보유 중"
    const entries = toys.map((item) => ({ item, note: '보유 중' }));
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

  // 꾸미기: 의상, 가구, 벽지, 바닥 중 고른다
  onDecoratePressed() {
    showMenu(this, '무엇을 꾸밀까요?', [
      { label: '의상', onClick: () => this.onDressPressed() },
      { label: '가구', onClick: () => this.onFurniturePressed() },
      ...ROOM_PARTS.map((part) => ({ label: part.label, onClick: () => this.onRoomPressed(part) })),
    ]);
  }

  // 벽지·바닥 바꾸기 (4-2). 가진 것 중에서 무료로 바꾼다. 기본 벽지·바닥은 처음부터 가지고 있다.
  onRoomPressed(part) {
    const applied = state.room[part.key];
    const entries = getOwnedItems(part.category)
      .map((item) => ({ item, note: item.id === applied ? '✓ 쓰는 중' : '바꾸기' }));
    showItemPicker(this, part.pickTitle, entries, (item) => {
      state.setRoomItem(part.key, item.id);
      this.roomView.destroy();
      this.roomView = drawRoom(this, state.room);
      this.react('happy', '방이 새로워졌어요!');
    });
  }

  // 가구 놓기 (4-3). 같은 가구도 보유 수량만큼 놓을 수 있다.
  onFurniturePressed() {
    const owned = getOwnedItems('furniture');
    if (owned.length === 0) {
      this.suggestShop('가지고 있는 가구가 없어요.\n상점에서 가구를 살 수 있어요.', 'furniture');
      return;
    }
    const left = (item) => state.getItemCount(item.id) - state.countPlacedFurniture(item.id);
    const entries = owned.map((item) => ({ item, note: left(item) > 0 ? `${left(item)}개 남음` : '모두 놓음' }));
    showItemPicker(this, '어떤 가구를 놓을까요?', entries, (item) => {
      if (left(item) <= 0) {
        this.react('normal', `${item.name}${josa(item.name, '은', '는')}\n모두 방에 놓았어요.`);
        return;
      }
      // 여러 개를 놓아도 겹쳐 보이지 않게 조금씩 비켜 놓는다
      const shift = (state.room.furniture.length % 5) * 30;
      this.addFurniturePiece(state.placeFurniture(item.id, FURNITURE_START.x + shift, FURNITURE_START.y + shift));
      this.react('happy', '끌어서 옮기고,\n누르면 보관할 수 있어요.');
    });
  }

  // 놓인 가구 하나를 그리고, 끌면 옮기고(4-4), 누르면 보관할지 묻는다
  addFurniturePiece(placed) {
    const piece = createFurniture(this, placed.x, placed.y, placed.id);
    piece.on('dragstart', () => this.children.bringToTop(piece));
    piece.on('drag', (pointer, x, y) => {
      const pos = clampFurniture(x, y);
      piece.setPosition(pos.x, pos.y);
    });
    piece.on('dragend', (pointer) => {
      // 포인터 거리는 캔버스 픽셀 단위라 그리는 배율로 나눠 게임 좌표로 바꾼다
      if (pointer.getDistance() / CONFIG.renderScale < TAP_DISTANCE) {
        piece.setPosition(placed.x, placed.y);
        this.confirmStore(placed, piece);
        return;
      }
      state.moveFurniture(placed, piece.x, piece.y);
    });
  }

  confirmStore(placed, piece) {
    const { name } = ITEMS.find((item) => item.id === placed.id);
    showConfirm(this, `${name}${josa(name, '을', '를')} 보관할까요?\n보관한 가구는 [꾸미기] → [가구]에서\n다시 놓을 수 있어요.`, {
      primaryLabel: '보관하기',
      secondaryLabel: '닫기',
      onPrimary: () => {
        state.storeFurniture(placed);
        piece.destroy();
      },
      onSecondary: () => {},
    });
  }

  // 의상 입히기·벗기기 (4-1). 가진 의상 중에서만 고를 수 있고, 한 번에 1개만 입는다.
  onDressPressed() {
    const outfits = getOwnedItems('outfit');
    if (outfits.length === 0) {
      this.suggestShop('가지고 있는 의상이 없어요.\n상점에서 의상을 살 수 있어요.', 'outfit');
      return;
    }
    const worn = state.animal.outfit;
    const entries = outfits.map((item) => ({ item, note: item.id === worn ? '✓ 입는 중' : '입기' }));
    const extraButton = worn ? { label: '벗기기', onClick: () => this.dress(null) } : null;
    showItemPicker(this, '어떤 옷을 입혀 볼까요?', entries, (item) => this.dress(item), { extraButton });
  }

  dress(item) {
    state.setOutfit(item ? item.id : null);
    this.animalView.setOutfit(state.animal.outfit);
    this.react('happy', item ? `${item.name}${josa(item.name, '이', '가')} 마음에 들어요!` : '홀가분해요!');
  }

  // 성장 축하: 반짝이와 색종이 속에서 동물이 통통 튀며 커지고, 축하 창에서 새로 열린 것을 알려 준다. 확인을 누르면 화면을 새 단계로 다시 그린다.
  celebrate({ from, to, games, newTop }) {
    const { name } = state.animal;
    const lines = [
      `축하해요! ${name}${josa(name, '이', '가')} 쑥쑥 자랐어요!`,
      `${getStage(from).label} → ${getStage(to).label}`,
    ];
    games.forEach((id) => lines.push(`새 미니게임: ${MINIGAMES.find((g) => g.id === id).name}`));
    // 상점 아이템은 가장 높은 단계가 처음 오를 때만 새로 열린다 (여러 마리)
    if (newTop && ITEMS.some((item) => item.unlockStage > from && item.unlockStage <= to)) lines.push('상점에 새 아이템이 들어왔어요!');
    lines.push('동물 도감에 새 모습이 생겼어요!');

    this.time.delayedCall(800, () => {
      // 반짝이와 색종이 (design.md "우리 집")
      playSparkles(this, this.animalView.x, this.animalView.y - 60);
      playConfetti(this, { x: CONFIG.width / 2, y: CONFIG.height / 2, width: CONFIG.width, height: CONFIG.height });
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

  // 표정을 바꾸고 말풍선을 띄운 뒤, 잠시 후 상태 표정(getStatusMood)으로 돌아간다
  react(mood, message) {
    if (this.reaction) {
      this.reaction.timer.remove();
      this.reaction.bubble.destroy();
    }
    this.animalView.setMood(mood);
    // 꼬리는 왼쪽 아래의 동물 쪽을 가리킨다
    const bubble = createBubble(this, 900, 290, 380, 110, { tailX: -140, tailTipX: -180 });
    bubble.add(addText(this, 0, 0, message, 'body').setLineSpacing(6));
    const timer = this.time.delayedCall(REACTION_TIME, () => {
      bubble.destroy();
      this.animalView.setMood(getStatusMood());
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
