import { getAnimal } from '../data/animalData.js';
import { drawOutfit } from './outfitView.js';

// 동물을 도형으로 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// mood: 'normal' | 'happy' | 'sad' | 'full'(배부름)
const R = 80;
const EYE = 0x4a3628;
const CHEEK = 0xf5afbd;
const BEAK = 0xf6b53d;

export const STAGE_SCALE = { 1: 0.8, 2: 1.0, 3: 1.2 };

// outfit: 입은 의상 id (없으면 null). container.setOutfit(id)로 바꾼다.
export function createAnimal(scene, x, y, speciesId, { scale = 1, mood = 'normal', outfit = null } = {}) {
  const animal = getAnimal(speciesId);
  const container = scene.add.container(x, y).setScale(scale);
  const outfitBack = scene.add.graphics();
  const g = scene.add.graphics();
  const outfitFront = scene.add.graphics();
  container.add([outfitBack, g, outfitFront]);

  container.setOutfit = (outfitId) => drawOutfit(outfitBack, outfitFront, outfitId);
  container.setOutfit(outfit);

  container.setMood = (nextMood) => {
    g.clear();
    drawEars(g, animal);
    g.fillStyle(animal.body, 1);
    g.fillCircle(0, 0, R);
    g.lineStyle(3, 0x795b46, 0.6);
    g.strokeCircle(0, 0, R);
    if (animal.belly) {
      g.fillStyle(animal.belly, 1);
      g.fillEllipse(0, 14, 124, 128);
    }
    drawFace(g, animal, nextMood);
  };
  container.setMood(mood);
  return container;
}

function drawEars(g, animal) {
  if (animal.ear === 'long') {
    g.fillStyle(animal.earColor, 1);
    g.fillEllipse(-32, -100, 36, 100);
    g.fillEllipse(32, -100, 36, 100);
    g.lineStyle(3, 0x795b46, 0.6);
    g.strokeEllipse(-32, -100, 36, 100);
    g.strokeEllipse(32, -100, 36, 100);
    g.fillStyle(animal.earInner, 1);
    g.fillEllipse(-32, -100, 16, 70);
    g.fillEllipse(32, -100, 16, 70);
  } else if (animal.ear === 'floppy') {
    g.fillStyle(animal.earColor, 1);
    g.fillEllipse(-74, -8, 44, 104);
    g.fillEllipse(74, -8, 44, 104);
  }
}

function drawFace(g, animal, mood) {
  // 눈
  if (mood === 'happy') {
    g.lineStyle(5, EYE, 1);
    g.beginPath();
    g.arc(-28, -8, 10, Math.PI, 0);
    g.strokePath();
    g.beginPath();
    g.arc(28, -8, 10, Math.PI, 0);
    g.strokePath();
  } else if (mood === 'full') {
    g.lineStyle(5, EYE, 1);
    g.lineBetween(-38, -10, -18, -10);
    g.lineBetween(18, -10, 38, -10);
  } else {
    g.fillStyle(EYE, 1);
    g.fillCircle(-28, -10, 8);
    g.fillCircle(28, -10, 8);
  }
  if (mood === 'sad') {
    g.lineStyle(4, EYE, 1);
    g.lineBetween(-40, -30, -18, -24);
    g.lineBetween(40, -30, 18, -24);
  }

  // 볼
  g.fillStyle(CHEEK, 0.7);
  g.fillEllipse(-46, 14, 24, 14);
  g.fillEllipse(46, 14, 24, 14);

  // 펭귄 부리
  if (animal.id === 'penguin') {
    g.fillStyle(BEAK, 1);
    g.fillTriangle(-10, 6, 10, 6, 0, 18);
  }

  // 입
  g.lineStyle(4, EYE, 1);
  g.beginPath();
  if (mood === 'happy') {
    g.arc(0, 24, 14, 0, Math.PI);
  } else if (mood === 'sad') {
    g.arc(0, 40, 10, Math.PI, 0);
  } else if (mood === 'full') {
    g.arc(0, 28, 7, 0, Math.PI * 2);
  } else {
    g.arc(0, 26, 8, 0, Math.PI);
  }
  g.strokePath();
}
