import { getAnimal } from '../data/animalData.js';
import { drawOutfit } from './outfitView.js';
import { getOutfitFit } from '../data/outfitFitData.js';
import { hasImage } from './assetImage.js';

// 동물을 도형으로 그린다. 나중에 이미지로 바꿀 때는 이 파일만 고친다.
// mood: 'normal'(기본) | 'happy'(기쁨) | 'sad'(속상함) | 'hungry'(배고픔) | 'dirty'(꼬질꼬질함) | 'bored'(지루함)
const R = 80;
const EYE = 0x4a3628;
const CHEEK = 0xf5afbd;
const BEAK = 0xf6b53d;
const SILHOUETTE = 0x6b5446; // 도감의 아직 못 본 모습 (design.md "동물 도감과 여러 마리")
const SILHOUETTE_CSS = '#6B5446';

// 그림의 윤곽만 한 색으로 칠한 사본을 만든다 (Canvas로 그리는 기기에서도 보이도록 색 입히기(tint) 대신 사본을 쓴다)
function silhouetteKey(scene, key) {
  const silKey = `${key}_silhouette`;
  if (!scene.textures.exists(silKey)) {
    const source = scene.textures.get(key).getSourceImage();
    const texture = scene.textures.createCanvas(silKey, source.width, source.height);
    const ctx = texture.getContext();
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = SILHOUETTE_CSS;
    ctx.fillRect(0, 0, source.width, source.height);
    texture.refresh();
  }
  return silKey;
}

export const STAGE_SCALE = { 1: 0.8, 2: 1.0, 3: 1.2 };

// 그림(design.md): 384×384 캔버스, 발끝이 아래쪽 5% 여백 선에 닿는다.
// 크기 1일 때 320×320으로 보여 주고(가장 큰 Lv.3 크기 1.2에서 384), 발끝을 도형의 발끝(몸 가운데 + R)에 맞춘다.
const IMAGE_SIZE = 320;
const imageAt = (scene) => scene.add.image(0, R, '__DEFAULT').setOrigin(0.5, 0.95).setDisplaySize(IMAGE_SIZE, IMAGE_SIZE).setVisible(false);

// outfit: 입은 의상 id (없으면 null). container.setOutfit(id)로 바꾼다.
// stage: 성장 단계 (그림을 고를 때 쓴다. 크기는 scale로 따로 정한다)
// silhouette: true이면 그 모습의 윤곽만 한 가지 어두운 색으로 (얼굴·무늬·색은 숨긴다)
export function createAnimal(scene, x, y, speciesId, { scale = 1, mood = 'normal', outfit = null, stage = 1, silhouette = false } = {}) {
  const base = getAnimal(speciesId);
  const animal = silhouette ? { ...base, body: SILHOUETTE, earColor: SILHOUETTE, earInner: SILHOUETTE, belly: null } : base;
  const container = scene.add.container(x, y).setScale(scale);
  const outfitBack = scene.add.container();
  const g = scene.add.graphics();
  const bodyImage = imageAt(scene);
  const outfitFront = scene.add.container();
  container.add([outfitBack, g, bodyImage, outfitFront]);

  // 이 단계의 기본 그림이 있으면 그림 동물(표정 그림이 없어도 기본 그림을 쓴다), 없으면 도형 동물
  const isImage = hasImage(scene, `animal_${speciesId}_lv${stage}_normal`);

  // 의상은 종·단계별 자리(data/outfitFitData.js)에 그림 또는 도형으로 입힌다
  container.setOutfit = (outfitId) => {
    drawOutfit(scene, outfitBack, outfitFront, outfitId, getOutfitFit(speciesId, stage, isImage));
  };
  container.setOutfit(outfit);

  // 그 단계·표정의 그림(animal_{종}_lv{단계}_{표정})이 있으면 그림, 표정 그림만 없으면 기본(normal) 그림, 둘 다 없으면 도형
  container.setMood = (nextMood) => {
    g.clear();
    const moodKey = `animal_${speciesId}_lv${stage}_${nextMood}`;
    const key = hasImage(scene, moodKey) ? moodKey : `animal_${speciesId}_lv${stage}_normal`;
    const useImage = hasImage(scene, key);
    if (useImage) bodyImage.setTexture(silhouette ? silhouetteKey(scene, key) : key).setDisplaySize(IMAGE_SIZE, IMAGE_SIZE);
    bodyImage.setVisible(useImage);
    if (useImage) return;
    drawEars(g, animal);
    g.fillStyle(animal.body, 1);
    g.fillCircle(0, 0, R);
    g.lineStyle(3, 0x795b46, 0.6);
    g.strokeCircle(0, 0, R);
    if (animal.belly) {
      g.fillStyle(animal.belly, 1);
      g.fillEllipse(0, 14, 124, 128);
    }
    if (!silhouette) drawFace(g, animal, nextMood);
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
  } else if (animal.ear === 'pointy') {
    [-1, 1].forEach((side) => {
      g.fillStyle(animal.earColor, 1).fillTriangle(side * 74, -30, side * 20, -74, side * 66, -112);
      g.lineStyle(3, 0x795b46, 0.6).strokeTriangle(side * 74, -30, side * 20, -74, side * 66, -112);
      g.fillStyle(animal.earInner, 1).fillTriangle(side * 64, -50, side * 34, -72, side * 60, -96);
    });
  } else if (animal.ear === 'round') {
    [-1, 1].forEach((side) => {
      g.fillStyle(animal.earColor, 1).fillCircle(side * 56, -60, 28);
      g.lineStyle(3, 0x795b46, 0.6).strokeCircle(side * 56, -60, 28);
      g.fillStyle(animal.earInner, 1).fillCircle(side * 56, -60, 15);
    });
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
  } else if (mood === 'bored') {
    // 반쯤 감은 눈: 눈꺼풀 선 아래 반달
    g.fillStyle(EYE, 1);
    g.slice(-28, -10, 8, 0, Math.PI, false).fillPath();
    g.slice(28, -10, 8, 0, Math.PI, false).fillPath();
    g.lineStyle(4, EYE, 1);
    g.lineBetween(-40, -10, -16, -10);
    g.lineBetween(16, -10, 40, -10);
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

  // 꼬질꼬질함: 볼과 몸의 작은 흙 얼룩
  if (mood === 'dirty') {
    g.fillStyle(0x9a7b5f, 0.55);
    g.fillCircle(-52, 36, 9).fillCircle(44, -48, 7).fillCircle(56, 44, 6).fillCircle(-30, -56, 5);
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
  } else if (mood === 'hungry') {
    // 동그랗게 벌린 입과 침 한 방울
    g.arc(0, 30, 8, 0, Math.PI * 2);
  } else if (mood === 'bored') {
    g.moveTo(-10, 30).lineTo(10, 30);
  } else {
    g.arc(0, 26, 8, 0, Math.PI);
  }
  g.strokePath();
  if (mood === 'hungry') g.fillStyle(0x9fd3f0, 1).fillEllipse(12, 44, 8, 12);
}
