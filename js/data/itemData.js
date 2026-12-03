// 상점 아이템 (spec.md "상점과 아이템", "테스트용 초기 설정값").
// 새 아이템은 ITEMS에 한 줄 추가한다. 겉모습은 js/ui/itemView.js에서 정한다.

// 분류: 같은 분류의 아이템은 가격과 효과가 같다 (가구는 아이템마다 가격이 다르다).
// consumable: 사용하면 1개 줄어든다 / once: 한 번만 살 수 있다
// effect.stats: 사용할 때 바뀌는 상태 수치, effect.xp: 얻는 경험치
export const ITEM_CATEGORIES = [
  { id: 'food', label: '음식', price: 20, consumable: true, once: false, effect: { stats: { satiety: 30 }, xp: 10 } },
  { id: 'soap', label: '비누', price: 30, consumable: true, once: false, effect: { stats: { cleanliness: 30 }, xp: 10 } },
  { id: 'toy', label: '장난감', price: 80, consumable: false, once: true, effect: { stats: { happiness: 20, satiety: -10, cleanliness: -10 }, xp: 5 } },
  { id: 'furniture', label: '가구', price: null, consumable: false, once: false, effect: null },
  { id: 'wallpaper', label: '벽지', price: 100, consumable: false, once: true, effect: null },
  { id: 'floor', label: '바닥', price: 100, consumable: false, once: true, effect: null },
  { id: 'outfit', label: '의상', price: 150, consumable: false, once: true, effect: null },
];

// unlockStage: 상점에 나오는 성장 단계 / price: 분류 가격과 다를 때만 적는다
// isDefault: 처음부터 무료로 갖고 있는 아이템
export const ITEMS = [
  { id: 'carrot_cookie', category: 'food', name: '당근 쿠키', unlockStage: 1 },
  { id: 'apple', category: 'food', name: '사과', unlockStage: 1 },
  { id: 'milk', category: 'food', name: '우유', unlockStage: 1 },
  { id: 'strawberry', category: 'food', name: '딸기', unlockStage: 2 },
  { id: 'mochi', category: 'food', name: '모찌', unlockStage: 2 },
  { id: 'cake', category: 'food', name: '케이크', unlockStage: 3 },
  { id: 'sandwich', category: 'food', name: '샌드위치', unlockStage: 3 },

  { id: 'bubble_soap', category: 'soap', name: '거품 비누', unlockStage: 1 },
  { id: 'strawberry_soap', category: 'soap', name: '딸기 비누', unlockStage: 2 },
  { id: 'rainbow_soap', category: 'soap', name: '무지개 비누', unlockStage: 3 },

  { id: 'ball', category: 'toy', name: '공', unlockStage: 1 },
  { id: 'doll', category: 'toy', name: '인형', unlockStage: 2 },
  { id: 'frisbee', category: 'toy', name: '원반', unlockStage: 3 },

  { id: 'cushion', category: 'furniture', name: '방석', unlockStage: 1, price: 100 },
  { id: 'small_table', category: 'furniture', name: '작은 탁자', unlockStage: 1, price: 150 },
  { id: 'plant', category: 'furniture', name: '화분', unlockStage: 2, price: 100 },
  { id: 'bookshelf', category: 'furniture', name: '책장', unlockStage: 2, price: 200 },
  { id: 'sofa', category: 'furniture', name: '소파', unlockStage: 3, price: 250 },
  { id: 'bed', category: 'furniture', name: '침대', unlockStage: 3, price: 300 },

  { id: 'wall_basic', category: 'wallpaper', name: '기본 벽지', unlockStage: 1, price: 0, isDefault: true },
  { id: 'wall_stripe', category: 'wallpaper', name: '줄무늬', unlockStage: 1 },
  { id: 'wall_dot', category: 'wallpaper', name: '물방울', unlockStage: 2 },
  { id: 'wall_star', category: 'wallpaper', name: '별무늬', unlockStage: 3 },

  { id: 'floor_basic', category: 'floor', name: '기본 바닥', unlockStage: 1, price: 0, isDefault: true },
  { id: 'floor_wood', category: 'floor', name: '나무', unlockStage: 1 },
  { id: 'floor_check', category: 'floor', name: '체크', unlockStage: 2 },
  { id: 'floor_carpet', category: 'floor', name: '카펫', unlockStage: 3 },

  { id: 'ribbon', category: 'outfit', name: '리본', unlockStage: 1 },
  { id: 'hat', category: 'outfit', name: '모자', unlockStage: 2 },
  { id: 'cape', category: 'outfit', name: '망토', unlockStage: 3 },
];

export function getCategory(id) {
  return ITEM_CATEGORIES.find((c) => c.id === id);
}

export function getItemPrice(item) {
  return item.price ?? getCategory(item.category).price;
}

// 성장 단계 stage에서 상점에 나오는 분류별 아이템
export function getShopItems(categoryId, stage) {
  return ITEMS.filter((item) => item.category === categoryId && item.unlockStage <= stage);
}
