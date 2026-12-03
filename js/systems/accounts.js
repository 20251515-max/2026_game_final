import { CONFIG } from '../config/gameConfig.js';
import { storage } from './storage.js';
import { state } from './state.js';

// 아이디(사용자) 관리 (spec.md "사용자(아이디)")
// 화면에 보이는 아이디(id)와 저장에 쓰는 내부 번호(key)를 나눠, 아이디 글자가 저장 키에 영향을 주지 않게 한다.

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

  // 새 아이디를 만들고 바로 그 아이디로 시작한다. 새 아이디는 입양 전 상태부터 시작한다.
  create(rawId) {
    if (this.getCreateBlock(rawId)) return null;
    const users = this.list();
    const user = { key: createKey(users), id: rawId.trim(), createdAt: Date.now() };
    storage.saveUsers([...users, user]);
    this.select(user);
    return user;
  },

  // 고른 아이디의 데이터만 불러온다. 이전 사용자의 데이터는 메모리에서 바뀐다.
  select(user) {
    currentUser = user;
    state.load(user.key);
  },
};
