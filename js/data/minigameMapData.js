// 미니게임 센터 지도에서 장소 12곳의 자리 (design.md "미니게임 센터 지도").
// 아래 들판(Lv.1) → 가운데 호숫가 → 위 언덕(Lv.2~3) 순서로, 오른쪽 끝과 왼쪽 끝에서 번갈아 길이 위 줄로 이어져(지그재그) 길을 따라가면 해금 레벨 순서가 된다.
// 게임을 더하면 여기에 자리를 더한다. 해금 조건과 장면은 minigameData.js가 정한다.
export const MAP_ROWS = { field: 590, lake: 400, hill: 215 };
export const MAP_COLUMNS = [200, 480, 760, 1060];

export const MAP_PLACES = [
  { id: 'mochi', x: MAP_COLUMNS[0], y: MAP_ROWS.field },
  { id: 'spot', x: MAP_COLUMNS[1], y: MAP_ROWS.field },
  { id: 'farm', x: MAP_COLUMNS[2], y: MAP_ROWS.field },
  { id: 'icecream', x: MAP_COLUMNS[3], y: MAP_ROWS.field },
  { id: 'cloud', x: MAP_COLUMNS[0], y: MAP_ROWS.lake },
  { id: 'kimbap', x: MAP_COLUMNS[1], y: MAP_ROWS.lake },
  { id: 'fishing', x: MAP_COLUMNS[2], y: MAP_ROWS.lake },
  { id: 'cards', x: MAP_COLUMNS[3], y: MAP_ROWS.lake },
  { id: 'dodge', x: MAP_COLUMNS[0], y: MAP_ROWS.hill },
  { id: 'delivery', x: MAP_COLUMNS[1], y: MAP_ROWS.hill },
  { id: 'party', x: MAP_COLUMNS[2], y: MAP_ROWS.hill },
  { id: 'chocolate', x: MAP_COLUMNS[3], y: MAP_ROWS.hill },
];
