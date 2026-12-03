// 틀린 그림 찾기 문제. 새 문제는 이 목록에 하나 추가하고, 그림 한 쌍을 만든다. 코드는 고치지 않아도 된다.
// 출제 순서(모두 한 번씩, 연달아 같은 문제 없음)는 systems/spotDeck.js가 정한다.
// 그림은 js/ui/spotView.js에서 그린다 (images의 이미지가 없으면 도형으로 그린다).
// differences: 차이점 5개. 그림 왼쪽 위가 (0, 0)인 그림 안 좌표의 원 { x, y, r }.
// 그림을 실제 이미지로 바꾸면 이 좌표만 그 그림에 맞게 고친다.

// 그림 기준 크기 (4:3)
export const SPOT_PICTURE = { width: 540, height: 405 };

export const SPOT_PUZZLES = [
  {
    id: 'park',
    name: '공원 소풍',
    images: { original: 'spot_park_original', changed: 'spot_park_changed' },
    differences: [
      { x: 210, y: 70, r: 50 }, // 구름
      { x: 115, y: 165, r: 28 }, // 사과
      { x: 300, y: 205, r: 30 }, // 나비
      { x: 340, y: 345, r: 30 }, // 꽃 색
      { x: 450, y: 320, r: 38 }, // 공 색
    ],
  },
  {
    id: 'room',
    name: '아늑한 방',
    images: { original: 'spot_room_original', changed: 'spot_room_changed' },
    differences: [
      { x: 110, y: 90, r: 40 }, // 창밖 달
      { x: 290, y: 95, r: 40 }, // 액자 그림
      { x: 460, y: 150, r: 40 }, // 시계 바늘
      { x: 140, y: 330, r: 45 }, // 고양이 인형
      { x: 420, y: 290, r: 35 }, // 스탠드 갓 색
    ],
  },
  {
    id: 'sea',
    name: '바닷가',
    images: { original: 'spot_sea_original', changed: 'spot_sea_changed' },
    differences: [
      { x: 440, y: 65, r: 45 }, // 해
      { x: 215, y: 70, r: 32 }, // 돛단배 깃발 색
      { x: 380, y: 200, r: 38 }, // 물고기 색
      { x: 110, y: 340, r: 35 }, // 불가사리
      { x: 420, y: 345, r: 30 }, // 조개
    ],
  },
];
