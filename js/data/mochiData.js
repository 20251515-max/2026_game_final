// 모찌 공장 재료. 재료를 늘릴 때는 이 목록에 추가한다.
export const DOUGHS = [
  { id: 'white', name: '흰색', color: 0xfffdf8 },
  { id: 'pink', name: '분홍색', color: 0xf9c6d2 },
  { id: 'yellow', name: '노란색', color: 0xfbe6a2 },
  { id: 'green', name: '연두색', color: 0xcfe8b8 },
];

export const FRUITS = [
  { id: 'strawberry', name: '딸기', color: 0xe8505b },
  { id: 'mango', name: '망고', color: 0xf6b53d },
  { id: 'shine', name: '샤인머스캣', color: 0x9bcb5a },
  { id: 'peach', name: '복숭아', color: 0xffb3a7 },
  { id: 'melon', name: '멜론', color: 0xf3a25b }, // 과육은 주황, 껍질은 초록 (연두 반죽·샤인머스캣과 헷갈리지 않게)
];

export const TOPPINGS = [
  { id: 'chocolate', name: '초콜릿', color: 0x6b4226 },
  { id: 'sugar', name: '설탕가루', color: 0xffffff },
  { id: 'none', name: '토핑 없음', color: null },
];

// 만드는 순서
export const MOCHI_STEPS = [
  { key: 'dough', label: '반죽', options: DOUGHS },
  { key: 'fruit', label: '과일', options: FRUITS },
  { key: 'topping', label: '토핑', options: TOPPINGS },
];
