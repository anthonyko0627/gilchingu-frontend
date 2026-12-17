import { test } from "node:test";
import assert from "node:assert/strict";
import { RESULT_MAX_AGE_MS, resumeTrip } from "./trip.mjs";

const stored = { maxSlopeLevel: 3 };
const trip = {
  origin: { name: "안양역" }, destination: { name: "안양시청" }, condition: { maxSlopeLevel: 4 }, storedCondition: stored,
  data: { routes: [{ id: "r1" }, { id: "r2" }] }, foundAt: 1000, selectedId: "r2",
};
test("보던 경로와 고른 길을 그대로 이어 쓴다", () => {
  const r = resumeTrip(trip, { maxSlopeLevel: 3 }, 2000);
  assert.equal(r.selectedId, "r2");
  assert.deepEqual(r.condition, { maxSlopeLevel: 4 });
  assert.equal(r.data.routes.length, 2);
});
test("오래된 결과는 장소만 이어 쓰고 다시 찾는다", () => {
  const r = resumeTrip(trip, stored, 1000 + RESULT_MAX_AGE_MS);
  assert.equal(r.data, null);
  assert.equal(r.destination.name, "안양시청");
});
test("마이페이지에서 조건을 바꿨으면 새 조건으로 다시 찾는다", () => {
  const r = resumeTrip(trip, { maxSlopeLevel: 1 }, 2000);
  assert.equal(r.condition, null);
  assert.equal(r.data, null);
});
test("저장된 것이 없으면 null", () => {
  assert.equal(resumeTrip(null, stored), null);
  assert.equal(resumeTrip({ origin: null, destination: null }, stored), null);
});
