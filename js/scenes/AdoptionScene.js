import { sound } from '../systems/sound.js';
import { CONFIG, getStage, getUserLevel } from '../config/gameConfig.js';
import { ANIMALS, getAnimal } from '../data/animalData.js';
import { state } from '../systems/state.js';
import { addCenteredDom } from '../systems/renderScale.js';
import { CSS_COLORS, FONT, FONT_SIZE, addText, drawPanel } from '../ui/theme.js';
import { createButton, makePressable } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showMessage } from '../ui/popup.js';
import { createAnimal } from '../ui/animalView.js';
import { createBanner } from '../ui/banner.js';
import { drawAdoptionBackground, drawAdoptionCard } from '../ui/adoptionView.js';

// 입양소 동물 카드 (높이 300). 동물이 6종이어도 화면 너비(1280) 안에 들어가는 크기
const CARD = { width: 190, gap: 12, animalScale: 0.55 };

export class AdoptionScene extends Phaser.Scene {
  constructor() {
    super('AdoptionScene');
  }

  create() {
    drawAdoptionBackground(this);
    createTopBar(this, () => this.scene.start('VillageScene'));
    this.layer = this.add.container(0, 0);
    this.nameInput = null;
    this.showSelect();
  }

  clearLayer() {
    this.layer.removeAll(true);
    if (this.nameInput) {
      this.nameInput.destroy();
      this.nameInput = null;
    }
  }

  // 동물 고르기. picking: 입양할 친구를 고르는 중(처음 입양 또는 새 친구 입양), 아니면 구경과 도감·새 친구 입양 버튼
  showSelect(picking = !state.animal) {
    this.clearLayer();
    const { width } = CONFIG;
    const isFirst = !state.animal;
    let selectedId = null;

    this.layer.add(createBanner(this, width / 2, 158, '입양소'));
    let subtitle = '마을의 다른 동물 친구들을 구경해 보세요';
    if (picking) subtitle = isFirst ? '함께 지낼 동물 친구를 골라 주세요' : '새로 함께 지낼 친구를 골라 주세요';
    this.layer.add(addText(this, width / 2, 215, subtitle, 'body').setStroke('#FFFFFF', 6)); // 입양소 배경 그림 위에서도 읽히게

    // 동물 수에 맞춰 카드를 한 줄로 가운데 정렬한다 (6종까지 한 화면에 들어간다)
    const cards = ANIMALS.map((animal, i) => {
      const card = this.add.container(width / 2 + (i - (ANIMALS.length - 1) / 2) * (CARD.width + CARD.gap), 390);
      const frame = this.add.graphics();
      card.add(frame);
      // 그 종의 우리 친구 카드는 가장 많이 자란 친구의 단계와 의상으로 보여 준다.
      // 같은 종은 한 마리만 입양하므로 새 친구를 고를 때 우리 친구 카드는 흐리게 두고 고를 수 없다.
      // (3마리 규칙 때 같은 종을 둘 입양한 예전 저장 데이터는 "외 1"로 보인다)
      const friends = state.animals.filter((a) => a.species === animal.id);
      const shown = friends.reduce((top, a) => (!top || a.stage > top.stage ? a : top), null);
      card.add(createAnimal(this, 0, 0, animal.id, shown
        ? { scale: CARD.animalScale, stage: shown.stage, outfit: shown.outfit }
        : { scale: CARD.animalScale }));
      card.add(shown
        ? addText(this, 0, 110, `우리 친구 ${getStage(shown.stage).label}\n${shown.name}${friends.length > 1 ? ` 외 ${friends.length - 1}` : ''}`, 'small')
        : addText(this, 0, 110, animal.name, 'body'));
      const check = addText(this, 0, -140, '✓ 선택', 'small').setVisible(false);
      card.add(check);

      card.drawFrame = (selected) => {
        drawAdoptionCard(frame, CARD.width, 300, selected);
        check.setVisible(selected);
      };
      card.drawFrame(false);

      if (picking && shown) card.setAlpha(0.5);
      if (picking && !shown) {
        makePressable(card, CARD.width, 300, () => {
          selectedId = animal.id;
          cards.forEach((c, j) => c.drawFrame(ANIMALS[j].id === selectedId));
          confirm.setAlpha(1);
        });
      }
      this.layer.add(card);
      return card;
    });

    if (!picking) {
      this.layer.add(createButton(this, width / 2 - 170, 630, '동물 도감', () => this.scene.start('DexScene'), { width: 300, primary: false }));
      // 입양 한도는 사용자 레벨이 정한다 (gameConfig.js userLevels)
      const block = state.getAdoptBlock();
      const next = getUserLevel(state.userLevel + 1);
      const lockText = { full: `친구는 ${state.maxAnimals}마리까지`, level: `${next?.label}부터 더 만나요` }[block] ?? null;
      this.layer.add(createButton(this, width / 2 + 170, 630, '새 친구 입양', () => {
        if (block === 'full') showMessage(this, `친구는 ${state.maxAnimals}마리까지 함께 지낼 수 있어요.`);
        else if (block === 'level') showMessage(this, `${next.label}부터 친구를 ${next.maxAnimals}마리까지 만날 수 있어요.\n미니게임을 하면 레벨이 올라요.`);
        else this.showSelect(true);
      }, { width: 300, lockText }));
      return;
    }

    const confirmX = isFirst ? width / 2 : width / 2 + 170;
    const confirm = createButton(this, confirmX, 630, '이 친구로 할래요', () => {
      if (!selectedId) {
        showMessage(this, '먼저 동물 친구를 골라 주세요.');
        return;
      }
      this.showNaming(selectedId);
    }, { width: 300 });
    confirm.setAlpha(0.5);
    this.layer.add(confirm);
    if (!isFirst) {
      this.layer.add(createButton(this, width / 2 - 170, 630, '돌아가기', () => this.showSelect(false), { width: 300, primary: false }));
    }
  }

  // 이름 짓기
  showNaming(speciesId) {
    this.clearLayer();
    const { width } = CONFIG;
    const max = CONFIG.nameMaxLength;

    // 입양 증명서처럼 보이는 판
    this.layer.add(drawPanel(this.add.graphics(), width / 2 - 360, 114, 720, 466));
    this.layer.add(createAnimal(this, width / 2, 290, speciesId, { scale: 0.75, mood: 'happy' }));
    this.layer.add(addText(this, width / 2, 420, `${getAnimal(speciesId).name}의 이름을 지어 주세요 (최대 ${max}글자)`, 'body'));

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = max;
    input.placeholder = '이름';
    input.style.cssText = `width:360px;height:64px;box-sizing:border-box;font-family:${FONT};font-size:${FONT_SIZE.body}px;`
      + `text-align:center;color:${CSS_COLORS.brown};background:${CSS_COLORS.cream};`
      + `border:3px solid ${CSS_COLORS.brown};border-radius:16px;outline:none;`;
    this.nameInput = addCenteredDom(this, width / 2, 490, input);

    const hint = addText(this, width / 2, 548, '', 'small');
    this.layer.add(hint);

    const submit = () => {
      const name = input.value.trim();
      if (name.length === 0) {
        hint.setText('⚠ 이름을 입력해 주세요');
        return;
      }
      if (Array.from(name).length > max) {
        hint.setText(`⚠ 이름은 ${max}글자까지 지을 수 있어요`);
        return;
      }
      // 입력 칸은 캔버스 위에 떠 있어 팝업에 가려지지 않으므로 먼저 없앤다
      this.nameInput.destroy();
      this.nameInput = null;
      const isFirst = !state.animal;
      state.adopt(speciesId, name);
      sound.play('adopt');
      if (isFirst) {
        showMessage(this, `${name}${withParticle(name)} 가족이 되었어요!\n이제 마을의 모든 곳을 이용할 수 있어요.`,
          () => this.scene.start('VillageScene'));
      } else {
        showMessage(this, `${name}${withParticle(name)} 가족이 되었어요!\n이제 우리 집에서 함께 지내요.`,
          () => this.scene.start('HomeScene'));
      }
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) submit();
    });

    this.layer.add(createButton(this, width / 2 - 140, 640, '다시 고르기', () => this.showSelect(true), { width: 240, primary: false }));
    this.layer.add(createButton(this, width / 2 + 140, 640, '입양하기', submit, { width: 240 }));
  }
}

// 받침이 있으면 '과', 없으면 '와'. 한글이 아니면 '와(과)'
function withParticle(name) {
  const code = name.charCodeAt(name.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return '와(과)';
  return (code - 0xac00) % 28 === 0 ? '와' : '과';
}
