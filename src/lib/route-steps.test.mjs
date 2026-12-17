import { test } from "node:test";
import assert from "node:assert/strict";
import { countCautions, distanceByLevel, roadName, summarizeSteps } from "./route-steps.mjs";

const step = (name, distanceM, facility = "11") => ({ description: `${name}, ${distanceM}m`, distanceM, facility });
const flat = (distanceM) => [{ level: 1, distanceM }];
const brief = (steps, sections = flat(1000)) => summarizeSteps({ steps, sections }).map((x) => `${x.title} ${x.distanceM} x${x.crossings}`);

test("T맵 문구에서 길 이름만 꺼낸다", () => {
  assert.equal(roadName("태평로, 117m"), "태평로");
  assert.equal(roadName("관평로182번길, 20m"), "관평로182번길");
  assert.equal(roadName(", 21m"), null);
  assert.equal(roadName("보행자도로, 12m"), null);
  assert.equal(roadName(undefined), null);
});
test("같은 길은 하나로 합치고 횡단보도는 센다", () =>
  assert.deepEqual(brief([step("관악대로", 122), step("보행자도로", 33, "15"), step("관악대로", 90), step("", 136), step("관악대로", 64)]), ["관악대로 445 x1"]));
test("짧게 스치는 길은 앞 길에 합친다", () =>
  assert.deepEqual(brief([step("동안로", 300), step("학의로", 11), step("동안로", 141), step("달안로", 242)]), ["동안로 452 x0", "달안로 242 x0"]));
test("긴 이름 없는 길은 이름을 지어내지 않고 따로 둔다", () =>
  assert.deepEqual(brief([step("달안로", 200), step("", 187), step("보행자도로", 127)]), ["달안로 200 x0", "보행자 길 314 x0"]));
test("계단은 아무리 짧아도 사라지지 않는다", () =>
  assert.deepEqual(brief([step("태평로", 100), step("", 3, "17"), step("태평로", 100)]), ["태평로 100 x0", "계단 3 x0", "태평로 100 x0"]));
test("이어진 지하보도 조각은 하나로", () =>
  assert.deepEqual(brief([step("", 21, "14"), step("", 26, "14"), step("", 44, "14"), step("태평로", 100)]), ["지하보도 91 x0", "태평로 100 x0"]));
test("지나치게 긴 다리는 보통 길로 본다", () => assert.deepEqual(brief([step("", 1418, "1")]), ["보행자 길 1418 x0"]));
test("가파른 구간은 그 길에 가장 높은 단계로 붙는다", () => {
  const list = summarizeSteps({
    steps: [step("가로", 100), step("나로", 100)],
    sections: [{ level: 1, distanceM: 120 }, { level: 3, distanceM: 20 }, { level: 5, distanceM: 30 }, { level: 1, distanceM: 30 }],
  });
  assert.equal(list[0].steep, null);
  assert.deepEqual(list[1].steep, { level: 5, distanceM: 30 });
});
test("두 길에 걸친 짧고 가파른 구간도 빠지지 않는다", () => {
  const list = summarizeSteps({ steps: [step("가로", 100), step("나로", 100)], sections: [{ level: 1, distanceM: 97 }, { level: 5, distanceM: 6 }, { level: 1, distanceM: 97 }] });
  assert.ok(list.some((x) => x.steep?.level === 5));
});
test("짧은 급경사 주의는 그 길에만 붙고, 이어진 구간은 한 곳으로 센다", () => {
  const sections = [{ level: 1, distanceM: 120 }, { level: 2, distanceM: 25, caution: true }, { level: 3, distanceM: 25, caution: true }, { level: 1, distanceM: 30 }];
  assert.deepEqual(summarizeSteps({ steps: [step("가로", 100), step("나로", 100)], sections }).map((x) => x.caution), [false, true]);
  assert.equal(countCautions(sections), 1);
  assert.equal(countCautions([{ level: 1, distanceM: 10 }]), 0);
  assert.equal(countCautions(undefined), 0);
});
test("안내가 없어도 오류가 나지 않는다", () => assert.deepEqual(summarizeSteps({}), []));
test("단계별 거리를 합친다", () =>
  assert.deepEqual(distanceByLevel([{ level: 2, distanceM: 10 }, { level: 1, distanceM: 5 }, { level: 2, distanceM: 7 }]), [{ level: 1, distanceM: 5 }, { level: 2, distanceM: 17 }]));
test("이동장벽은 지나는 길에 붙고, 쓸 수 있는 엘리베이터는 따로 나온다", () => {
  const path = [[37.39, 126.95], [37.39, 126.96], [37.40, 126.96]];
  const at = (type, lat, lng, available = true) => ({ type, lat, lng, available });
  const list = summarizeSteps({
    path, sections: flat(2000), steps: [step("가로", 885), step("나로", 1113)],
    barriers: [at("STAIRS", 37.3901, 126.955), at("CURB", 37.4001, 126.96), at("ELEVATOR", 37.39, 126.951), at("ELEVATOR", 37.395, 126.96, false)],
  });
  assert.deepEqual(list.map((x) => x.barriers.map((b) => b.type)), [["STAIRS"], ["CURB", "ELEVATOR"]]);
  assert.deepEqual(list.map((x) => x.elevators.length), [1, 0]);
});
