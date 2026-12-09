import { sound } from '../systems/sound.js';
import { CONFIG } from '../config/gameConfig.js';
import { ANIMALS } from '../data/animalData.js';
import { INTRO_LINES, ROUNDS, TUTORIAL_ROUNDS, SPOTS, makeTarget } from '../data/partyData.js';
import { roundReward } from '../systems/reward.js';
import { state } from '../systems/state.js';
import { addText } from '../ui/theme.js';
import { createButton } from '../ui/button.js';
import { createTopBar } from '../ui/topBar.js';
import { showQuitConfirm } from '../ui/popup.js';
import { createAnimal } from '../ui/animalView.js';
import { createBubble } from '../ui/bubbleView.js';
import { showDialogue } from '../ui/dialogueView.js';
import { makeDraggable } from '../ui/dragHelper.js';
import { SPOT_SIZE, createRoom, createTable, createSpot, createProp } from '../ui/partyView.js';
import { playConfetti } from '../ui/effectsView.js';
import { TutorialGuide } from '../ui/tutorialGuide.js';
import { drawMinigameBackdrop } from '../ui/minigameBackdropView.js';

// 생일파티 (spec.md "생일파티"). 동물 친구의 인사와 설명(대화) → 라운드마다 원하는 파티 모습을 잠깐 보여 주고(show)
// → 기억한 대로 소품을 끌어다 자리에 놓고 [다 꾸몄어요](build) → 맞으면 다음 라운드, 틀리면 틀린 자리를 알려 주고 다시 보여 준다.
// 3라운드를 모두 맞히면 축하 연출 뒤 성공.
const RULES = CONFIG.minigames.party;
const REACTION_MS = 1300; // 맞음·틀림을 보여 주는 시간
const CELEBRATE_MS = 3000; // 축하 연출 시간

// 화면 배치: 왼쪽 방(벽·탁자·바닥 자리), 아래 소품 선반, 오른쪽 라운드·시간·안내·동물 친구·[다 꾸몄어요]
const ROOM = { x: 470, y: 345, width: 860, height: 470 };
const SHELF = { x: 470, y: 645, width: 860, height: 110 };
const SIDE_X = 1085;
const DONE_Y = 650;

export class BirthdayPartyScene extends Phaser.Scene {
  constructor() {
    super('BirthdayPartyScene');
  }

  // data.tutorial: 튜토리얼(연습 모드) — 대화 없이 소품 2개 1라운드, 시간 제한·보상 없음
  create(data) {
    // 단색 대신 장소 그림 뒷배경 + 글자 뒤 크림 판 (가장 먼저 그려 맨 뒤에 둔다)
    drawMinigameBackdrop(this, 'indoor', [{ x: SIDE_X, y: 162, width: 240, height: 110 }]);
    this.tutorial = Boolean(data?.tutorial);
    this.rounds = this.tutorial ? TUTORIAL_ROUNDS : ROUNDS;
    this.remaining = RULES.timeLimit;
    this.round = 0;
    this.cleared = 0; // 맞힌 라운드 수
    this.perfect = true; // 한 번도 틀리지 않으면(다시 보여 주기 없음) 완벽
    this.finished = false;
    this.phase = 'intro'; // intro → show → build → check → (show | 다음 라운드 | 축하)
    this.placed = {}; // { 자리 id: 놓은 소품 }
    this.shelfItems = [];
    this.timer = null;

    createTopBar(this, () => this.confirmQuit(), '나가기');

    // 방과 자리
    createRoom(this, ROOM);
    createTable(this, ROOM.x, 395);
    this.spots = {};
    SPOTS.forEach((spot) => { this.spots[spot.id] = createSpot(this, spot.x, spot.y); });
    this.showLayer = this.add.container(0, 0).setDepth(50); // 정답 모습
    const shelf = this.add.graphics();
    shelf.fillStyle(0xf3e3c8, 1).fillRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);
    shelf.lineStyle(3, 0x7a5c48, 1).strokeRoundedRect(SHELF.x - SHELF.width / 2, SHELF.y - SHELF.height / 2, SHELF.width, SHELF.height, 20);

    // 오른쪽
    this.roundText = addText(this, SIDE_X, 135, '', 'body');
    this.timeText = addText(this, SIDE_X, 185, '', 'title');
    const bubble = createBubble(this, SIDE_X, 290, 290, 120);
    this.message = addText(this, 0, 0, '', 'small').setWordWrapWidth(260, true);
    bubble.add(this.message);
    this.species = Phaser.Utils.Array.GetRandom(ANIMALS).id;
    this.friend = createAnimal(this, SIDE_X, 545, this.species, { scale: 0.55 });
    this.doneButton = createButton(this, SIDE_X, DONE_Y, '다 꾸몄어요', () => this.check(), { width: 260 });
    this.updateHud();

    this.guide = null;
    this.guideKey = null;
    if (this.tutorial) {
      this.guide = new TutorialGuide(this, 'party', { barY: null }); // 안내는 동물 친구 말풍선으로
      this.startGame();
      return;
    }
    showDialogue(this, { species: this.species, lines: INTRO_LINES, onDone: () => this.startGame() });
  }

  startGame() {
    if (!this.tutorial) this.timer = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
    this.startRound(0);
  }

  update() {
    if (this.guide && !this.finished) this.updateGuide();
  }

  // 튜토리얼: 꾸미는 동안 아직 안 놓은 소품을 자리로 끄는 손가락, 다 놓으면 [다 꾸몄어요]를 누르는 손가락
  updateGuide() {
    let key = this.phase;
    let todo = null;
    if (this.phase === 'build') {
      todo = SPOTS.find((s) => this.target[s.id] && this.placed[s.id]?.propId !== this.target[s.id]);
      key = todo ? `drag:${todo.id}` : 'done';
    }
    if (key === this.guideKey) return;
    this.guideKey = key;
    if (todo) {
      const item = this.shelfItems.find((i) => i.propId === this.target[todo.id]);
      this.message.setText('기억한 대로 소품을 끌어다\n자리에 놓아 줘!');
      this.guide.drag({ x: item.x, y: item.y }, { x: todo.x, y: todo.y });
    } else if (key === 'done') {
      this.message.setText('다 놓았으면\n[다 꾸몄어요]를 눌러 줘!');
      this.guide.tap(SIDE_X, DONE_Y);
    } else {
      this.guide.hideHand();
    }
  }

  tick() {
    this.remaining -= 1;
    this.updateHud();
    if (this.remaining <= 0) this.finish(false);
  }

  updateHud() {
    this.roundText.setText(this.tutorial ? '' : `라운드 ${Math.min(this.round + 1, ROUNDS.length)} / ${ROUNDS.length}`);
    this.timeText.setText(this.tutorial ? '연습' : `${this.remaining}초`);
    this.doneButton.setAlpha(this.phase === 'build' ? 1 : 0.4);
  }

  setPhase(phase) {
    this.phase = phase;
    this.updateHud();
  }

  canAct() {
    return !this.finished && !this.time.paused;
  }

  // ── 라운드 ──
  startRound(round) {
    this.round = round;
    this.target = makeTarget(this.rounds[round]);
    Object.keys(this.placed).forEach((spotId) => this.removePlaced(spotId));
    this.buildShelf(this.rounds[round].props);
    this.friend.setMood('normal');
    this.showTarget();
  }

  // 정답 모습을 showTime초 보여 준다 (놓은 소품은 그동안 숨긴다)
  showTarget() {
    this.setPhase('show');
    const { showTime } = this.rounds[this.round];
    Object.values(this.placed).forEach((prop) => prop.setVisible(false));
    Object.entries(this.target).forEach(([spotId, propId]) => {
      const spot = SPOTS.find((s) => s.id === spotId);
      this.showLayer.add(createProp(this, spot.x, spot.y, propId));
    });
    let left = showTime;
    const say = () => this.message.setText(`내가 원하는 파티 모습이야!\n잘 기억해! (${left}초)`);
    say();
    this.time.addEvent({ delay: 1000, repeat: showTime - 1, callback: () => { left -= 1; say(); } });
    this.time.delayedCall(showTime * 1000, () => {
      this.showLayer.removeAll(true);
      Object.values(this.placed).forEach((prop) => prop.setVisible(true));
      this.message.setText('기억한 대로 소품을 끌어다\n자리에 놓아 줘!');
      this.setPhase('build');
    });
  }

  // 선반: 라운드에서 쓰는 소품을 한 개씩. 끌어서 자리에 놓으면 그 자리에 새로 생기고 선반의 것은 돌아온다.
  buildShelf(propIds) {
    this.shelfItems.forEach((item) => item.destroy());
    const gap = Math.min(120, (SHELF.width - 40) / propIds.length);
    const size = Math.min(88, gap - 8);
    this.shelfItems = propIds.map((propId, i) => {
      const x = SHELF.x + (i - (propIds.length - 1) / 2) * gap;
      const item = createProp(this, x, SHELF.y, propId, size);
      this.draggable(item, {
        onDrop: (dropX, dropY) => {
          const spot = this.spotAt(dropX, dropY);
          if (spot) this.place(spot.id, propId);
          return false;
        },
      });
      return item;
    });
  }

  spotAt(x, y) {
    return SPOTS.find((s) => Phaser.Math.Distance.Between(x, y, s.x, s.y) <= SPOT_SIZE / 2 + 10);
  }

  // 자리에 소품을 놓는다 (이미 있던 것은 치운다). 놓은 소품은 다른 자리로 옮기거나 자리 밖에 놓아 치울 수 있다.
  place(spotId, propId) {
    this.removePlaced(spotId);
    const spot = SPOTS.find((s) => s.id === spotId);
    sound.play('place');
    const prop = createProp(this, spot.x, spot.y, propId).setDepth(10);
    prop.spotId = spotId;
    this.placed[spotId] = prop;
    this.draggable(prop, {
      onDrop: (x, y) => {
        const to = this.spotAt(x, y);
        if (to && to.id === prop.spotId) return false; // 같은 자리: 제자리로
        if (!to) { // 자리 밖: 치운다
          this.removePlaced(prop.spotId);
          return true;
        }
        const other = this.placed[to.id]; // 다른 자리: 그곳 소품과 바꾼다
        const from = SPOTS.find((s) => s.id === prop.spotId);
        delete this.placed[prop.spotId];
        if (other) {
          other.setPosition(from.x, from.y);
          other.spotId = from.id;
          this.placed[from.id] = other;
        }
        prop.setPosition(to.x, to.y);
        prop.spotId = to.id;
        this.placed[to.id] = prop;
        return true;
      },
    });
  }

  removePlaced(spotId) {
    const prop = this.placed[spotId];
    if (!prop) return;
    delete this.placed[spotId];
    prop.destroy();
  }

  draggable(obj, options) {
    const active = () => this.canAct() && this.phase === 'build';
    return makeDraggable(obj, {
      ...options,
      canDrag: active,
      onDrop: (...args) => {
        const kept = active() && options.onDrop(...args);
        if (kept) sound.play('place');
        return kept;
      },
    });
  }

  // ── 판정 ──
  check() {
    if (!this.canAct() || this.phase !== 'build') return;
    this.setPhase('check');
    const wrong = SPOTS.filter((s) => (this.placed[s.id] ? this.placed[s.id].propId : undefined) !== this.target[s.id]);
    if (wrong.length === 0) {
      this.cleared += 1;
      sound.play('clear');
      this.friend.setMood('happy');
      this.message.setText('맞아! 바로 이거야!');
      if (this.tutorial) {
        this.finished = true;
        this.guide.hideHand();
        this.time.delayedCall(REACTION_MS, () => this.guide.complete());
        return;
      }
      this.time.delayedCall(REACTION_MS, () => {
        if (this.round + 1 < ROUNDS.length) this.startRound(this.round + 1);
        else this.celebrate();
      });
      return;
    }
    // 틀린 자리를 표시하고 한 번 더 보여 준다 (놓은 소품은 그대로 둔다)
    this.perfect = false;
    sound.play('wrong');
    wrong.forEach((s) => this.spots[s.id].setMark('wrong'));
    this.friend.setMood('sad');
    this.message.setText(`앗, ${wrong.length}군데가 달라.\n한 번 더 보여 줄게!`);
    this.time.delayedCall(REACTION_MS, () => {
      wrong.forEach((s) => this.spots[s.id].setMark(null));
      this.friend.setMood('normal');
      this.showTarget();
    });
  }

  // 3라운드를 모두 맞혔을 때: 동물 친구가 고마워하며 생일 축하 연출
  celebrate() {
    this.finished = true;
    this.timer.remove();
    this.setPhase('celebrate');
    sound.play('party');
    this.friend.setMood('happy');
    this.message.setText('고마워! 덕분에\n최고의 생일파티야!');
    const banner = this.add.graphics().setDepth(301);
    banner.fillStyle(0xfff6e5, 0.95).fillRoundedRect(ROOM.x - 220, ROOM.y - 60, 440, 120, 24);
    banner.lineStyle(4, 0xe8505b, 1).strokeRoundedRect(ROOM.x - 220, ROOM.y - 60, 440, 120, 24);
    addText(this, ROOM.x, ROOM.y, '생일 축하해!', 'title').setScale(1.4).setColor('#e8505b').setDepth(302);
    playConfetti(this, ROOM);
    this.tweens.add({ targets: this.friend, y: this.friend.y - 30, duration: 300, yoyo: true, repeat: 4 });
    this.time.delayedCall(CELEBRATE_MS, () => this.goToResult(true));
  }

  // 중도 포기 확인. 팝업이 열린 동안 시간과 보여 주기를 멈춘다.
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
  finish(success) {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();
    this.goToResult(success);
  }

  // 라운드형 보상 (systems/reward.js): 맞힌 라운드 30/30/40P + 완벽 보너스
  goToResult(success) {
    const { reward, title, note } = roundReward({
      cleared: this.cleared,
      total: ROUNDS.length,
      perfect: this.perfect,
      perfectHint: '한 번도 틀리지 않으면',
    });
    state.addPoints(reward);

    this.scene.start('ResultScene', {
      gameId: 'party',
      success,
      title,
      reward,
      reason: success
        ? `${ROUNDS.length}라운드를 모두 똑같이 꾸몄어요!`
        : `제한 시간이 끝났어요 (라운드 ${this.cleared} / ${ROUNDS.length})`,
      rewardNote: note,
    });
  }
}
