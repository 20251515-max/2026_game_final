// 앞 낱말의 받침에 맞춰 조사를 고른다. 예: josa('모찌', '은', '는') → '는'
// 한글로 끝나지 않으면 '은(는)'처럼 둘 다 적는다.
export function josa(word, withBatchim, withoutBatchim) {
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return `${withBatchim}(${withoutBatchim})`;
  return (code - 0xac00) % 28 === 0 ? withoutBatchim : withBatchim;
}
