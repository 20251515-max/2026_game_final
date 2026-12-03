import { CONFIG, getStage } from '../config/gameConfig.js';
import { ITEM_CATEGORIES, getItemPrice, getCategoryItems } from '../data/itemData.js';
import { state } from '../systems/state.js';
import { COLORS, addText, drawLock } from '../ui/theme.js';
import { createButton, makePressable } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { drawItemIcon } from '../ui/itemView.js';
import { josa } from '../utils/korean.js';

const COLUMNS = 4;

export class ShopScene extends Phaser.Scene {
  constructor() {
    super('ShopScene');
  }

  create() {
    createTopBar(this, () => this.scene.start('VillageScene'));
    this.tabLayer = this.add.container(0, 0);
    this.listLayer = this.add.container(0, 0);
    this.showCategory(ITEM_CATEGORIES[0].id);
  }

  showCategory(categoryId) {
    this.renderTabs(categoryId);
    this.renderItems(categoryId);
  }

  // 분류 탭: 지금 고른 분류는 주 버튼(분홍)
  renderTabs(selectedId) {
    this.tabLayer.removeAll(true);
    const gap = 172;
    const startX = CONFIG.width / 2 - ((ITEM_CATEGORIES.length - 1) * gap) / 2;
    ITEM_CATEGORIES.forEach((category, i) => {
      const selected = category.id === selectedId;
      const label = selected ? `✓ ${category.label}` : category.label;
      this.tabLayer.add(createButton(this, startX + i * gap, 160, label, () => this.showCategory(category.id),
        { width: 160, primary: selected }));
    });
  }

  // 분류의 모든 아이템 카드. 아직 성장 단계가 모자란 아이템은 잠김으로 보여 준다.
  renderItems(categoryId) {
    this.listLayer.removeAll(true);
    const items = getCategoryItems(categoryId);
    const gapX = 290;
    const startX = CONFIG.width / 2 - ((COLUMNS - 1) * gapX) / 2;

    items.forEach((item, i) => {
      const x = startX + (i % COLUMNS) * gapX;
      const y = 340 + Math.floor(i / COLUMNS) * 230;
      this.listLayer.add(this.createItemCard(item, x, y));
    });
  }

  createItemCard(item, x, y) {
    const locked = item.unlockStage > state.animal.stage;
    const card = this.add.container(x, y);

    const frame = this.add.graphics();
    frame.fillStyle(COLORS.cream, 1);
    frame.fillRoundedRect(-130, -105, 260, 210, 20);
    frame.lineStyle(3, COLORS.brown, 1);
    frame.strokeRoundedRect(-130, -105, 260, 210, 20);

    const price = getItemPrice(item);
    card.add([
      frame,
      drawItemIcon(this, 0, -45, item.id),
      addText(this, 0, 18, item.name, 'body'),
      addText(this, 0, 50, item.isDefault ? '기본 제공' : `${price}P`, 'small'),
    ]);

    if (locked) {
      const condition = `${getStage(item.unlockStage).label}이 되면 열려요`;
      card.add([drawLock(this, -100, -78), addText(this, 0, 80, condition, 'small')]);
      card.setAlpha(0.5);
      makePressable(card, 260, 210, () => showMessage(this, `${item.name}${josa(item.name, '은', '는')} ${condition}.`));
    }
    return card;
  }
}
