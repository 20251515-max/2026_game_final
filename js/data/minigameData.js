// 미니게임 목록. 새 게임은 장면 파일을 만들고 이 목록에 한 줄 추가한다.
// type: 유형 (goal 목표 달성 / record 기록 / clear 클리어 / round 라운드, spec.md "미니게임 유형과 보상")
// unlockLevel: 해금되는 사용자 레벨, scene: 장면 이름 (아직 없으면 null → 센터에 '추후 구현 예정'으로 보인다)
// Lv.1 6종 → Lv.2 10종 → Lv.3 12종 (spec.md "미니게임 해금")
export const MINIGAMES = [
  { id: 'mochi', type: 'goal', name: '모찌 공장', description: '주문대로 모찌를 만들어 팔아요', unlockLevel: 1, scene: 'MochiFactoryScene' },
  { id: 'spot', type: 'clear', name: '틀린 그림 찾기', description: '두 그림에서 다른 곳을 찾아요', unlockLevel: 1, scene: 'SpotDifferenceScene' },
  { id: 'farm', type: 'goal', name: '딸기 농장', description: '딸기를 키워 바구니에 담아요', unlockLevel: 1, scene: 'StrawberryFarmScene' },
  { id: 'icecream', type: 'goal', name: '아이스크림 가게', description: '주문 순서대로 스쿱을 쌓아 팔아요', unlockLevel: 1, scene: 'IceCreamShopScene' },
  { id: 'cards', type: 'round', name: '짝꿍 카드', description: '같은 그림 카드 두 장을 찾아요', unlockLevel: 1, scene: 'MatchingCardScene' },
  { id: 'fishing', type: 'record', name: '낚시터', description: '입질 때 꾹 눌러 물고기를 낚아요', unlockLevel: 1, scene: 'FishingScene' },
  { id: 'kimbap', type: 'goal', name: '김밥 가게', description: '주문대로 김밥을 말아 팔아요', unlockLevel: 2, scene: 'KimbapShopScene' },
  { id: 'cloud', type: 'record', name: '구름 바구니', description: '떠다니는 구름을 바구니에 담아요', unlockLevel: 2, scene: 'CloudBasketScene' },
  { id: 'dodge', type: 'clear', name: '장애물 피하기', description: '장애물을 피해 목적지로 가요', unlockLevel: 2, scene: 'DodgeScene' },
  { id: 'delivery', type: 'record', name: '택배 배달', description: '동물 친구 집에 택배를 배달해요', unlockLevel: 2, scene: 'DeliveryScene' },
  { id: 'party', type: 'round', name: '생일파티', description: '친구가 원하는 파티를 기억해 꾸며요', unlockLevel: 3, scene: 'BirthdayPartyScene' },
  { id: 'chocolate', type: 'record', name: '초콜릿 공장', description: '방향키로 초콜릿을 빠르게 분류해요', unlockLevel: 3, scene: 'ChocolateFactoryScene' },
];

export function getMinigame(id) {
  return MINIGAMES.find((g) => g.id === id);
}
