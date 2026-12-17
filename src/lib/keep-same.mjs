/**
 * next 에서 내용이 prev 와 같은 항목은 prev 의 객체를 그대로 쓴다.
 * 저장 데이터를 다시 읽거나 서버에서 받으면 내용이 같아도 새 객체가 되어, 바뀐 것으로 보고 길을 다시 찾게 되기 때문이다.
 */
export function keepSame(prev, next) {
  const out = { ...next };
  for (const key of Object.keys(next)) {
    if (prev[key] !== next[key] && JSON.stringify(prev[key]) === JSON.stringify(next[key])) out[key] = prev[key];
  }
  return out;
}
