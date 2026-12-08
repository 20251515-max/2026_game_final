import { CONFIG } from '../config/gameConfig.js';
import { state } from '../systems/state.js';
import { getStatusMood } from '../systems/care.js';
import { createAnimal, STAGE_SCALE } from './animalView.js';
import { createBubble } from './bubbleView.js';
import { COLORS, addText } from './theme.js';

// 우리 집에서 함께 사는 친구들 (spec.md "여러 마리와 동물 도감", design.md "동물 도감과 여러 마리")
// 친구마다 걷기·쉬기·놀기를 스스로 고르고, 가끔 두 친구가 만나 마주 보고 함께 논다. 누르면 그 친구를 고른다.
const HOME_SCALE = 0.6; // 6마리가 한 방에 들어가도록 단계 크기(STAGE_SCALE)에 곱한다
const FEET = 80; // 동물 가운데에서 발끝까지 (animalView.js의 몸 반지름, 크기 1 기준)
const HEAD = 224; // 동물 가운데에서 머리 꼭대기까지 (크기 1 기준, 그림 위쪽 끝)
// 친구 가운데가 다닐 수 있는 바닥. 왼쪽 위 상태 판(오른쪽 끝 450, 아래 350) 앞에서는 머리가 판 아래에 오도록 내려간다
const AREA = { left: 110, right: 1190, top: 380, bottom: 520, panelRight: 540, panelBottom: 360 };
const WALK_SPEED = 70; // 초당 px
const ACTION_DELAY = [3000, 6000]; // 혼자 하는 행동을 다시 고르기까지(ms)
const MEET_DELAY = [10000, 15000]; // 두 친구가 만나기까지(ms)
const MEET_GAP = 90; // 마주 볼 때 가운데에서 떨어진 거리
const SECOND_BUBBLE_LIFT = 50; // 두 번째 말풍선을 위로 올려 첫 번째와 겹치지 않게
const MEET_TIME = 2600; // 만나서 함께 노는 시간(ms)
const MEET_GIVE_UP = 8000; // 한 친구가 오지 못하면 만남을 그만두는 시간(ms)
const REACTION_TIME = 2000; // 돌봄 반응 표정과 말풍선이 보이는 시간(ms)
// 성장 연출의 별: 방 위쪽 가운데(벽)에 크게 보여 준다. 친구 머리 위는 상태 판과 겹칠 수 있어서
const STAR_ROW = { y: 210, gap: 80, scale: 1.8 };
const STAR_COLOR = '#F6B53D';
const MEET_TALKS = [['같이 놀자!', '좋아!'], ['안녕!', '반가워!'], ['뭐 하고 있어?', '나도 같이 할래!']];

const between = ([min, max]) => min + Math.random() * (max - min);

// 상태 판 앞을 피해 바닥 안으로 맞춘다. scale: 친구 크기 (클수록 머리가 높아 판 앞에서 더 내려간다)
function clampToArea(x, y, scale) {
  const cx = Phaser.Math.Clamp(x, AREA.left, AREA.right);
  const top = cx < AREA.panelRight ? Math.max(AREA.top, AREA.panelBottom + HEAD * scale) : AREA.top;
  return { x: cx, y: Phaser.Math.Clamp(y, Math.min(top, AREA.bottom), AREA.bottom) };
}

function randomSpot(scale) {
  return clampToArea(between([AREA.left, AREA.right]), between([AREA.top, AREA.bottom]), scale);
}

export class RoomFriends {
  // onSelect(index): 친구를 눌렀을 때
  constructor(scene, selectedIndex, onSelect) {
    this.scene = scene;
    this.onSelect = onSelect;
    this.nextMeetAt = scene.time.now + between(MEET_DELAY);
    const count = state.animals.length;
    // 처음 자리: 바닥을 친구 수만큼 나눠 겹치지 않게 놓는다
    this.friends = state.animals.map((animal, index) => {
      const spot = clampToArea(AREA.left + (index + 0.5) * ((AREA.right - AREA.left) / count) + between([-30, 30]),
        between([AREA.top, AREA.bottom]), HOME_SCALE * STAGE_SCALE[animal.stage]);
      return this.createFriend(animal, index, spot);
    });
    this.select(selectedIndex, false);
  }

  createFriend(animal, index, spot) {
    const { scene } = this;
    const scale = HOME_SCALE * STAGE_SCALE[animal.stage];
    const root = scene.add.container(spot.x, spot.y);
    // 고른 친구 발밑의 분홍 동그라미
    const ring = scene.add.graphics()
      .fillStyle(COLORS.pink, 0.45).fillEllipse(0, FEET * scale, 170 * scale, 50 * scale)
      .lineStyle(4, 0xf283a9, 1).strokeEllipse(0, FEET * scale, 170 * scale, 50 * scale)
      .setVisible(false);
    const view = createAnimal(scene, 0, 0, animal.species,
      { scale, mood: getStatusMood(animal), outfit: animal.outfit, stage: animal.stage });
    // 누르는 자리: 머리 꼭대기부터 발끝까지
    const zone = scene.add.zone(0, ((FEET - HEAD) / 2) * scale, 200 * scale, (FEET + HEAD) * scale).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.select(index, true));
    root.add([ring, view, zone]);

    const friend = { index, animal, root, ring, view, scale, mode: 'idle', target: null, nextAt: scene.time.now + between(ACTION_DELAY), busyUntil: 0, bubble: null, moodTimer: null };
    this.updateDepth(friend);
    return friend;
  }

  // 아래쪽(앞)에 있는 친구가 앞에 보인다. 가구(-0.5)보다 앞, 상태 판(2)보다 뒤
  updateDepth(friend) {
    friend.root.setDepth(friend.root.y / 1000);
  }

  select(index, byPress) {
    this.selected = index;
    this.friends.forEach((f) => f.ring.setVisible(f.index === index));
    if (byPress) this.onSelect(index);
  }

  get selectedFriend() {
    return this.friends[this.selected];
  }

  // 오른쪽(1)·왼쪽(-1)을 본다
  face(friend, dir) {
    friend.view.scaleX = Math.abs(friend.view.scaleX) * dir;
  }

  hop(friend, times) {
    this.scene.tweens.killTweensOf(friend.view);
    friend.view.y = 0;
    this.scene.tweens.add({ targets: friend.view, y: -24, duration: 180, yoyo: true, repeat: times - 1, ease: 'Quad.easeOut' });
  }

  walkTo(friend, spot, mode = 'walk') {
    friend.mode = mode;
    friend.target = clampToArea(spot.x, spot.y, friend.scale);
    if (friend.target.x !== friend.root.x) this.face(friend, friend.target.x > friend.root.x ? 1 : -1);
  }

  // 친구 머리 위에 따로 뜨는 말풍선. 화면 밖으로 나가지 않게 옮기고 꼬리는 친구를 가리킨다. lift: 더 위로 올릴 거리
  say(friend, message, duration, lift = 0) {
    if (friend.bubble) friend.bubble.destroy();
    const text = addText(this.scene, 0, 0, message, 'body').setLineSpacing(6);
    const width = Math.max(150, text.width + 44);
    const height = text.height + 34;
    const headY = friend.root.y - HEAD * friend.scale - lift;
    const x = Phaser.Math.Clamp(friend.root.x, width / 2 + 10, CONFIG.width - width / 2 - 10);
    const tip = Phaser.Math.Clamp(friend.root.x - x, -width / 2 + 25, width / 2 - 25);
    const bubble = createBubble(this.scene, x, Math.max(headY - height / 2 - 30, 100 + height / 2), width, height, { tailX: tip * 0.6, tailTipX: tip })
      .setDepth(3);
    bubble.add(text);
    friend.bubble = bubble;
    this.scene.time.delayedCall(duration, () => {
      if (friend.bubble !== bubble) return;
      bubble.destroy();
      friend.bubble = null;
    });
  }

  // 잠깐 표정을 바꿨다가 상태 표정으로 돌아온다
  showMood(friend, mood, duration) {
    if (friend.moodTimer) friend.moodTimer.remove();
    friend.view.setMood(mood);
    friend.moodTimer = this.scene.time.delayedCall(duration, () => {
      friend.view.setMood(getStatusMood(friend.animal));
      friend.moodTimer = null;
    });
  }

  // 돌봄·꾸미기 반응: 고른 친구가 멈춰서 표정과 말풍선으로 답한다
  react(mood, message) {
    const friend = this.selectedFriend;
    friend.mode = 'idle';
    friend.busyUntil = this.scene.time.now + REACTION_TIME;
    friend.nextAt = friend.busyUntil + between(ACTION_DELAY);
    this.showMood(friend, mood, REACTION_TIME);
    this.say(friend, message, REACTION_TIME);
  }

  setOutfit(outfitId) {
    this.selectedFriend.view.setOutfit(outfitId);
  }

  // 성장 (design.md "우리 집"): 방 위쪽 가운데에 친구의 별이 나타나 빈 별(☆)이 하나씩 채워지고(★),
  // 친구가 반짝 사라졌다가 새 단계의 모습(그림 animal_{종}_lv{단계})과 크기로 나타난다
  grow(from, to, onComplete) {
    const { scene } = this;
    const friend = this.selectedFriend;
    friend.busyUntil = Infinity;
    if (friend.bubble) friend.bubble.destroy();
    friend.bubble = null;

    const count = CONFIG.stages.length;
    const stars = Array.from({ length: count }, (_, i) => {
      const star = addText(scene, CONFIG.width / 2 + (i - (count - 1) / 2) * STAR_ROW.gap, STAR_ROW.y, i < from ? '★' : '☆', 'title', STAR_COLOR);
      return star.setStroke('#6B5446', 6).setScale(STAR_ROW.scale).setDepth(300);
    });
    const newStars = stars.slice(from, to);
    newStars.forEach((star, i) => {
      scene.time.delayedCall(400 + i * 400, () => {
        star.setText('★').setScale(0);
        scene.tweens.add({ targets: star, scale: STAR_ROW.scale, duration: 400, ease: 'Back.easeOut' });
      });
    });

    // 별이 채워진 뒤 새 모습으로 바뀐다
    scene.time.delayedCall(400 + newStars.length * 400 + 300, () => {
      const scale = HOME_SCALE * STAGE_SCALE[to];
      const facing = Math.sign(friend.view.scaleX) || 1;
      scene.tweens.add({
        targets: friend.view,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          friend.view.destroy();
          const { animal } = friend;
          friend.view = createAnimal(scene, 0, 0, animal.species, { scale, mood: 'happy', outfit: animal.outfit, stage: to });
          friend.view.setScale(facing * scale * 0.6, scale * 0.6).setAlpha(0);
          friend.root.addAt(friend.view, 1); // 분홍 동그라미 앞, 누르는 자리 뒤
          friend.scale = scale;
          const spot = clampToArea(friend.root.x, friend.root.y, scale); // 커진 머리가 상태 판에 가리지 않게
          friend.root.setPosition(spot.x, spot.y);
          this.updateDepth(friend);
          scene.tweens.add({
            targets: friend.view,
            alpha: 1,
            scaleX: facing * scale,
            scaleY: scale,
            duration: 600,
            ease: 'Back.easeOut',
            onComplete: () => scene.time.delayedCall(500, onComplete),
          });
        },
      });
    });
  }

  update(time, delta) {
    this.friends.forEach((friend) => this.updateFriend(friend, time, delta));
    if (this.friends.length > 1 && time >= this.nextMeetAt) this.startMeet(time);
    if (this.meeting) this.updateMeet(time);
  }

  updateFriend(friend, time, delta) {
    if (time < friend.busyUntil) return;
    if (friend.target && (friend.mode === 'walk' || friend.mode === 'meet')) {
      const { root, target } = friend;
      const step = (WALK_SPEED * delta) / 1000;
      const dist = Phaser.Math.Distance.Between(root.x, root.y, target.x, target.y);
      if (dist <= step) {
        root.setPosition(target.x, target.y);
        friend.target = null;
        if (friend.mode === 'walk') {
          friend.mode = 'idle';
          friend.nextAt = time + between(ACTION_DELAY);
        } else {
          friend.mode = 'arrived';
        }
      } else {
        root.x += ((target.x - root.x) / dist) * step;
        root.y += ((target.y - root.y) / dist) * step;
      }
      this.updateDepth(friend);
      return;
    }
    if (friend.mode !== 'idle' || time < friend.nextAt) return;

    // 혼자 하는 행동: 걷기(절반), 쉬기, 놀기
    const roll = Math.random();
    if (roll < 0.5) {
      this.walkTo(friend, randomSpot(friend.scale));
      return;
    }
    if (roll < 0.75) {
      this.hop(friend, 2); // 놀기: 통통 뛴다
    } else {
      // 쉬기: 숨 쉬듯 살짝 움직인다
      this.scene.tweens.killTweensOf(friend.view);
      friend.view.y = 0;
      this.scene.tweens.add({ targets: friend.view, y: -4, duration: 700, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    }
    friend.nextAt = time + between(ACTION_DELAY);
  }

  // 쉬고 있는 두 친구를 골라 가운데에서 만나게 한다
  startMeet(time) {
    this.nextMeetAt = time + between(MEET_DELAY);
    if (this.meeting) return;
    const free = Phaser.Utils.Array.Shuffle(this.friends.filter((f) => time >= f.busyUntil && (f.mode === 'idle' || f.mode === 'walk')));
    if (free.length < 2) return;
    const [a, b] = free;
    const centerX = Phaser.Math.Clamp((a.root.x + b.root.x) / 2, AREA.left + MEET_GAP, AREA.right - MEET_GAP);
    const scale = Math.max(a.scale, b.scale);
    const y = clampToArea(centerX - MEET_GAP, (a.root.y + b.root.y) / 2, scale).y; // 왼쪽 친구 자리도 상태 판 앞을 피한다
    this.walkTo(a, { x: centerX - MEET_GAP, y }, 'meet');
    this.walkTo(b, { x: centerX + MEET_GAP, y }, 'meet');
    this.meeting = { a, b, x: centerX, y, giveUpAt: time + MEET_GIVE_UP, playing: false };
  }

  updateMeet(time) {
    const { a, b } = this.meeting;
    if (this.meeting.playing) return;
    // 돌봄 반응 등으로 한 친구가 빠지면 만남을 그만둔다
    const stillGoing = (f) => f.mode === 'meet' || f.mode === 'arrived';
    if (!stillGoing(a) || !stillGoing(b) || time > this.meeting.giveUpAt) {
      [a, b].forEach((f) => {
        if (stillGoing(f)) {
          f.mode = 'idle';
          f.target = null;
          f.nextAt = time + between(ACTION_DELAY);
        }
      });
      this.meeting = null;
      return;
    }
    if (a.mode === 'arrived' && b.mode === 'arrived') this.playTogether(time);
  }

  // 마주 보고, 기쁜 표정으로 말을 주고받고, 하트와 함께 통통 뛴다
  playTogether(time) {
    const { a, b, x, y } = this.meeting;
    this.meeting.playing = true;
    const [first, second] = Phaser.Utils.Array.GetRandom(MEET_TALKS);
    this.face(a, 1);
    this.face(b, -1);
    [a, b].forEach((f) => {
      f.busyUntil = time + MEET_TIME;
      this.showMood(f, 'happy', MEET_TIME);
      this.hop(f, 2);
    });
    this.say(a, first, MEET_TIME);
    this.scene.time.delayedCall(400, () => this.say(b, second, MEET_TIME - 400, SECOND_BUBBLE_LIFT));

    const heart = addText(this.scene, x, y - HEAD * Math.min(a.scale, b.scale) * 0.6, '♥', 'title', '#F283A9')
      .setStroke('#FFFFFF', 6).setDepth(3);
    this.scene.tweens.add({ targets: heart, y: heart.y - 40, alpha: 0, duration: MEET_TIME, onComplete: () => heart.destroy() });

    this.scene.time.delayedCall(MEET_TIME, () => {
      [a, b].forEach((f) => {
        f.mode = 'idle';
        f.nextAt = this.scene.time.now + between(ACTION_DELAY);
      });
      this.meeting = null;
    });
  }
}
