import { test } from "node:test";
import assert from "node:assert/strict";
import { CONSENTS, DOCUMENTS, findDocument, TERMS_VERSION } from "./terms.js";

const privacy = findDocument("privacy");
const all = (d) => [d.summary, ...d.sections.flat()].join("\n");

test("가입 동의 항목", () => {
  assert.deepEqual(CONSENTS.map((c) => [c.id, c.required]), [["age14", true], ["service", true], ["privacy-consent", true], ["notify", false]]);
  assert.equal(CONSENTS.find((c) => c.id === "privacy-consent").docHref, "/terms/privacy");
});

test("공개 문서는 서비스 이용약관과 개인정보처리방침뿐", () => {
  assert.deepEqual(DOCUMENTS.map((d) => d.id), ["service", "privacy"]);
  assert.equal(findDocument("location"), undefined);
  assert.equal(findDocument("notify"), undefined);
});

test("처리방침 법정 항목이 모두 있다", () => {
  const headings = privacy.sections.map(([h]) => h).join("|");
  for (const word of ["처리 목적", "처리하는 개인정보", "보유", "파기", "제3자 제공", "위탁", "국외 이전", "권리", "안전성", "자동", "만 14세", "보호책임자", "권익침해", "변경"])
    assert.ok(headings.includes(word), word);
});

test("보호책임자와 연락처", () => {
  assert.ok(all(privacy).includes("KoKyeongwan"));
  assert.ok(all(privacy).includes("gilchingu2@gmail.com"));
});

test("외부 서비스가 모두 적혀 있다", () => {
  for (const name of ["Google", "카카오", "T맵", "행정안전부", "Oracle", "TiDB", "Vercel"]) assert.ok(all(privacy).includes(name), name);
});

test("기기 위치는 수집하지 않는다고 적고, 위치 관련 옛 문구는 없다", () => {
  assert.ok(all(privacy).includes("기기 위치"));
  const everything = [...DOCUMENTS.map(all), ...CONSENTS.map((c) => c.title + c.body)].join("\n");
  assert.ok(!everything.includes("현재 위치"));
  assert.ok(!everything.includes("위치기반"));
});

test("시행일", () => assert.equal(TERMS_VERSION.effectiveDate, "2026-12-17"));
