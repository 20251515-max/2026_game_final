// 김밥 가게 재료와 메뉴. 재료나 메뉴를 늘릴 때는 이 목록에 추가한다.
// color: 그림이 없을 때 도형으로 그리는 색
export const FILLINGS = [
  { id: 'danmuji', name: '단무지', color: 0xf5c518 },
  { id: 'egg', name: '계란', color: 0xffe9a3 },
  { id: 'spinach', name: '시금치', color: 0x6bb64a },
  { id: 'ham', name: '햄', color: 0xf08a9b },
  { id: 'cheese', name: '치즈', color: 0xffa630 },
  { id: 'tuna', name: '참치', color: 0xd8c2a0 },
  { id: 'perilla', name: '깻잎', color: 0x2f6b34 },
];

// 메뉴마다 재료 3가지 (올리는 순서는 상관없다)
export const FILLINGS_PER_KIMBAP = 3;
export const KIMBAP_MENUS = [
  { id: 'veggie', name: '야채김밥', fillings: ['danmuji', 'egg', 'spinach'] },
  { id: 'ham', name: '햄김밥', fillings: ['ham', 'danmuji', 'egg'] },
  { id: 'cheese', name: '치즈김밥', fillings: ['cheese', 'ham', 'danmuji'] },
  { id: 'tuna', name: '참치김밥', fillings: ['tuna', 'perilla', 'danmuji'] },
];

export function getFilling(id) {
  return FILLINGS.find((f) => f.id === id);
}

export function getMenu(id) {
  return KIMBAP_MENUS.find((m) => m.id === id);
}
