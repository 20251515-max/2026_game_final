import { CONFIG } from '../config/gameConfig.js';
import { addText } from './theme.js';
import { createBubble } from './bubbleView.js';
import { createButton } from './button.js';
import { createAnimal } from './animalView.js';

// 동물이 말풍선으로 대사를 하나씩 말하는 대화 화면 (화면 전체를 덮는다, 위쪽 막대는 남긴다).
// 스페이스바나 화면을 누르면 다음 대사, [건너뛰기]를 누르면 바로 끝난다. 끝나면 지우고 onDone()을 부른다.
const TOP = 90; // 위쪽 막대 아래부터 덮는다
const DEPTH = 500;

export function showDialogue(scene, { species, lines, onDone }) {
  const { width, height } = CONFIG;
  const layer = scene.add.container(0, 0).setDepth(DEPTH);
  const cover = scene.add.rectangle(width / 2, (height + TOP) / 2, width, height - TOP, 0xfff6e5, 0.96).setInteractive();
  const animal = createAnimal(scene, 330, 470, species, { scale: 1.1, mood: 'happy' });
  const bubble = createBubble(scene, 800, 290, 640, 200);
  const text = addText(scene, 0, 0, '', 'body').setWordWrapWidth(580, true);
  bubble.add(text);
  const guide = addText(scene, 800, 430, '스페이스바나 화면을 누르면 다음으로', 'small');
  layer.add([cover, animal, bubble, guide]);

  let index = 0;
  let done = false;
  const space = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  const finish = () => {
    if (done) return;
    done = true;
    space.off('down', next);
    layer.destroy();
    skip.destroy();
    onDone();
  };
  const next = () => {
    if (done || scene.time.paused) return; // 중도 포기 팝업이 열려 있으면 넘기지 않는다
    index += 1;
    if (index >= lines.length) finish();
    else text.setText(lines[index]);
  };
  text.setText(lines[0]);
  cover.on('pointerdown', next);
  space.on('down', next);
  const skip = createButton(scene, width - 130, height - 70, '건너뛰기', () => {
    if (!scene.time.paused) finish();
  }, { width: 200, primary: false }).setDepth(DEPTH + 1);
}
