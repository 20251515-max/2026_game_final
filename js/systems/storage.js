// 저장소에 읽고 쓰는 곳은 이 파일 하나뿐이다.
// 나중에 실제 계정 로그인(서버)으로 바꿀 때는 이 파일만 서버와 주고받도록 바꾼다.
//
// 키 구조
// - monggle-village-users       : 아이디 목록 [{ key, id, createdAt, pinHash?, hint? }]
// - monggle-village-user:<key>  : 그 아이디의 게임 데이터
// - monggle-village-save        : 아이디 기능 전의 저장 데이터. 아이디로 옮기면 지운다.
// - monggle-village-save-backup : 옮긴 예전 데이터의 백업. 이 키가 있으면 이미 옮긴 것으로 보고 다시 옮기지 않는다.
// - monggle-village-sound       : 소리 설정 { music, sfx } (아이디와 관계없이 이 기기에 하나)
const PREFIX = 'monggle-village-';
const USERS_KEY = `${PREFIX}users`;
const LEGACY_KEY = `${PREFIX}save`;
const LEGACY_BACKUP_KEY = `${PREFIX}save-backup`;
const SOUND_KEY = `${PREFIX}sound`;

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

  // 소리 설정. 없거나 읽을 수 없으면 null
  loadSoundSettings() {
    const data = readJson(SOUND_KEY);
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  },

  saveSoundSettings(settings) {
    localStorage.setItem(SOUND_KEY, JSON.stringify(settings));
  },

  // 아직 옮기지 않은 예전 저장 데이터. 없거나, 이미 옮겼거나, 읽을 수 없으면 null (읽을 수 없는 데이터도 지우지 않는다)
  loadLegacy() {
    if (localStorage.getItem(LEGACY_BACKUP_KEY) !== null) return null;
    const raw = localStorage.getItem(LEGACY_KEY);
    if (raw === null) return null;
    try {
      const data = JSON.parse(raw);
      return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
    } catch {
      return null;
    }
  },

  // 예전 저장 데이터를 새 아이디(key)의 데이터로 옮긴다. 한 번만 옮길 수 있고, 옮겼으면 true.
  // 순서: 백업 먼저 → 새 아이디에 복사 → 원래 키 지우기. 중간에 멈춰도 백업에 원본이 남는다.
  moveLegacyTo(key) {
    if (this.loadLegacy() === null || this.hasUserData(key)) return false;
    const raw = localStorage.getItem(LEGACY_KEY);
    localStorage.setItem(LEGACY_BACKUP_KEY, raw);
    localStorage.setItem(userDataKey(key), raw);
    localStorage.removeItem(LEGACY_KEY);
    return true;
  },
};
