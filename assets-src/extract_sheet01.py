# gemini-sheet-01.png에서 게임 그림을 잘라 assets/images에 저장한다.
# 실행: 프로젝트 폴더에서  python assets-src/extract_sheet01.py   (Pillow, numpy 필요)
# 게임은 이 파일을 쓰지 않는다. 시트를 다시 만들면 좌표(BOX)만 고쳐 다시 실행한다.
from collections import deque
import os
import numpy as np
from PIL import Image

SHEET = 'assets-src/gemini-sheet-01.png'
OUT = 'assets/images'
TOL = 14          # 이웃한 배경 픽셀의 색 차이 허용값 (윤곽선에서 멈춘다)
BG_TOL = 34       # 테두리 평균색(배경색)과의 차이 허용값 (빨간 사과처럼 윤곽이 연한 그림을 지키기 위해)
KEEP_RATIO = 0.12  # 가장 큰 덩어리의 12%보다 작은 조각(글자, 반짝이)은 버린다

sheet = np.asarray(Image.open(SHEET).convert('RGB')).astype(int)


def grow(mask, steps, value):
    """mask를 steps픽셀만큼 키운다(value=True) 또는 줄인다(value=False)."""
    m = mask.copy()
    for _ in range(steps):
        p = np.pad(m, 1, constant_values=not value)
        nb = [p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]]
        m = np.logical_or.reduce(nb) if value else np.logical_and.reduce(nb)
    return m


CLOSE = 3  # 윤곽선의 작은 틈(흐린 선) 때문에 흰 안쪽까지 지워지는 것을 막는다


def fill_inside(mask):
    """윤곽선 틈을 메운 뒤 바깥과 이어지지 않은 안쪽을 모두 그림으로 채운다."""
    closed = np.pad(grow(np.pad(mask, CLOSE), CLOSE, True), 1)
    h, w = closed.shape
    outside = np.zeros_like(closed)
    outside[0, 0] = True
    q = deque([(0, 0)])
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and not closed[ny, nx] and not outside[ny, nx]:
                outside[ny, nx] = True
                q.append((ny, nx))
    solid = grow(~outside, CLOSE, False)[1 + CLOSE:-1 - CLOSE, 1 + CLOSE:-1 - CLOSE]
    return solid | mask


def cut(box):
    """box 안을 잘라 배경을 지운 RGBA 그림(여백 없이)으로 돌려준다."""
    x0, y0, x1, y1 = box
    rgb = sheet[y0:y1, x0:x1]
    h, w, _ = rgb.shape
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        q.extend([(0, x), (h - 1, x)])
    for y in range(h):
        q.extend([(y, 0), (y, w - 1)])
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    near_bg = np.abs(rgb - np.median(border, axis=0)).max(axis=2) <= BG_TOL
    q = deque(p for p in q if near_bg[p])
    for y, x in q:
        bg[y, x] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] \
                    and np.abs(rgb[ny, nx] - rgb[y, x]).max() <= TOL:
                bg[ny, nx] = True
                q.append((ny, nx))

    # 배경이 아닌 덩어리 중 큰 것만 남긴다
    fg = ~bg
    label = np.zeros((h, w), int)
    sizes = [0]
    for sy in range(h):
        for sx in range(w):
            if fg[sy, sx] and not label[sy, sx]:
                n = len(sizes)
                label[sy, sx] = n
                q = deque([(sy, sx)])
                count = 0
                while q:
                    y, x = q.popleft()
                    count += 1
                    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                        if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not label[ny, nx]:
                            label[ny, nx] = n
                            q.append((ny, nx))
                sizes.append(count)
    biggest = max(sizes)
    keep = [i for i, s in enumerate(sizes) if i and s >= biggest * KEEP_RATIO]
    mask = fill_inside(np.isin(label, keep))

    ys, xs = np.nonzero(mask)
    t, b, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([rgb, np.where(mask, 255, 0)]).astype(np.uint8)[t:b, l:r]
    return Image.fromarray(rgba, 'RGBA')


def fit(img, size, fill=0.9, bottom=None):
    """투명 캔버스(size) 가운데에 비율을 지켜 넣는다. bottom: 아래 여백 비율(발끝 맞춤)."""
    cw, ch = size
    s = min(cw * fill / img.width, ch * fill / img.height)
    img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    canvas = Image.new('RGBA', size, (0, 0, 0, 0))
    x = (cw - img.width) // 2
    y = (ch - img.height) // 2 if bottom is None else round(ch * (1 - bottom)) - img.height
    canvas.alpha_composite(img, (x, y))
    return canvas


def tile(box, size, tile_h):
    """box 안쪽 무늬를 tile_h 높이로 키워 size를 채울 때까지 이어 붙인다 (불투명)."""
    x0, y0, x1, y1 = box
    piece = Image.fromarray(sheet[y0:y1, x0:x1].astype(np.uint8), 'RGB')
    piece = piece.resize((round(piece.width * tile_h / piece.height), tile_h), Image.LANCZOS)
    out = Image.new('RGB', size)
    for x in range(0, size[0], piece.width):
        for y in range(0, size[1], piece.height):
            out.paste(piece, (x, y))
    return out


def save(img, folder, key):
    path = os.path.join(OUT, folder, key + '.png')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)
    print(path, img.size)


# ── 동물 (384×384, 발끝 아래 5% 여백). 시트에는 단계마다 기본 표정 하나만 있다.
ROWS = {1: (42, 140), 2: (140, 238), 3: (237, 350)}
COLS = {'rabbit': (65, 170), 'dog': (170, 295), 'penguin': (292, 405),
        'cat': (405, 520), 'bear': (520, 635), 'fox': (632, 752)}
for species, (x0, x1) in COLS.items():
    for level, (y0, y1) in ROWS.items():
        save(fit(cut((x0, y0, x1, y1)), (384, 384), bottom=0.05), 'animals', f'animal_{species}_lv{level}_normal')

# 표정 견본(토끼)은 얼굴 흰색이 배경과 비슷해 깨끗하게 분리되지 않아 쓰지 않는다 (표정은 다시 제작).

# ── 건물 (300×300, 아래쪽 맞춤)
BUILDINGS = {'home': (1266, 34, 1399, 143), 'adoption': (1399, 34, 1525, 143),
             'shop': (1266, 180, 1399, 293), 'center': (1399, 180, 1525, 293)}
for bid, box in BUILDINGS.items():
    save(fit(cut(box), (300, 300), fill=0.96, bottom=0.02), 'village', f'building_{bid}')

# ── 아이템 아이콘 (256×256)
ITEMS = {
    'carrot_cookie': (12, 538, 84, 611), 'apple': (84, 538, 154, 611), 'milk': (154, 538, 214, 611),
    'strawberry': (214, 538, 276, 611), 'mochi': (276, 538, 348, 611), 'cake': (346, 538, 410, 611),
    'sandwich': (410, 538, 486, 611),
    'bubble_soap': (504, 538, 580, 611), 'strawberry_soap': (578, 532, 656, 611), 'rainbow_soap': (654, 538, 730, 611),
    'ball': (752, 538, 826, 613), 'doll': (828, 532, 896, 611), 'frisbee': (894, 538, 976, 611),
    'ribbon': (992, 538, 1070, 611), 'hat': (1068, 538, 1148, 611), 'cape': (1146, 538, 1226, 611),
    'cushion': (856, 405, 968, 485), 'small_table': (966, 400, 1060, 482), 'plant': (1062, 390, 1140, 486),
    'bookshelf': (1146, 380, 1246, 486), 'sofa': (1250, 395, 1400, 482), 'bed': (1398, 380, 1512, 486),
}
for iid, box in ITEMS.items():
    save(fit(cut(box), (256, 256)), 'items', f'item_{iid}')

# ── 벽지 1280×256, 바닥 1280×360 (견본 안쪽 무늬를 이어 붙인다)
WALLS = {'wall_basic': (356, 412, 398, 478), 'wall_stripe': (418, 412, 462, 478),
         'wall_dot': (478, 412, 514, 478), 'wall_star': (534, 412, 574, 478)}
# 시트의 바닥 견본 순서: 기본(밝은 나무), 나무(짙은 나무), 체크, 카펫(크림색)
FLOORS = {'floor_basic': (606, 412, 650, 478), 'floor_wood': (666, 412, 710, 478),
          'floor_check': (728, 412, 772, 478), 'floor_carpet': (788, 412, 836, 478)}
for key, box in WALLS.items():
    save(tile(box, (1280, 256), 128), 'room', key)
for key, box in FLOORS.items():
    save(tile(box, (1280, 360), 180), 'room', key)

# ── 장애물 피하기
save(tile((342, 804, 408, 846), (1280, 120), 120), 'minigames/dodge', 'dodge_ground')
save(fit(cut((414, 784, 480, 840)), (96, 72), fill=0.98, bottom=0.0), 'minigames/dodge', 'dodge_rock')
save(fit(cut((604, 784, 656, 838)), (80, 64), fill=0.98), 'minigames/dodge', 'dodge_bee')
save(fit(cut((655, 784, 708, 836)), (64, 64), fill=0.95), 'minigames/dodge', 'dodge_star')
save(fit(cut((710, 774, 790, 839)), (128, 192), fill=0.98, bottom=0.0), 'minigames/dodge', 'dodge_flag')

# ── 공통 UI 아이콘 (64×64). 포인트(동전)는 경험치 뜻과 달라 icon_xp로 쓰지 않는다.
UI = {'icon_satiety': (30, 878, 72, 926), 'icon_cleanliness': (92, 878, 146, 926),
      'icon_happiness': (156, 878, 204, 926), 'icon_lock': (282, 872, 328, 928),
      'icon_heart_full': (340, 878, 390, 926), 'icon_heart_empty': (400, 878, 450, 926)}
for key, box in UI.items():
    save(fit(cut(box), (64, 64), fill=0.94), 'ui', key)
