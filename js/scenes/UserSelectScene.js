import { CONFIG } from '../config/gameConfig.js';
import { accounts } from '../systems/accounts.js';
import { CSS_COLORS, FONT, FONT_SIZE, addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { showMessage } from '../ui/popup.js';
import { drawTitleBackground } from '../ui/villageView.js';

const COLUMNS = 4;

// 사용자 선택 화면: 아이디 고르기, 새 아이디 만들기 (spec.md "사용자(아이디)")
export class UserSelectScene extends Phaser.Scene {
  constructor() {
    super('UserSelectScene');
  }

  create() {
    drawTitleBackground(this);
    this.layer = this.add.container(0, 0);
    this.idInput = null;
    this.showList();
  }

  clearLayer() {
    this.layer.removeAll(true);
    if (this.idInput) {
      this.idInput.destroy();
      this.idInput = null;
    }
  }

  // 아이디 목록
  showList() {
    this.clearLayer();
    const { width } = CONFIG;
    const users = accounts.list();

    this.layer.add(addText(this, width / 2, 110, '누가 플레이할까요?', 'title'));
    if (users.length === 0) {
      this.layer.add(addText(this, width / 2, 300, '아직 아이디가 없어요.\n새 아이디를 만들어 시작해 보세요!', 'body').setLineSpacing(8));
    }

    users.forEach((user, i) => {
      const row = Math.floor(i / COLUMNS);
      const inRow = Math.min(COLUMNS, users.length - row * COLUMNS);
      const x = width / 2 + ((i % COLUMNS) - (inRow - 1) / 2) * 290;
      const y = 250 + row * 130;
      this.layer.add(createButton(this, x, y, user.id, () => this.start(user), { width: 260, height: 100, primary: false }));
    });

    const max = CONFIG.user.maxUsers;
    if (accounts.isFull) {
      this.layer.add(createButton(this, width / 2, 560, '새 아이디 만들기', () => {
        showMessage(this, `아이디는 한 기기에 ${max}개까지 만들 수 있어요.\n만들어 둔 아이디 중에서 골라 주세요.`);
      }, { width: 340, lockText: `최대 ${max}개까지 만들 수 있어요` }));
    } else {
      this.layer.add(createButton(this, width / 2, 560, '새 아이디 만들기', () => this.showCreate(), { width: 340 }));
    }
  }

  // 새 아이디 만들기
  showCreate() {
    this.clearLayer();
    const { width } = CONFIG;
    const max = CONFIG.user.idMaxLength;

    this.layer.add(addText(this, width / 2, 130, '새 아이디 만들기', 'title'));
    this.layer.add(addText(this, width / 2, 210,
      `실제 이름이나 개인정보 대신 마음에 드는 별명을 지어 주세요 (최대 ${max}글자)`, 'body'));
    this.layer.add(addText(this, width / 2, 250, '전화번호, 학교, 생일은 넣지 않아요', 'small'));

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = max;
    input.placeholder = '별명';
    input.style.cssText = `width:360px;height:64px;box-sizing:border-box;font-family:${FONT};font-size:${FONT_SIZE.body}px;`
      + `text-align:center;color:${CSS_COLORS.brown};background:${CSS_COLORS.cream};`
      + `border:3px solid ${CSS_COLORS.brown};border-radius:16px;outline:none;`;
    this.idInput = this.add.dom(width / 2, 330, input);

    const hint = addText(this, width / 2, 395, '', 'small');
    this.layer.add(hint);

    const HINTS = {
      empty: '⚠ 아이디를 입력해 주세요',
      long: `⚠ 아이디는 ${max}글자까지 지을 수 있어요`,
      duplicate: '⚠ 이미 있는 아이디예요. 다른 별명을 지어 주세요',
      full: `⚠ 아이디는 ${CONFIG.user.maxUsers}개까지 만들 수 있어요`,
    };

    const submit = () => {
      const block = accounts.getCreateBlock(input.value);
      if (block) {
        hint.setText(HINTS[block]);
        return;
      }
      accounts.create(input.value);
      this.clearLayer(); // 입력 칸은 캔버스 밖(DOM)에 있으므로 장면을 바꾸기 전에 없앤다
      this.scene.start('VillageScene');
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) submit();
    });

    this.layer.add(createButton(this, width / 2 - 140, 600, '돌아가기', () => this.showList(), { width: 240, primary: false }));
    this.layer.add(createButton(this, width / 2 + 140, 600, '만들기', submit, { width: 240 }));
  }

  start(user) {
    accounts.select(user);
    this.scene.start('VillageScene');
  }
}
