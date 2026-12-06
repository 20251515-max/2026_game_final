// 미니게임 목록. 새 게임은 장면 파일을 만들고 이 목록에 한 줄 추가한다.
// unlockStage: 해금되는 성장 단계, scene: 장면 이름 (아직 없으면 null)
export const MINIGAMES = [
  { id: 'mochi', name: '모찌 공장', description: '주문대로 모찌를 만들어 팔아요', unlockStage: 1, scene: 'MochiFactoryScene' },
  { id: 'farm', name: '딸기 농장', description: '딸기를 키워 바구니에 담아요', unlockStage: 1, scene: 'StrawberryFarmScene' },
  { id: 'cards', name: '짝꿍 카드', description: '같은 그림 카드 두 장을 찾아요', unlockStage: 1, scene: 'MatchingCardScene' },
  { id: 'spot', name: '틀린 그림 찾기', description: '두 그림에서 다른 곳을 찾아요', unlockStage: 2, scene: 'SpotDifferenceScene' },
  { id: 'kimbap', name: '김밥 가게', description: '주문대로 김밥을 말아 팔아요', unlockStage: 2, scene: 'KimbapShopScene' },
  { id: 'fishing', name: '낚시터', description: '입질 때 꾹 눌러 물고기를 낚아요', unlockStage: 2, scene: 'FishingScene' },
  { id: 'delivery', name: '택배 배달', description: '동물 친구 집에 택배를 배달해요', unlockStage: 2, scene: 'DeliveryScene' },
  { id: 'icecream', name: '아이스크림 가게', description: '주문 순서대로 스쿱을 쌓아 팔아요', unlockStage: 3, scene: 'IceCreamShopScene' },
  { id: 'party', name: '생일파티', description: '친구가 원하는 파티를 기억해 꾸며요', unlockStage: 3, scene: 'BirthdayPartyScene' },
  { id: 'dodge', name: '장애물 피하기', description: '장애물을 피해 목적지로 가요', unlockStage: 3, scene: 'DodgeScene' },
];

export function getMinigame(id) {
  return MINIGAMES.find((g) => g.id === id);
}
