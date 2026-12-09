import { sound } from '../systems/sound.js';
import { CONFIG } from '../config/gameConfig.js';
import { getAnimal } from '../data/animalData.js';
import {
  MAP, HOUSE, POST_OFFICE, DOOR, START, OBSTACLES, OBSTACLE_SIZE, makeHouses, makeParcels,
} from '../data/deliveryData.js';
import { recordReward, bestRecordText } from '../systems/reward.js';
import { state } from '../systems/state.js';
import { COLORS, addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { createDPad } from '../ui/dpadView.js';
import {
  createGround, createHouse, createPostOffice, createObstacle, createParcel, createAnimalBadge,
} from '../ui/deliveryView.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

// 택배 배달 (spec.md "택배 배달"). 방향키나 방향 버튼으로 마을을 돌아다니며, 우체국 문 앞에서 택배 3개를 받고
// 택배에 그려진 동물이 사는 집 문 앞으로 가면 배달된다. 다른 집이면 안내만 나오고 택배는 그대로 들고 있다.
// 집·우체국·나무·돌은 지나갈 수 없다. 기록형: 목표 없이 제한 시간 동안 계속 배달하고, 배달 수가 기록이다.
const RULES = CONFIG.minigames.delivery;
const PLAYER_SIZE = 40; // 부딪힘 판정 크기 (정사각형)
const SIDE_X = 1135;
const SLOT_GAP = 72;
const PAD_Y = 570;
const PAD_GAP = 74; // dpadView.js와 같은 간격 (손가락 위치)

export class DeliveryScene extends Phaser.Scene {
  constructor() {
    super('DeliveryScene');
  }

  // data.tutorial: 튜토리얼(연습 모드) — 택배 1개만 배달, 시간 제한·보상·기록 없음
  create(data) {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'outdoor', [{ x: SIDE_X, y: 265, width: 270, height: 320 }]);
    this.tutorial = Boolean(data?.tutorial);
    this.perTrip = this.tutorial ? 1 : RULES.parcelsPerTrip;
    this.remaining = RULES.timeLimit;
    this.delivered = 0;
    this.finished = false;
    this.carried = []; // 들고 있는 택배 (받을 동물 id)
    this.currentDoor = null; // 지금 서 있는 문 앞 (같은 문 앞에서는 한 번만 반응)

    createTopBar(this, () => this.confirmQuit(), '나가기');
    createGround(this, MAP);

    // 막히는 곳: 집, 우체국, 나무, 돌 / 문 앞: 집과 우체국 아래 가운데
    this.blocks = [];
    this.doors = [];
    this.houses = makeHouses().map((h) => {
      const view = createHouse(this, h.x, h.y, h.species, HOUSE);
      this.blocks.push(rect(h.x, h.y, HOUSE.width, HOUSE.height));
      this.doors.push({ ...rect(h.x, h.y + HOUSE.height / 2 + DOOR.height / 2, DOOR.width, DOOR.height), house: { ...h, view } });
      return { ...h, view };
    });
    createPostOffice(this, POST_OFFICE.x, POST_OFFICE.y, POST_OFFICE);
    this.blocks.push(rect(POST_OFFICE.x, POST_OFFICE.y, POST_OFFICE.width, POST_OFFICE.height));
    this.doors.push({ ...rect(POST_OFFICE.x, POST_OFFICE.y + POST_OFFICE.height / 2 + DOOR.height / 2, DOOR.width, DOOR.height), postOffice: true });
    addText(this, POST_OFFICE.x, POST_OFFICE.y - POST_OFFICE.height / 2 + 14, '우체국', 'small'); // 지붕 위 글자
    OBSTACLES.forEach(({ type, x, y }) => {
      createObstacle(this, x, y, type, OBSTACLE_SIZE[type]);
      this.blocks.push(rect(x, y, OBSTACLE_SIZE[type].width, OBSTACLE_SIZE[type].height));
    });
    // 문 앞 표시
    const mats = this.add.graphics();
    this.doors.forEach((d) => mats.fillStyle(0xffffff, 0.35).fillRoundedRect(d.left, d.top, DOOR.width, DOOR.height, 10));

    // 내 동물
    const animal = state.animal;
    this.player = createAnimalBadge(this, START.x, START.y, animal.species, 70).setDepth(100);

    // 오른쪽: 남은 시간, 배달 수, 들고 있는 택배, 안내, 방향 버튼
    this.timeText = addText(this, SIDE_X, 140, '', 'title');
    this.countText = addText(this, SIDE_X, 195, '', 'body');
    if (!this.tutorial) addText(this, SIDE_X, 222, bestRecordText('delivery'), 'small');
    addText(this, SIDE_X, 245, '들고 있는 택배', 'small');
    this.slotLayer = this.add.container(0, 0);
    this.message = addText(this, SIDE_X, 375, '', 'small').setWordWrapWidth(260, true);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.pad = createDPad(this, SIDE_X, PAD_Y);

    this.say('우체국 문 앞에 가서\n택배를 받아요!');
    this.updateHud();
    this.guide = null;
    if (this.tutorial) {
      // 튜토리얼: 가야 할 문 앞을 분홍 테두리로 깜빡인다
      this.guide = new TutorialGuide(this, 'delivery', { barY: null }); // 안내는 오른쪽 안내 칸에
      this.doorMark = this.add.graphics().setDepth(50);
      this.tweens.add({ targets: this.doorMark, alpha: { from: 1, to: 0.25 }, duration: 500, yoyo: true, loop: -1 });
      this.say('방향 버튼으로 움직여\n우체국 문 앞에 가요');
      this.guide.tap(SIDE_X, PAD_Y - PAD_GAP);
      this.markDoor(this.doors.find((d) => d.postOffice));
      return;
    }
    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  markDoor(door) {
    this.doorMark.clear().lineStyle(6, COLORS.pink, 1).strokeRoundedRect(door.left - 6, door.top - 6, DOOR.width + 12, DOOR.height + 12, 14);
  }

  update(time, delta) {
    if (!this.canAct()) return;
    const dx = (this.cursors.right.isDown || this.pad.right ? 1 : 0) - (this.cursors.left.isDown || this.pad.left ? 1 : 0);
    const dy = (this.cursors.down.isDown || this.pad.down ? 1 : 0) - (this.cursors.up.isDown || this.pad.up ? 1 : 0);
    if (dx || dy) {
      const step = (RULES.moveSpeed * delta) / 1000 / (dx && dy ? Math.SQRT2 : 1);
      this.moveBy(dx * step, 0);
      this.moveBy(0, dy * step);
    }
    this.checkDoor();
  }

  // 한 축씩 움직이고, 막히는 곳에 들어가면 그 축만 되돌린다 (벽을 따라 미끄러지듯 움직인다)
  moveBy(dx, dy) {
    const half = PLAYER_SIZE / 2;
    const x = Phaser.Math.Clamp(this.player.x + dx, MAP.left + half, MAP.right - half);
    const y = Phaser.Math.Clamp(this.player.y + dy, MAP.top + half, MAP.bottom - half);
    const me = rect(x, y, PLAYER_SIZE, PLAYER_SIZE);
    if (this.blocks.some((b) => overlaps(me, b))) return;
    this.player.setPosition(x, y);
  }

  checkDoor() {
    const door = this.doors.find((d) => contains(d, this.player.x, this.player.y)) || null;
    if (door === this.currentDoor) return;
    this.currentDoor = door;
    if (!door) return;
    if (door.postOffice) this.visitPostOffice();
    else this.visitHouse(door.house);
  }

  visitPostOffice() {
    if (this.carried.length > 0) {
      this.say('아직 배달할 택배가 남았어요!');
      return;
    }
    this.carried = makeParcels(this.perTrip);
    sound.play('parcel');
    this.updateHud();
    this.say(`택배 ${this.carried.length}개를 받았어요.\n상자에 그려진 동물의 집으로!`);
    if (this.tutorial) {
      const target = this.doors.find((d) => d.house?.species === this.carried[0]);
      this.say(`택배를 받았어요!\n상자에 그려진 ${getAnimal(this.carried[0]).name}네\n집 문 앞으로 가요`);
      this.guide.hideHand();
      this.markDoor(target);
    }
  }

  visitHouse(house) {
    const name = getAnimal(house.species).name;
    if (this.carried.length === 0) {
      this.say(`${name}네 집이에요.\n먼저 우체국에서 택배를 받아요.`);
      return;
    }
    const index = this.carried.indexOf(house.species);
    if (index < 0) {
      sound.play('wrong');
      this.say(`여기는 ${name}네 집이에요.\n택배에 그려진 동물을 다시 확인해요!`);
      return;
    }
    this.carried.splice(index, 1);
    sound.play('deliver');
    this.delivered += 1;
    this.updateHud();
    this.tweens.add({ targets: house.view.face, y: house.view.face.y - 14, duration: 150, yoyo: true, repeat: 1 });
    if (this.tutorial) {
      this.say(`${name}에게 배달했어요! 고마워~`);
      this.finished = true;
      this.doorMark.setVisible(false);
      this.guide.complete();
      return;
    }
    this.say(`${name}에게 배달했어요! 고마워~${this.carried.length === 0 ? '\n우체국에서 택배를 더 받아요.' : ''}`);
  }

  say(text) {
    this.message.setText(text);
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish();
  }

  updateHud() {
    this.timeText.setText(this.tutorial ? '연습' : `${this.remaining}초`);
    this.countText.setText(`배달 ${this.delivered}개`);
    this.slotLayer.removeAll(true);
    this.carried.forEach((species, i) => {
      const x = SIDE_X + (i - (this.perTrip - 1) / 2) * SLOT_GAP;
      this.slotLayer.add(createParcel(this, x, 300, species, 62));
    });
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 이동을 멈춘다.
  confirmQuit() {
    if (this.finished) return;
    if (this.tutorial) { // 튜토리얼은 잃을 것이 없어 바로 나간다
      this.finished = true;
      this.scene.start('MinigameCenterScene');
      return;
    }
    this.time.paused = true;
    this.tweens.pauseAll();
    showQuitConfirm(this, {
      onContinue: () => {
        this.time.paused = false;
        this.tweens.resumeAll();
      },
      onLeave: (target) => {
        this.finished = true; // 중도 포기: 이번 판 포인트 없음
        this.time.paused = false;
        this.scene.start(target);
      },
    });
  }

  // 시간이 끝났을 때 (한 판에 한 번)
  finish() {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();
    this.goToResult();
  }

  // 기록형 보상 (systems/reward.js): 배달 수 구간 + 새 기록 보너스, 최고 기록 저장
  goToResult() {
    const { reward, title, note } = recordReward('delivery', this.delivered);
    state.addPoints(reward);
    this.scene.start('ResultScene', {
      gameId: 'delivery',
      success: reward > 0,
      title,
      reward,
      reason: `택배를 ${this.delivered}개 배달했어요`,
      rewardNote: note,
    });
  }
}

// 가운데 (x, y)와 크기로 만든 사각형
function rect(x, y, width, height) {
  return { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 };
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function contains(r, x, y) {
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}
