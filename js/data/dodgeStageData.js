// 장애물 피하기 스테이지. 새 맵은 이 목록에 스테이지를 하나 추가한다.
// 좌표: 맵 왼쪽 끝이 x = 0, y는 바닥 위 높이(바닥 = 0, 위로 갈수록 큼).
// obstacles: { type, x, y } — type: 'rock'(바닥에 놓인 고정 장애물) | 'bee'(움직이는 장애물)
//   움직이는 장애물은 move: { axis: 'x' | 'y', distance: 오가는 거리, speed: 초당 이동 거리 }를 더 적는다.
//   x(또는 y)에서 출발해 distance만큼 오른쪽(또는 위)으로 갔다가 돌아오기를 반복한다.
// items: { x, y } — 모을 아이템. 목적지는 goalX의 깃발.
// 난이도는 장애물의 수·배치·속도로 조절한다. 공통 수치(시간, 생명력, 속도 등)는 gameConfig.js에 있다.
export const DODGE_STAGES = [
  {
    id: 'meadow',
    name: '꽃밭 길',
    length: 3840, // 맵 길이 (화면 너비 1280의 3배)
    startX: 140,
    goalX: 3680,
    obstacles: [
      { type: 'rock', x: 640, y: 0 },
      { type: 'rock', x: 1120, y: 0 },
      { type: 'bee', x: 1450, y: 70, move: { axis: 'x', distance: 220, speed: 120 } },
      { type: 'rock', x: 1960, y: 0 },
      { type: 'bee', x: 2380, y: 10, move: { axis: 'y', distance: 150, speed: 110 } },
      { type: 'rock', x: 2800, y: 0 },
      { type: 'rock', x: 2880, y: 0 },
      { type: 'bee', x: 3200, y: 60, move: { axis: 'x', distance: 260, speed: 160 } },
    ],
    items: [
      { x: 420, y: 30 },
      { x: 880, y: 170 },
      { x: 1300, y: 30 },
      { x: 1760, y: 170 },
      { x: 2160, y: 30 },
      { x: 2620, y: 170 },
      { x: 3060, y: 30 },
    ],
  },
];

// 튜토리얼(연습) 맵: 짧은 길에 돌 하나, 아이템 하나, 깃발. 아이템 1개를 모아 깃발에 닿으면 끝.
export const DODGE_TUTORIAL_STAGE = {
  id: 'practice',
  name: '연습 길',
  length: 1920,
  startX: 140,
  goalX: 1760,
  obstacles: [
    { type: 'rock', x: 640, y: 0 },
  ],
  items: [
    { x: 1080, y: 30 },
  ],
  goal: 1,
};
