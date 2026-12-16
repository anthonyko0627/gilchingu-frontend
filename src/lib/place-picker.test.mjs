import { test } from "node:test";
import assert from "node:assert/strict";
import { canSearchRoute, originFromRecent, shouldShowSaved } from "./place-picker.mjs";

test("저장 장소가 없으면 목록을 열지 않는다", () => assert.equal(shouldShowSaved({ query: "", value: null, savedCount: 0 }), false));
test("빈칸이면 저장 장소 목록을 보인다", () => assert.equal(shouldShowSaved({ query: "  ", value: null, savedCount: 2 }), true));
test("고른 장소 이름 그대로면 목록을 보인다", () => assert.equal(shouldShowSaved({ query: "집", value: { name: "집" }, savedCount: 1 }), true));
test("글자를 입력 중이면 검색 결과를 보인다", () => assert.equal(shouldShowSaved({ query: "평촌", value: { name: "집" }, savedCount: 1 }), false));
test("출발지·도착지 둘 다 있어야 길을 찾는다", () => {
  assert.equal(canSearchRoute(null, { name: "평촌역" }), false);
  assert.equal(canSearchRoute({ name: "집" }, null), false);
  assert.equal(canSearchRoute({ name: "집" }, { name: "평촌역" }), true);
});
test("옛 '현재 위치' 기록은 지금 출발지를 유지한다", () => {
  const cur = { name: "집" };
  assert.equal(originFromRecent({ name: "현재 위치", lat: 1, lng: 2 }, cur), cur);
  assert.equal(originFromRecent({ name: "현재 위치" }, null), null);
});
test("일반 기록은 기록의 출발지를 쓴다", () => {
  const rec = { name: "안양시청" };
  assert.equal(originFromRecent(rec, { name: "집" }), rec);
});
