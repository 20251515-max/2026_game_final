import { CONFIG } from '../config/gameConfig.js';
import { ANIMALS } from './animalData.js';
import { ITEMS } from './itemData.js';
import { DOUGHS, FRUITS, TOPPINGS } from './mochiData.js';
import { FILLINGS, KIMBAP_MENUS } from './kimbapData.js';
import { FLAVORS, ICE_TOPPINGS } from './iceCreamData.js';
import { FISHES } from './fishData.js';
import { CHOCOLATES } from './chocolateData.js';
import { CLOUD_SHAPES } from './cloudData.js';
import { PROPS } from './partyData.js';
import { PLANT_STAGES } from '../ui/farmView.js';
import { DODGE_STAGES } from './dodgeStageData.js';
import { OUTFIT_PARTS } from './outfitFitData.js';

// 게임 시작 때 불러 볼 그림 목록 (규격은 design.md "이미지 에셋 규격").
// 파일 이름은 데이터의 id로 만들므로, 데이터에 동물·아이템·재료를 더하면 그림 이름도 자동으로 생긴다.
// 파일이 없으면 불러오기를 건너뛰고, 그리기 파일이 도형으로 그린다. 그림을 넣거나 바꿀 때 코드는 고치지 않는다.
// 틀린 그림 찾기 그림은 문제가 많으므로 여기서 불러오지 않고, 그 판에 나온 문제만 불러온다(SpotDifferenceScene).
const ROOT = 'assets/images';

// 표정 6종 (spec.md "동물 표정"): 기본, 기쁨, 속상함, 배고픔, 꼬질꼬질함, 지루함
export const ANIMAL_MOODS = ['normal', 'happy', 'sad', 'hungry', 'dirty', 'bored'];
const BUILDING_IDS = ['adoption', 'home', 'center', 'shop']; // VillageScene의 건물 id
const UI_ICONS = ['icon_satiety', 'icon_cleanliness', 'icon_happiness', 'icon_xp', 'icon_lock', 'icon_heart_full', 'icon_heart_empty'];

// 그림 이름(확장자를 뺀 파일 이름) → 파일 경로
export function imagePath(folder, key) {
  return `${ROOT}/${folder}/${key}.png`;
}

function entries(folder, keys) {
  return keys.map((key) => ({ key, path: imagePath(folder, key) }));
}

const itemsOf = (...categories) => ITEMS.filter((item) => categories.includes(item.category));

export const ASSETS = [
  ...entries('animals', ANIMALS.flatMap((animal) => CONFIG.stages.flatMap((stage) =>
    ANIMAL_MOODS.map((mood) => `animal_${animal.id}_lv${stage.level}_${mood}`)))),
  ...entries('village', ['title_scene_bg', ...['rabbit', 'dog', 'penguin', 'cat', 'ball', 'bear', 'fox'].map((id) => `title_animal_${id}`)]),
  ...entries('village', ['bg_title', 'bg_village', 'bg_adoption', 'bg_shop', 'bg_result', ...BUILDING_IDS.map((id) => `building_${id}`)]),
  ...entries('room', [...itemsOf('wallpaper', 'floor').map((item) => item.id), 'room_window']),
  ...entries('items', itemsOf('food', 'soap', 'toy', 'furniture', 'outfit').map((item) => `item_${item.id}`)),
  // 착용 의상: 몸 앞 그림, 몸 뒤 그림이 있는 의상(망토)은 _back 그림도
  ...entries('outfits', itemsOf('outfit').flatMap((item) =>
    (OUTFIT_PARTS[item.id]?.backImage ? [`outfit_${item.id}`, `outfit_${item.id}_back`] : [`outfit_${item.id}`]))),
  ...entries('minigames/mochi', [
    'bg_mochi', // 가게 배경 (ui/kitchenBackgroundView.js)
    'mochi_plate',
    ...DOUGHS.map((d) => `mochi_dough_${d.id}`),
    ...FRUITS.map((f) => `mochi_fruit_${f.id}`),
    ...TOPPINGS.filter((t) => t.id !== 'none').map((t) => `mochi_topping_${t.id}`),
    // 만드는 과정(5단계)의 도구와 재료 (ui/mochiKitchenView.js)
    'mochi_tool_bowl', 'mochi_tool_pin', 'mochi_tool_board', 'mochi_dough_ball', 'mochi_dough_flap',
    ...FRUITS.flatMap((f) => [`mochi_fruit_whole_${f.id}`, `mochi_fruit_cut_${f.id}`]),
    ...TOPPINGS.filter((t) => t.id !== 'none').map((t) => `mochi_tool_shaker_${t.id}`),
  ]),
  ...entries('minigames/kimbap', [
    'bg_kimbap', // 가게 배경 (ui/kitchenBackgroundView.js)
    'kimbap_tool_mat', 'kimbap_tool_bowl', 'kimbap_tool_spatula', 'kimbap_tool_sesame', 'kimbap_nori', 'kimbap_rice', 'kimbap_roll',
    ...FILLINGS.map((f) => `kimbap_filling_${f.id}`),
    ...KIMBAP_MENUS.map((m) => `kimbap_menu_${m.id}`),
  ]),
  ...entries('minigames/farm', ['farm_soil', 'farm_soil_wet', 'farm_seed_bag', 'farm_watering_can', 'farm_basket', 'farm_strawberry',
    ...PLANT_STAGES.map((stage) => `farm_plant_${stage}`)]),
  ...entries('minigames/icecream', ['bg_icecream', 'icecream_cone', 'icecream_tool_scoop',
    ...FLAVORS.flatMap((f) => [`icecream_tub_${f.id}`, `icecream_scoop_${f.id}`]),
    ...ICE_TOPPINGS.filter((t) => t.id !== 'none').flatMap((t) => [`icecream_item_${t.id}`, `icecream_topping_${t.id}`])]),
  ...entries('minigames/fishing', ['fishing_pond', 'fishing_rod', 'fishing_bobber', ...FISHES.map((f) => `fishing_fish_${f.id}`)]),
  ...entries('minigames/party', ['party_room', 'party_table', ...PROPS.map((p) => `party_prop_${p.id}`)]),
  ...entries('minigames/cards', ['card_back']),
  ...entries('minigames/delivery', ['delivery_ground', 'delivery_house', 'delivery_post_office', 'delivery_tree', 'delivery_rock', 'delivery_parcel']),
  ...entries('minigames/chocolate', ['chocolate_belt', 'chocolate_box', 'chocolate_trash', 'chocolate_crack',
    ...CHOCOLATES.map((c) => `chocolate_${c.id}`)]),
  ...entries('minigames/cloud', ['cloud_sky', 'cloud_basket', 'cloud_dark', ...CLOUD_SHAPES.map((shape) => `cloud_${shape}`)]),
  ...entries('minigames/dodge', ['dodge_sky', 'dodge_ground', 'dodge_star', 'dodge_flag',
    ...new Set(DODGE_STAGES.flatMap((stage) => stage.obstacles.map((o) => `dodge_${o.type}`)))]),
  ...entries('ui', UI_ICONS),
];
