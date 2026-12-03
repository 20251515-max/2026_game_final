import { CONFIG } from '../config/gameConfig.js';
import { ITEM_CATEGORIES, getItemPrice, getShopItems } from '../data/itemData.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { drawItemIcon } from '../ui/itemView.js';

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

  // 지금 성장 단계에서 살 수 있는 아이템 카드
  renderItems(categoryId) {
    this.listLayer.removeAll(true);
    const items = getShopItems(categoryId, state.animal.stage);
    const gapX = 290;
    const startX = CONFIG.width / 2 - ((COLUMNS - 1) * gapX) / 2;

    items.forEach((item, i) => {
      const x = startX + (i % COLUMNS) * gapX;
      const y = 340 + Math.floor(i / COLUMNS) * 230;

      const card = this.add.graphics();
      card.fillStyle(COLORS.cream, 1);
      card.fillRoundedRect(x - 130, y - 105, 260, 210, 20);
      card.lineStyle(3, COLORS.brown, 1);
      card.strokeRoundedRect(x - 130, y - 105, 260, 210, 20);

      const price = getItemPrice(item);
      this.listLayer.add([
        card,
        drawItemIcon(this, x, y - 35, item.id),
        addText(this, x, y + 40, item.name, 'body'),
        addText(this, x, y + 76, item.isDefault ? '기본 제공' : `${price}P`, 'small'),
      ]);
    });
  }
}
