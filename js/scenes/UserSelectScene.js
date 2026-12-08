import { CONFIG, getUserLevel } from '../config/gameConfig.js';
import { accounts } from '../systems/accounts.js';
import { addCenteredDom } from '../systems/renderScale.js';
import { CSS_COLORS, FONT, FONT_SIZE, addText, drawPanel } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { showMessage, showConfirm } from '../ui/popup.js';
import { drawTitleBackground } from '../ui/villageView.js';

const COLUMNS = 4;

const ID_HINTS = {
  empty: '⚠ 아이디를 입력해 주세요',
  long: `⚠ 아이디는 ${CONFIG.user.idMaxLength}글자까지 지을 수 있어요`,
  duplicate: '⚠ 이미 있는 아이디예요. 다른 별명을 지어 주세요',
  full: `⚠ 아이디는 ${CONFIG.user.maxUsers}개까지 만들 수 있어요`,
};

const PIN_HINTS = {
  pin: `⚠ 비밀번호는 숫자 ${CONFIG.user.pinLength}자리로 정해 주세요`,
  mismatch: '⚠ 두 비밀번호가 달라요. 같은 숫자를 넣어 주세요',
  hintEmpty: '⚠ 비밀번호를 잊었을 때 볼 힌트를 적어 주세요',
  hintLong: `⚠ 힌트는 ${CONFIG.user.hintMaxLength}글자까지 적을 수 있어요`,
  hintHasPin: '⚠ 힌트에 비밀번호를 그대로 쓰면 안 돼요',
};

// 사용자 선택 화면: 아이디 고르기 → (비밀번호가 있으면) 비밀번호 확인,
// 새 아이디 만들기 → 비밀번호 정하기 또는 비밀번호 없이 만들기 (spec.md "사용자(아이디)")
export class UserSelectScene extends Phaser.Scene {
  constructor() {
    super('UserSelectScene');
  }

  create() {
    drawTitleBackground(this);
    // 그림이 많은 배경 위에서도 글자가 잘 읽히게 살짝 밝게 가리고 가운데에 크림색 판을 둔다
    this.add.rectangle(CONFIG.width / 2, CONFIG.height / 2, CONFIG.width, CONFIG.height, 0xffffff, 0.35);
    drawPanel(this.add.graphics(), 90, 30, CONFIG.width - 180, CONFIG.height - 60);
    this.layer = this.add.container(0, 0);
    this.inputs = [];
    this.showList();
  }

  // 입력 칸은 캔버스 밖(DOM)에 있으므로 화면을 바꿀 때 따로 없앤다
  clearLayer() {
    this.layer.removeAll(true);
    this.inputs.forEach((input) => input.destroy());
    this.inputs = [];
  }

  // 입력 칸. pin이면 숫자 키패드가 뜨고 글자가 가려진다. Enter를 누르면 onEnter
  addInput(y, placeholder, maxLength, onEnter, { pin = false } = {}) {
    const input = document.createElement('input');
    input.type = pin ? 'password' : 'text';
    if (pin) input.inputMode = 'numeric';
    input.maxLength = maxLength;
    input.placeholder = placeholder;
    input.autocomplete = 'off';
    input.style.cssText = `width:440px;height:64px;box-sizing:border-box;font-family:${FONT};font-size:${FONT_SIZE.body}px;`
      + `text-align:center;color:${CSS_COLORS.brown};background:${CSS_COLORS.cream};`
      + `border:3px solid ${CSS_COLORS.brown};border-radius:16px;outline:none;`;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) onEnter();
    });
    this.inputs.push(addCenteredDom(this, CONFIG.width / 2, y, input));
    return input;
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
      const onPick = () => (accounts.hasPin(user) ? this.showLogin(user) : this.enter(() => accounts.login(user)));
      this.layer.add(createButton(this, x, y, user.id, onPick, { width: 260, height: 100, primary: false }));
    });

    const max = CONFIG.user.maxUsers;
    if (accounts.isFull) {
      this.layer.add(createButton(this, width / 2, 560, '새 아이디 만들기', () => {
        showMessage(this, `아이디는 한 기기에 ${max}개까지 만들 수 있어요.\n만들어 둔 아이디 중에서 골라 주세요.`);
      }, { width: 340, lockText: `최대 ${max}개까지 만들 수 있어요` }));
    } else {
      this.layer.add(createButton(this, width / 2, 560, '새 아이디 만들기', () => this.showCreate(), { width: 340 }));
      if (accounts.getLegacy()) {
        this.layer.add(addText(this, width / 2, 478, '아이디를 만들기 전에 하던 게임이 남아 있어요. 새 아이디를 만들 때 그 게임을 이어서 할 수 있어요', 'small'));
      }
    }
  }

  // 비밀번호 확인. 틀리면 힌트를 보여 준다.
  showLogin(user) {
    this.clearLayer();
    const { width } = CONFIG;

    this.layer.add(addText(this, width / 2, 130, `${user.id}`, 'title'));
    this.layer.add(addText(this, width / 2, 210, `비밀번호 숫자 ${CONFIG.user.pinLength}자리를 넣어 주세요`, 'body'));
    const message = addText(this, width / 2, 380, '', 'small').setLineSpacing(6);
    this.layer.add(message);

    const submit = () => {
      if (this.enter(() => accounts.login(user, input.value))) return;
      input.value = '';
      message.setText(`⚠ 비밀번호가 달라요. 다시 넣어 주세요\n힌트: ${user.hint}`);
    };
    const input = this.addInput(300, '비밀번호', CONFIG.user.pinLength, submit, { pin: true });

    this.layer.add(createButton(this, width / 2 - 140, 600, '돌아가기', () => this.showList(), { width: 240, primary: false }));
    this.layer.add(createButton(this, width / 2 + 140, 600, '들어가기', submit, { width: 240 }));
  }

  // 새 아이디 만들기 1단계: 별명
  showCreate() {
    this.clearLayer();
    const { width } = CONFIG;

    this.layer.add(addText(this, width / 2, 130, '새 아이디 만들기', 'title'));
    this.layer.add(addText(this, width / 2, 210,
      `실제 이름이나 개인정보 대신 마음에 드는 별명을 지어 주세요 (최대 ${CONFIG.user.idMaxLength}글자)`, 'body'));
    this.layer.add(addText(this, width / 2, 250, '전화번호, 학교, 생일은 넣지 않아요', 'small'));
    const message = addText(this, width / 2, 395, '', 'small');
    this.layer.add(message);

    const submit = () => {
      const block = accounts.getCreateBlock(input.value);
      if (block) {
        message.setText(ID_HINTS[block]);
        return;
      }
      this.showSetPin(input.value.trim());
    };
    const input = this.addInput(330, '별명', CONFIG.user.idMaxLength, submit);

    this.layer.add(createButton(this, width / 2 - 140, 600, '돌아가기', () => this.showList(), { width: 240, primary: false }));
    this.layer.add(createButton(this, width / 2 + 140, 600, '다음', submit, { width: 240 }));
  }

  // 새 아이디 만들기 2단계: 비밀번호는 정해도 되고 정하지 않아도 된다
  showSetPin(newId) {
    this.clearLayer();
    const { width } = CONFIG;
    const { pinLength, hintMaxLength } = CONFIG.user;

    this.layer.add(addText(this, width / 2, 70, `${newId}의 비밀번호 정하기 (선택)`, 'title'));
    this.layer.add(addText(this, width / 2, 130,
      `다른 친구가 내 게임에 들어오지 못하게 하려면 숫자 ${pinLength}자리 비밀번호를 정해 주세요`, 'body'));
    this.layer.add(addText(this, width / 2, 168, '잊었을 때 떠올릴 수 있도록 힌트도 적어 주세요. 힌트에도 개인정보는 쓰지 않아요', 'small'));
    this.layer.add(addText(this, width / 2, 515, '비밀번호 없이 만들면 누구나 이 아이디를 눌러 들어올 수 있어요', 'small'));
    const message = addText(this, width / 2, 470, '', 'small');
    this.layer.add(message);

    const submit = () => {
      const block = accounts.getPinBlock(pin.value, pinAgain.value, hint.value);
      if (block) {
        message.setText(PIN_HINTS[block]);
        return;
      }
      this.finishCreate(newId, pin.value, hint.value);
    };
    const pin = this.addInput(240, `비밀번호 (숫자 ${pinLength}자리)`, pinLength, submit, { pin: true });
    const pinAgain = this.addInput(320, '비밀번호 한 번 더', pinLength, submit, { pin: true });
    const hint = this.addInput(400, `힌트 (최대 ${hintMaxLength}글자)`, hintMaxLength, submit);

    this.layer.add(createButton(this, width / 2 - 280, 610, '돌아가기', () => this.showCreate(), { width: 240, primary: false }));
    this.layer.add(createButton(this, width / 2, 610, '비밀번호 없이', () => this.finishCreate(newId), { width: 260, primary: false }));
    this.layer.add(createButton(this, width / 2 + 280, 610, '만들기', submit, { width: 240 }));
  }

  // 아이디를 만든다. 아직 옮기지 않은 예전 저장 데이터가 있으면 이 새 아이디로 이어서 할지 먼저 묻는다.
  finishCreate(newId, pin = null, hint = null) {
    const legacy = accounts.getLegacy();
    if (!legacy) {
      this.enter(() => accounts.create(newId, pin, hint));
      return;
    }
    this.clearLayer(); // 입력 칸(DOM)은 팝업을 가리므로 먼저 없앤다. 입력한 값은 이미 받아 두었다.
    // 예전 게임 요약: 첫 친구 이름과 친구 수, 사용자 레벨 (예전 데이터는 가장 높이 키운 단계가 레벨이 된다, state.load)
    const animals = Array.isArray(legacy.animals) ? legacy.animals : [];
    const top = animals.reduce((max, a) => Math.max(max, a.stage ?? 1), 1);
    const summary = animals.length
      ? `${animals[0].name}${animals.length > 1 ? ` 외 ${animals.length - 1}마리` : ''} · ${getUserLevel(top)?.label ?? ''}`
      : '입양 전';
    const create = (withLegacy) => {
      if (!this.enter(() => accounts.create(newId, pin, hint, withLegacy))) this.showList();
    };
    showConfirm(this, `아이디를 만들기 전에 하던 게임(${summary})이 있어요.\n이 아이디로 이어서 할까요?`, {
      primaryLabel: '이어서 할래요',
      secondaryLabel: '새로 시작할래요',
      onPrimary: () => create(true),
      onSecondary: () => create(false),
    });
  }

  // 아이디 만들기·들어가기를 시도하고, 되면 마을로 간다. 안 되면(비밀번호가 틀리면) false
  enter(attempt) {
    const ok = attempt();
    if (ok) {
      this.clearLayer();
      this.scene.start('VillageScene');
    }
    return Boolean(ok);
  }
}
