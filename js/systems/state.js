import { CONFIG } from '../config/gameConfig.js';
import { MINIGAMES } from '../data/minigameData.js';
import { ITEMS } from '../data/itemData.js';
import { storage } from './storage.js';

// 저장 항목을 늘릴 때는 여기에 기본값을 추가한다. 예전 저장 데이터에는 기본값이 채워진다.
function createDefault() {
  return {
    points: CONFIG.startPoints,
    visitedVillage: false,
    animals: [], // 입양한 순서대로 { species, name, stage, xp, stats, outfit }
    activeAnimal: 0, // 함께 지내는 친구 번호 (animals의 순서). 예전 저장 데이터는 첫 번째 친구
    unlockedGames: MINIGAMES.filter((g) => g.unlockStage <= 1).map((g) => g.id),
    // 보유 아이템 { 아이템 id: 개수 }. 기본 벽지·바닥은 처음부터 1개씩 갖고 있다.
    inventory: Object.fromEntries(ITEMS.filter((item) => item.isDefault).map((item) => [item.id, 1])),
    // 우리 집에 적용한 벽지·바닥(처음에는 기본)과 놓은 가구 [{ id: 가구 아이템 id, x, y }]
    room: { wallpaper: 'wall_basic', floor: 'floor_basic', furniture: [] },
    // 틀린 그림 찾기에서 이번 차례에 아직 안 낸 문제 id와 마지막으로 낸 문제 id (systems/spotDeck.js)
    spotDeck: { queue: [], last: null },
    // 기록형 미니게임의 게임별 최고 기록 { 게임 id: 기록 }. 예전 저장 데이터는 빈 기록으로 시작한다.
    bestScores: {},
  };
}

let data = createDefault();
let userKey = null; // 지금 플레이 중인 아이디의 내부 번호 (systems/accounts.js에서 정한다)

// 성장 단계까지의 미니게임을 열린 목록에 넣는다. 새로 열린 id를 돌려준다.
function unlockGamesUpTo(stage) {
  const opened = MINIGAMES.filter((g) => g.unlockStage <= stage && !data.unlockedGames.includes(g.id)).map((g) => g.id);
  data.unlockedGames.push(...opened);
  return opened;
}

function save() {
  if (!userKey) throw new Error('아이디를 고르기 전에는 저장할 수 없어요');
  storage.saveUserData(userKey, data);
}

export const state = {
  // ONE store's exit event allows only a short, synchronous save window.
  saveNow() {
    if (!userKey) return false;
    save();
    return true;
  },

  // 아이디를 고를 때 accounts.js가 부른다. 저장 데이터가 없으면 새로 시작한다.
  load(key) {
    userKey = key;
    const saved = storage.loadUserData(key);
    data = saved ? { ...createDefault(), ...saved } : createDefault();
    // 가구 배치가 생기기 전의 저장 데이터에는 빈 배치를 채운다
    data.room = { ...createDefault().room, ...data.room };
    // 상태 수치가 생기기 전에 입양한 동물에게 기본값을 채운다
    data.animals = data.animals.map((a) => ({ xp: 0, stats: { ...CONFIG.care.initialStats }, outfit: null, ...a }));
    if (!data.animals[data.activeAnimal]) data.activeAnimal = 0;
    // 성장 단계와 열린 미니게임이 어긋난 저장 데이터를 맞춘다 (메모리에서만, 다음 저장 때 반영)
    if (data.animals.length) unlockGamesUpTo(this.highestStage);
  },

  // 게임 종료 때 accounts.js가 부른다. 마지막으로 저장한 뒤 메모리를 비워
  // 다음 사용자에게 이전 사용자의 데이터가 남지 않게 한다.
  unload() {
    if (userKey) save();
    userKey = null;
    data = createDefault();
  },

  get points() {
    return data.points;
  },

  get visitedVillage() {
    return data.visitedVillage;
  },

  // 함께 지내는 친구 (입양 전이면 null)
  get animal() {
    return data.animals[data.activeAnimal] ?? null;
  },

  // 입양한 모든 친구 (입양한 순서)
  get animals() {
    return data.animals;
  },

  get activeAnimalIndex() {
    return data.activeAnimal;
  },

  // 지금까지 키운 가장 높은 단계. 미니게임·상점 아이템 해금의 기준 (입양 전이면 1)
  get highestStage() {
    return data.animals.reduce((top, a) => Math.max(top, a.stage), 1);
  },

  // 친구가 3마리 미만이고 모두 Lv.3이면 한 마리 더 입양할 수 있다. 막혀 있으면 이유: 'full' | 'growing'
  getAdoptBlock() {
    if (data.animals.length >= CONFIG.maxAnimals) return 'full';
    const top = CONFIG.stages[CONFIG.stages.length - 1].level;
    if (data.animals.some((a) => a.stage < top)) return 'growing';
    return null;
  },

  // 함께 지내는 친구를 앞(-1)·뒤(+1)로 바꾼다 (끝에서는 처음으로 돌아간다)
  switchAnimal(step) {
    const count = data.animals.length;
    data.activeAnimal = (data.activeAnimal + step + count) % count;
    save();
  },

  get isAdopted() {
    return data.animals.length > 0;
  },

  isGameUnlocked(id) {
    return data.unlockedGames.includes(id);
  },

  // 성장: 단계를 올리고 그 단계까지의 미니게임을 연다. 새로 열린 미니게임 id를 돌려준다.
  // 언제 성장할지는 systems/care.js에서 정한다.
  growTo(stage) {
    this.animal.stage = stage;
    const opened = unlockGamesUpTo(stage);
    save();
    return opened;
  },

  get room() {
    return data.room;
  },

  // 벽지·바닥 바꾸기 (무료). part: 'wallpaper' | 'floor'. 가지고 있는지는 장면에서 보유 목록으로만 고르게 해 보장한다.
  setRoomItem(part, itemId) {
    data.room = { ...data.room, [part]: itemId };
    save();
  },

  // 놓은 가구 수. 보유 수량에서 이 수를 뺀 만큼 더 놓을 수 있다 (보유 수량 자체는 줄지 않는다).
  countPlacedFurniture(itemId) {
    return data.room.furniture.filter((f) => f.id === itemId).length;
  },

  // 가구 놓기. 더 놓을 수 있는지는 장면에서 먼저 확인한다. 저장된 배치 항목을 돌려준다.
  placeFurniture(itemId, x, y) {
    const placed = { id: itemId, x, y };
    data.room.furniture.push(placed);
    save();
    return placed;
  },

  // placed: placeFurniture가 돌려준(또는 room.furniture에 있는) 항목
  moveFurniture(placed, x, y) {
    placed.x = x;
    placed.y = y;
    save();
  },

  // 가구 보관: 집에서 빼면 다시 놓을 수 있는 수량이 하나 늘어난다
  storeFurniture(placed) {
    data.room.furniture = data.room.furniture.filter((f) => f !== placed);
    save();
  },

  // 의상은 한 번에 1개만 입는다. null이면 벗는다. 가지고 있는지는 장면에서 보유 목록으로만 고르게 해 보장한다.
  setOutfit(itemId) {
    this.animal.outfit = itemId;
    save();
  },

  get spotDeck() {
    return data.spotDeck;
  },

  setSpotDeck(deck) {
    data.spotDeck = deck;
    save();
  },

  markVillageVisited() {
    data.visitedVillage = true;
    save();
  },

  // 새 친구는 함께 지내는 친구가 된다. 입양할 수 있는지는 장면에서 getAdoptBlock으로 먼저 확인한다.
  adopt(species, name) {
    data.animals.push({ species, name, stage: 1, xp: 0, stats: { ...CONFIG.care.initialStats }, outfit: null });
    data.activeAnimal = data.animals.length - 1;
    save();
  },

  // 기록형 미니게임의 최고 기록 (아직 기록이 없으면 null)
  getBestScore(gameId) {
    return data.bestScores[gameId] ?? null;
  },

  // 이번 기록이 최고 기록보다 높을 때만 바꾸고 저장한다. 바꿨으면 true
  updateBestScore(gameId, score) {
    const best = this.getBestScore(gameId);
    if (best !== null && score <= best) return false;
    data.bestScores = { ...data.bestScores, [gameId]: score };
    save();
    return true;
  },

  addPoints(amount) {
    data.points += amount;
    save();
  },

  getItemCount(itemId) {
    return data.inventory[itemId] ?? 0;
  },

  // 구매 가능 여부는 systems/shop.js에서 먼저 확인한다
  purchase(itemId, price) {
    data.points -= price;
    data.inventory[itemId] = this.getItemCount(itemId) + 1;
    save();
  },

  // 돌봄 결과를 반영한다. 수치는 0~최대치 안에서만 바뀐다. 실제로 바뀐 양을 돌려준다.
  // 사용 가능 여부는 systems/care.js에서 먼저 확인한다
  // consumedItemId: 쓰면 줄어드는 아이템(음식, 비누)일 때만 준다. 장난감은 줄지 않는다.
  applyCare(statChanges, xp, consumedItemId = null) {
    const animal = this.animal;
    const changed = {};
    for (const [key, amount] of Object.entries(statChanges)) {
      const before = animal.stats[key];
      animal.stats[key] = Math.min(CONFIG.care.statMax, Math.max(0, before + amount));
      changed[key] = animal.stats[key] - before;
    }
    animal.xp += xp;
    if (consumedItemId) data.inventory[consumedItemId] -= 1;
    save();
    return changed;
  },
};
