import { CONFIG } from '../config/gameConfig.js';
import { storage } from './storage.js';
import { state } from './state.js';

// 아이디(사용자) 관리 (spec.md "사용자(아이디)")
// 화면에 보이는 아이디(id)와 저장에 쓰는 내부 번호(key)를 나눠, 아이디 글자가 저장 키에 영향을 주지 않게 한다.
// 아이디 정보: { key, id, createdAt, pinHash, hint }

let currentUser = null;

// 중복 비교용: 앞뒤 공백 제거 + 영문 대소문자 무시
function normalize(id) {
  return id.trim().toLowerCase();
}

function createKey(users) {
  let key;
  do {
    key = `u${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  } while (users.some((u) => u.key === key) || storage.hasUserData(key));
  return key;
}

// 비밀번호를 그대로 저장하지 않고 바꾼 값(해시)만 저장한다.
// 서버 없는 기기 안의 가벼운 잠금이므로 간단한 해시를 쓴다. 실제 계정 로그인으로 바꿀 때 서버 쪽 방식으로 교체한다.
function hashPin(user, pin) {
  let h = 0x811c9dc5;
  for (const ch of `${user.key}:${pin}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}

// 고른 아이디의 데이터만 불러온다. 비밀번호를 확인한 뒤에만 부른다.
function select(user) {
  currentUser = user;
  state.load(user.key);
}

export const accounts = {
  list() {
    return storage.loadUsers();
  },

  get current() {
    return currentUser;
  },

  get isFull() {
    return this.list().length >= CONFIG.user.maxUsers;
  },

  // 만들 수 없으면 이유를 돌려준다: 'empty' | 'long' | 'duplicate' | 'full'
  getCreateBlock(rawId) {
    const id = rawId.trim();
    const users = this.list();
    if (id.length === 0) return 'empty';
    if (Array.from(id).length > CONFIG.user.idMaxLength) return 'long';
    if (users.some((u) => normalize(u.id) === normalize(id))) return 'duplicate';
    if (users.length >= CONFIG.user.maxUsers) return 'full';
    return null;
  },

  // 비밀번호를 정할 수 없으면 이유를 돌려준다: 'pin' | 'mismatch' | 'hintEmpty' | 'hintLong' | 'hintHasPin'
  getPinBlock(pin, pinAgain, rawHint) {
    const hint = rawHint.trim();
    if (!new RegExp(`^\\d{${CONFIG.user.pinLength}}$`).test(pin)) return 'pin';
    if (pin !== pinAgain) return 'mismatch';
    if (hint.length === 0) return 'hintEmpty';
    if (Array.from(hint).length > CONFIG.user.hintMaxLength) return 'hintLong';
    if (hint.includes(pin)) return 'hintHasPin';
    return null;
  },

  hasPin(user) {
    return Boolean(user.pinHash);
  },

  // 아직 옮기지 않은 예전 저장 데이터 (없으면 null)
  getLegacy() {
    return storage.loadLegacy();
  },

  // 새 아이디를 만들고 바로 그 아이디로 시작한다. 새 아이디는 입양 전 상태부터 시작한다.
  // 비밀번호는 고를 수 있다: pin이 없으면 비밀번호 없는 아이디가 된다.
  // withLegacy: 예전 저장 데이터를 이 새 아이디로 옮겨 이어서 한다. 이미 있는 아이디에는 옮기지 않는다.
  create(rawId, pin = null, hint = null, withLegacy = false) {
    if (this.getCreateBlock(rawId)) return null;
    if (pin !== null && this.getPinBlock(pin, pin, hint)) return null;
    const users = this.list();
    const user = { key: createKey(users), id: rawId.trim(), createdAt: Date.now() };
    if (pin !== null) {
      user.pinHash = hashPin(user, pin);
      user.hint = hint.trim();
    }
    // 그사이 다른 창에서 이미 옮겼으면 옮기지 않고 새로 시작한다
    if (withLegacy) storage.moveLegacyTo(user.key);
    storage.saveUsers([...users, user]);
    select(user);
    return user;
  },

  // 비밀번호가 없는 아이디는 바로, 있는 아이디는 비밀번호가 맞을 때만 시작하고 true
  login(user, pin = null) {
    if (this.hasPin(user) && hashPin(user, pin) !== user.pinHash) return false;
    select(user);
    return true;
  },

  // 게임 종료: 지금 사용자의 데이터를 저장하고 아무도 고르지 않은 상태로 돌아간다
  logout() {
    state.unload();
    currentUser = null;
  },
};
