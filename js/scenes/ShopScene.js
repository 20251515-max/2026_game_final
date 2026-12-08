import { sound } from '../systems/sound.js';
import { CONFIG, getUnlockText } from '../config/gameConfig.js';
import { ITEM_CATEGORIES, getCategory, getItemPrice, getCategoryItems } from '../data/itemData.js';
import { state } from '../systems/state.js';
import { getPurchaseBlock, buyItem } from '../systems/shop.js';
import { CSS_COLORS, addText, drawLock } from '../ui/theme.js';
import { createButton, makePressable } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage, showConfirm } from '../ui/popup.js';
import { drawItemIcon } from '../ui/itemView.js';
import { drawShopBackground, drawShopCard } from '../ui/shopView.js';
import { josa } from '../utils/korean.js';

const COLUMNS = 4;

export class ShopScene extends Phaser.Scene {
  constructor() {
    super('ShopScene');
  }

  // data.category: 처음 보여 줄 분류 탭 (예: 우리 집에서 [상점으로 이동]으로 왔을 때)
  init(data) {
    this.startCategory = data?.category ?? ITEM_CATEGORIES[0].id;
  }

  create() {
    drawShopBackground(this);
    this.topBar = createTopBar(this, () => this.scene.start('VillageScene'));
    this.tabLayer = this.add.container(0, 0);
    this.listLayer = this.add.container(0, 0);
    this.showCategory(this.startCategory);
  }

  showCategory(categoryId) {
    this.categoryId = categoryId;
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

  // 분류의 모든 아이템 카드. 아직 사용자 레벨이 모자란 아이템은 잠김으로 보여 준다.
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

  // 카드 상태: 잠김 / 보유 중(한 번만 사는 아이템) / 포인트 부족 / 살 수 있음
  createItemCard(item, x, y) {
    const block = getPurchaseBlock(item);
    const count = state.getItemCount(item.id);
    const price = getItemPrice(item);
    const card = this.add.container(x, y);

    const frame = this.add.graphics();
    drawShopCard(frame, 260, 210, block === 'owned');

    card.add([
      frame,
      drawItemIcon(this, 0, -45, item.id),
      addText(this, 0, 18, item.name, 'body'),
      addText(this, 0, 50, item.isDefault ? '기본 제공' : `${price}P`, 'small'),
    ]);

    let status = '';
    if (block === 'locked') {
      status = getUnlockText(item.unlockLevel);
      card.add(drawLock(this, -100, -78));
    } else if (block === 'owned') {
      status = '✓ 보유 중';
    } else {
      const parts = [];
      if (count > 0) parts.push(`보유 ${count}개`);
      if (block === 'points') parts.push('포인트 부족');
      status = parts.join(' · ');
    }
    card.add(addText(this, 0, 80, status, 'small'));
    if (block === 'locked' || block === 'points') card.setAlpha(0.5);

    makePressable(card, 260, 210, () => this.onItemPressed(item, block, price));
    return card;
  }

  onItemPressed(item, block, price) {
    const name = item.name;
    if (block === 'locked') {
      sound.play('error');
      const condition = getUnlockText(item.unlockLevel);
      showMessage(this, `${name}${josa(name, '은', '는')} ${condition}.`);
    } else if (block === 'owned') {
      showMessage(this, `${name}${josa(name, '은', '는')} 이미 갖고 있어요.`);
    } else if (block === 'points') {
      sound.play('error');
      showMessage(this, `포인트가 ${price - state.points}P 모자라요.
미니게임을 하고 포인트를 모아 보세요!`);
    } else {
      showConfirm(this, `${name}${josa(name, '을', '를')} ${price}P에 살까요?`, {
        primaryLabel: '살래요',
        secondaryLabel: '그만둘래요',
        onPrimary: () => this.purchase(item, price),
        onSecondary: () => {},
      });
    }
  }

  purchase(item, price) {
    if (!buyItem(item)) return;
    sound.play('buy');
    this.topBar.refreshPoints();
    this.renderItems(this.categoryId);

    const once = getCategory(item.category).once;
    const message = once ? `${item.name} 구매 완료!` : `${item.name} 구매 완료! (보유 ${state.getItemCount(item.id)}개)`;
    const toast = addText(this, CONFIG.width / 2, 700, `−${price}P  ${message}`, 'body').setStroke(CSS_COLORS.cream, 6);
    this.tweens.add({ targets: toast, y: 680, alpha: 0, delay: 900, duration: 600, onComplete: () => toast.destroy() });
  }
}
