import { test } from "node:test";
import assert from "node:assert/strict";
import { samePlace, sameTrip } from "./same-place.mjs";

const kakao = { name: "안양시청", roadAddress: "경기 안양시 동안구 시민대로 235", lat: 37.3943, lng: 126.9568 };
const server = { name: "안양시청", roadAddress: "경기도 안양시 동안구 시민대로 235 (관양동)", lat: 37.39451, lng: 126.95721 };
const other = { name: "안양역", roadAddress: "경기 안양시 만안구 만안로 244", lat: 37.4016, lng: 126.9227 };

test("서버가 바꾼 주소도 같은 곳으로 본다", () => assert.equal(samePlace(kakao, server), true));
test("번지가 다르면 다른 곳", () => assert.equal(samePlace(kakao, { ...server, roadAddress: "경기도 안양시 동안구 시민대로 23" }), false));
test("주소가 없으면 좌표로 본다", () => {
  assert.equal(samePlace({ lat: 37.39, lng: 126.95 }, { lat: 37.39005, lng: 126.95005 }), true);
  assert.equal(samePlace({ lat: 37.39, lng: 126.95 }, { lat: 37.4, lng: 126.95 }), false);
});
test("빈 값은 같은 곳이 아니다", () => assert.equal(samePlace(null, kakao), false));
test("출발·도착이 모두 같아야 같은 경로, 방향이 반대면 다른 경로", () => {
  assert.equal(sameTrip({ origin: kakao, destination: other }, { origin: server, destination: other }), true);
  assert.equal(sameTrip({ origin: kakao, destination: other }, { origin: other, destination: kakao }), false);
});
