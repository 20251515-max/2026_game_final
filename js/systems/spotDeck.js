import { SPOT_PUZZLES } from '../data/spotData.js';
import { state } from './state.js';

// 틀린 그림 찾기 출제 순서. 등록된 문제를 모두 한 번씩 무작위 순서로 낸 뒤 다시 섞는다.
// 새로 섞을 때도 바로 앞 문제가 연달아 나오지 않게 한다. 출제 순서는 아이디별로 저장된다.
// 문제를 추가하면(spotData.js) 다음 번 섞을 때부터 함께 나온다.
export function drawNextPuzzle() {
  const ids = SPOT_PUZZLES.map((puzzle) => puzzle.id);
  const { last } = state.spotDeck;
  let queue = state.spotDeck.queue.filter((id) => ids.includes(id)); // 지워진 문제는 뺀다

  if (queue.length === 0) {
    queue = Phaser.Utils.Array.Shuffle([...ids]);
    if (queue.length > 1 && queue[0] === last) queue.push(queue.shift());
  }

  const id = queue.shift();
  state.setSpotDeck({ queue, last: id });
  return SPOT_PUZZLES.find((puzzle) => puzzle.id === id);
}
