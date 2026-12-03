import { CONFIG } from '../config/gameConfig.js';
import { MINIGAMES } from '../data/minigameData.js';

const SAVE_KEY = 'monggle-village-save';

// 저장 항목을 늘릴 때는 여기에 기본값을 추가한다. 예전 저장 데이터에는 기본값이 채워진다.
function createDefault() {
  return {
    points: CONFIG.startPoints,
    visitedVillage: false,
    animals: [], // { species, name, stage } — 여러 마리 육성에 대비해 배열로 둔다
    unlockedGames: MINIGAMES.filter((g) => g.unlockStage <= 1).map((g) => g.id),
  };
}

let data = createDefault();

function save() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

export const state = {
  load() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    try {
      data = { ...createDefault(), ...JSON.parse(raw) };
    } catch {
      data = createDefault();
    }
  },

  get points() {
    return data.points;
  },

  get visitedVillage() {
    return data.visitedVillage;
  },

  // MVP는 한 마리만 키운다
  get animal() {
    return data.animals[0] ?? null;
  },

  get isAdopted() {
    return data.animals.length > 0;
  },

  isGameUnlocked(id) {
    return data.unlockedGames.includes(id);
  },

  markVillageVisited() {
    data.visitedVillage = true;
    save();
  },

  adopt(species, name) {
    data.animals.push({ species, name, stage: 1 });
    save();
  },

  addPoints(amount) {
    data.points += amount;
    save();
  },
};
