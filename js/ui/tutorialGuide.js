import { CONFIG } from '../config/gameConfig.js';
import { COLORS, CSS_COLORS, addText } from './theme.js';
import { showConfirm } from './popup.js';
import { startMinigame } from '../systems/reward.js';

// 미니게임 튜토리얼 공통 (spec.md "미니게임 튜토리얼", design.md "튜토리얼").
// 게임 장면을 { tutorial: true }로 열면 연습 모드: 시간 제한·실패·보상(포인트·경험치·최고 기록)이 없고 목표를 한 번만 해 본다.
// 장면은 TutorialGuide로 한 줄 안내와 손가락(누르기·끌기·문지르기)을 보여 주고, 다 하면 complete()를 부른다.
const DEPTH = 900; // 게임 물체보다 앞, 팝업(1000)보다 뒤
const BAR_Y = 134; // 위쪽 바 바로 아래
const DRAG_MS = 1000;
const NOTICE_MS = 1600; // 큰 안내가 떠 있는 시간

// 손가락: 검지 끝이 (0, 0)
function drawHand(scene) {
  const g = scene.add.graphics();
  g.fillStyle(0xffffff, 1).lineStyle(3, COLORS.brown, 1);
  g.fillRoundedRect(-9, 0, 18, 50, 9).strokeRoundedRect(-9, 0, 18, 50, 9); // 검지
  g.fillRoundedRect(-22, 30, 50, 46, 16).strokeRoundedRect(-22, 30, 50, 46, 16); // 손바닥
  g.fillRoundedRect(-9, 0, 18, 40, 9); // 검지와 손바닥 사이 선을 가린다
  g.lineBetween(-9, 9, -9, 32);
  g.lineBetween(9, 9, 9, 32);
  return g;
}

export class TutorialGuide {
  // gameId: minigameData id. barY: 한 줄 안내 자리 (null이면 안내 줄 없이 손가락만)
  constructor(scene, gameId, { barY = BAR_Y } = {}) {
    this.scene = scene;
    this.gameId = gameId;
    this.done = false;
    this.bar = null;
    if (barY !== null) {
      // 한 줄 안내: 흰 둥근 판 + 분홍 테두리 (글자 길이에 맞춰 다시 그린다)
      this.barBg = scene.add.graphics().setDepth(DEPTH);
      this.bar = addText(scene, CONFIG.width / 2, barY, '', 'body').setDepth(DEPTH);
    }
    this.ring = scene.add.circle(0, 0, 30).setStrokeStyle(5, COLORS.pink, 1).setDepth(DEPTH).setVisible(false);
    this.hand = drawHand(scene).setDepth(DEPTH).setVisible(false);
    this.tweens = [];
  }

  // 한 줄 안내 (빈 글자면 숨긴다)
  say(text) {
    if (!this.bar) return;
    this.bar.setText(text).setVisible(Boolean(text));
    this.barBg.clear().setVisible(Boolean(text));
    if (!text) return;
    const w = this.bar.width + 56;
    const h = this.bar.height + 14;
    this.barBg.fillStyle(0xffffff, 0.95).fillRoundedRect(this.bar.x - w / 2, this.bar.y - h / 2, w, h, h / 2);
    this.barBg.lineStyle(3, COLORS.pink, 1).strokeRoundedRect(this.bar.x - w / 2, this.bar.y - h / 2, w, h, h / 2);
  }

  stop() {
    this.tweens.forEach((t) => t.stop());
    this.tweens = [];
    this.hand.setVisible(false).setAlpha(1).setScale(1);
    this.ring.setVisible(false).setScale(1).setAlpha(1);
  }

  // 누르기: 그 자리에서 손가락이 콕콕 누르고 분홍 동그라미가 퍼진다. double이면 두 번씩
  tap(x, y, { double = false } = {}) {
    this.stop();
    const { scene } = this;
    this.hand.setPosition(x, y).setVisible(true);
    this.ring.setPosition(x, y);
    this.tweens.push(scene.tweens.add({
      targets: this.hand, y: y + 12, duration: 180, yoyo: true, repeat: double ? 1 : 0, repeatDelay: 60,
      loop: -1, loopDelay: 500,
    }));
    this.tweens.push(scene.tweens.add({
      targets: this.ring, scale: { from: 0.4, to: 1.6 }, alpha: { from: 1, to: 0 }, duration: 600,
      loop: -1, loopDelay: 300, onStart: () => this.ring.setVisible(true),
    }));
  }

  // 끌기: from에서 to까지 손가락이 움직이기를 되풀이한다 (긋기·쓸어 올리기도 같다)
  drag(from, to) {
    this.stop();
    this.hand.setPosition(from.x, from.y).setVisible(true);
    this.tweens.push(this.scene.tweens.add({
      targets: this.hand, x: to.x, y: to.y, duration: DRAG_MS, ease: 'Sine.easeInOut',
      hold: 300, loop: -1, loopDelay: 400,
    }));
  }

  // 여러 곳을 거쳐 끌기 (예: 스쿱 → 맛 통 → 콘)
  path(points) {
    this.stop();
    const [first, ...rest] = points;
    this.hand.setPosition(first.x, first.y).setVisible(true);
    this.tweens.push(this.scene.tweens.chain({
      targets: this.hand,
      loop: -1,
      loopDelay: 500,
      tweens: [
        { x: first.x, y: first.y, duration: 1 },
        ...rest.map((p) => ({ x: p.x, y: p.y, duration: DRAG_MS * 0.8, ease: 'Sine.easeInOut', hold: 150 })),
      ],
    }));
  }

  // 문지르기: 한 곳에서 좌우로 왔다 갔다
  rub(x, y, width = 120) {
    this.stop();
    this.hand.setPosition(x - width / 2, y).setVisible(true);
    this.tweens.push(this.scene.tweens.add({
      targets: this.hand, x: x + width / 2, duration: 350, yoyo: true, loop: -1, ease: 'Sine.easeInOut',
    }));
  }

  // 끌어 와서 문지르기(밀대·주걱·토핑 통 흔들기): from에서 at으로 옮긴 뒤 좌우로 문지르기를 되풀이한다
  dragRub(from, at, width = 120) {
    this.stop();
    this.hand.setPosition(from.x, from.y).setVisible(true);
    this.tweens.push(this.scene.tweens.chain({
      targets: this.hand,
      loop: -1,
      loopDelay: 300,
      tweens: [
        { x: from.x, y: from.y, duration: 1 },
        { x: at.x - width / 2, y: at.y, duration: DRAG_MS, ease: 'Sine.easeInOut' },
        { x: at.x + width / 2, duration: 300, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' },
      ],
    }));
  }

  // 손가락만 숨긴다 (기다리는 동안)
  hideHand() {
    this.stop();
  }

  // 꼭 알아야 할 것을 화면 (x, y)에 큰 글자로 잠깐 띄웠다가 사라진다 (물체를 계속 가리지 않게)
  notice(text, x = CONFIG.width / 2, y = CONFIG.height / 2) {
    const label = addText(this.scene, x, y, text, 'title').setDepth(DEPTH).setScale(1.3).setStroke(CSS_COLORS.cream, 10);
    this.scene.tweens.add({ targets: label, scale: { from: 0.8, to: 1.3 }, duration: 250, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: label, alpha: 0, delay: NOTICE_MS, duration: 400, onComplete: () => label.destroy() });
  }

  // 튜토리얼을 마쳤다: [메뉴로](미니게임 센터) 또는 [게임 시작](실제 게임을 처음부터)
  complete(message = '잘했어요! 이제 진짜로 해 볼까요?') {
    if (this.done) return;
    this.done = true;
    this.stop();
    this.say('');
    const { scene } = this;
    showConfirm(scene, message, {
      primaryLabel: '게임 시작',
      secondaryLabel: '메뉴로',
      onPrimary: () => startMinigame(scene, this.gameId),
      onSecondary: () => scene.scene.start('MinigameCenterScene'),
    });
  }
}
