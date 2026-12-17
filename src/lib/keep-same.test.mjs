import { test } from "node:test";
import assert from "node:assert/strict";
import { keepSame } from "./keep-same.mjs";

const prev = { condition: { maxSlopeLevel: 3 }, recentRoutes: [{ id: "a" }], session: null };

test("내용이 같으면 이전 객체를 그대로 쓴다 (다른 탭이 최근 경로만 바꿔도 조건은 그대로)", () => {
  const next = keepSame(prev, { condition: { maxSlopeLevel: 3 }, recentRoutes: [{ id: "b" }, { id: "a" }], session: null });
  assert.equal(next.condition, prev.condition);
  assert.deepEqual(next.recentRoutes, [{ id: "b" }, { id: "a" }]);
});
test("내용이 바뀌면 새 값을 쓴다", () => assert.deepEqual(keepSame(prev, { condition: { maxSlopeLevel: 4 } }), { condition: { maxSlopeLevel: 4 } }));
