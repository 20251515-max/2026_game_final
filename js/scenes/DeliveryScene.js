import { CONFIG } from '../config/gameConfig.js';
import { getAnimal } from '../data/animalData.js';
import {
  MAP, HOUSE, POST_OFFICE, DOOR, START, OBSTACLES, OBSTACLE_SIZE, makeHouses, makeParcels,
} from '../data/deliveryData.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createTopBar } from '../ui/topBar.js';
import { showConfirm } from '../ui/popup.js';
import { createDPad } from '../ui/dpadView.js';
import {
  createGround, createHouse, createPostOffice, createObstacle, createParcel, createAnimalBadge,
} from '../ui/deliveryView.js';

// 택배 배달 (spec.md "택배 배달"). 방향키나 방향 버튼으로 마을을 돌아다니며, 우체국 문 앞에서 택배 3개를 받고
// 택배에 그려진 동물이 사는 집 문 앞으로 가면 배달된다. 다른 집이면 안내만 나오고 택배는 그대로 들고 있다.
// 집·우체국·나무·돌은 지나갈 수 없다. 목표 없이 제한 시간 동안 계속 배달하고, 배달 수 구간에 따라 포인트를 받는다.
const RULES = CONFIG.minigames.delivery;
const PLAYER_SIZE = 40; // 부딪힘 판정 크기 (정사각형)
const SIDE_X = 1135;
const SLOT_GAP = 72;

export class DeliveryScene extends Phaser.Scene {
  constructor() {
    super('DeliveryScene');
  }

  create() {
    this.remaining = RULES.timeLimit;
    this.delivered = 0;
    this.finished = false;
    this.carried = []; // 들고 있는 택배 (받을 동물 id)
    this.currentDoor = null; // 지금 서 있는 문 앞 (같은 문 앞에서는 한 번만 반응)

    createTopBar(this, () => this.confirmQuit());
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
    addText(this, SIDE_X, 245, '들고 있는 택배', 'small');
    this.slotLayer = this.add.container(0, 0);
    this.message = addText(this, SIDE_X, 375, '', 'small').setWordWrapWidth(260, true);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.pad = createDPad(this, SIDE_X, 570);

    this.say('우체국 문 앞에 가서\n택배를 받아요!');
    this.updateHud();
    this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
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
    this.carried = makeParcels(RULES.parcelsPerTrip);
    this.updateHud();
    this.say(`택배 ${this.carried.length}개를 받았어요.\n상자에 그려진 동물의 집으로!`);
  }

  visitHouse(house) {
    const name = getAnimal(house.species).name;
    if (this.carried.length === 0) {
      this.say(`${name}네 집이에요.\n먼저 우체국에서 택배를 받아요.`);
      return;
    }
    const index = this.carried.indexOf(house.species);
    if (index < 0) {
      this.say(`여기는 ${name}네 집이에요.\n택배에 그려진 동물을 다시 확인해요!`);
      return;
    }
    this.carried.splice(index, 1);
    this.delivered += 1;
    this.updateHud();
    this.tweens.add({ targets: house.view.face, y: house.view.face.y - 14, duration: 150, yoyo: true, repeat: 1 });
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
    this.timeText.setText(`${this.remaining}초`);
    this.countText.setText(`배달 ${this.delivered}개`);
    this.slotLayer.removeAll(true);
    this.carried.forEach((species, i) => {
      const x = SIDE_X + (i - (RULES.parcelsPerTrip - 1) / 2) * SLOT_GAP;
      this.slotLayer.add(createParcel(this, x, 300, species, 62));
    });
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 이동을 멈춘다.
  confirmQuit() {
    if (this.finished) return;
    this.time.paused = true;
    this.tweens.pauseAll();
    showConfirm(this, '지금 나가면 이번 게임의 포인트를 받을 수 없어요.\n마을로 돌아갈까요?', {
      primaryLabel: '계속하기',
      secondaryLabel: '마을로 돌아가기',
      onPrimary: () => {
        this.time.paused = false;
        this.tweens.resumeAll();
      },
      onSecondary: () => {
        this.finished = true; // 중도 포기: 이번 판 포인트 없음
        this.time.paused = false;
        this.scene.start('VillageScene');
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

  // 성공·실패 없이 배달 수 구간에 따라 포인트를 준다
  goToResult() {
    const tiers = RULES.rewardTiers;
    const reached = tiers.filter((t) => this.delivered >= t.min).pop();
    const next = tiers.find((t) => this.delivered < t.min);
    const reward = reached ? reached.points : 0;
    state.addPoints(reward);

    this.scene.start('ResultScene', {
      gameId: 'delivery',
      success: reward > 0,
      title: '배달 완료!',
      reward,
      reason: `택배를 ${this.delivered}개 배달했어요`,
      rewardNote: next ? `${next.min}개 이상 배달하면 ${next.points}P를 받을 수 있어요` : '최고 구간 포인트를 받았어요!',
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
