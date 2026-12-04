// 아이스크림 가게 맛과 토핑. 늘릴 때는 이 목록에 추가한다.
// color: 그림이 없을 때 도형으로 그리는 색
export const FLAVORS = [
  { id: 'vanilla', name: '바닐라', color: 0xfff3d6 },
  { id: 'strawberry', name: '딸기', color: 0xf9b3c2 },
  { id: 'chocolate', name: '초코', color: 0x8b5a3c },
  { id: 'mint', name: '민트', color: 0xa8e6cf },
];

export const ICE_TOPPINGS = [
  { id: 'cherry', name: '체리' },
  { id: 'sprinkle', name: '스프링클' },
  { id: 'none', name: '토핑 없음' },
];

// 주문 한 개의 스쿱 수 (같은 맛이 여러 번 나올 수 있다)
export const SCOOPS = { min: 2, max: 3 };

export function getFlavor(id) {
  return FLAVORS.find((f) => f.id === id);
}

export function getIceTopping(id) {
  return ICE_TOPPINGS.find((t) => t.id === id);
}
