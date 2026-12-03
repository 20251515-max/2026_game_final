// 저장소에 읽고 쓰는 곳은 이 파일 하나뿐이다.
// 나중에 실제 계정 로그인(서버)으로 바꿀 때는 이 파일만 서버와 주고받도록 바꾼다.
//
// 키 구조
// - monggle-village-users       : 아이디 목록 [{ key, id, createdAt }]
// - monggle-village-user:<key>  : 그 아이디의 게임 데이터
// - monggle-village-save        : 아이디 기능 전의 저장 데이터 (건드리지 않는다. 3U-3에서 옮긴다)
const PREFIX = 'monggle-village-';
const USERS_KEY = `${PREFIX}users`;

function userDataKey(key) {
  return `${PREFIX}user:${key}`;
}

// 읽지 못하는 데이터는 지우지 않고 다른 키에 보관한 뒤 없는 것으로 본다
function readJson(storageKey) {
  const raw = localStorage.getItem(storageKey);
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    localStorage.setItem(`${storageKey}-broken-${Date.now()}`, raw);
    return null;
  }
}

export const storage = {
  loadUsers() {
    const list = readJson(USERS_KEY);
    return Array.isArray(list) ? list : [];
  },

  saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  hasUserData(key) {
    return localStorage.getItem(userDataKey(key)) !== null;
  },

  loadUserData(key) {
    return readJson(userDataKey(key));
  },

  saveUserData(key, data) {
    localStorage.setItem(userDataKey(key), JSON.stringify(data));
  },
};
