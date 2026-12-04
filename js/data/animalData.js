// 입양할 수 있는 동물. 새 동물은 이 목록에 추가한다.
// ear: 'long'(긴 귀) | 'floppy'(처진 귀) | 'pointy'(세모 귀) | 'round'(동그란 귀) | 'none'
// 색과 귀 모양은 동물 그림이 없을 때 쓰는 임시 도형용이다.
// belly: 몸통 안쪽 색 (없으면 null)
export const ANIMALS = [
  { id: 'rabbit', name: '토끼', body: 0xf7f3ee, ear: 'long', earColor: 0xf7f3ee, earInner: 0xf5afbd, belly: null },
  { id: 'dog', name: '강아지', body: 0xe6c08f, ear: 'floppy', earColor: 0xa8784f, earInner: null, belly: null },
  { id: 'penguin', name: '펭귄', body: 0x5b6c8f, ear: 'none', earColor: null, earInner: null, belly: 0xfffaf2 },
  { id: 'cat', name: '고양이', body: 0xfbe0b0, ear: 'pointy', earColor: 0xf6c886, earInner: 0xf5afbd, belly: null },
  { id: 'bear', name: '곰', body: 0xb98059, ear: 'round', earColor: 0xb98059, earInner: 0xe8c9a6, belly: null },
  { id: 'fox', name: '여우', body: 0xf4a259, ear: 'pointy', earColor: 0xf4a259, earInner: 0xfffaf2, belly: 0xfffaf2 },
];

export function getAnimal(id) {
  return ANIMALS.find((a) => a.id === id);
}
