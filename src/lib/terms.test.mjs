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

test("외부로 보내는 정보를 줄여 말하지 않는다 (검토 지적)", () => {
  const text = all(privacy);
  assert.ok(!text.includes("만 보내요"), "'~만 보내요' 처럼 범위를 좁혀 말하지 않는다");
  assert.ok(text.includes("카카오 지도"), "지도는 브라우저가 카카오에 직접 접속");
  assert.ok(text.includes("접속 IP"), "지도·로그인 서버에 IP 가 전달됨");
  assert.ok(text.includes("장소 이름"), "T맵·행안부에 장소 이름도 감");
  assert.ok(text.includes("sessionStorage"), "가입 중 로그인 정보는 sessionStorage");
  assert.ok(text.includes("가입하면"), "로그인 전 저장한 것은 가입할 때 계정으로 옮김");
  assert.ok(text.includes("이용 기록"), "가입·동의 시각 등 서비스 이용 기록");
});

test("확인된 회사 정보와 문의처", () => {
  const text = all(privacy);
  assert.ok(text.includes("티맵모빌리티 주식회사"));
  assert.ok(text.includes("support.google.com/policies/contact/general_privacy_form"));
  assert.ok(text.includes("oracle.com/legal/privacy/rights"));
});

test("보던 길 찾기를 탭에 잠깐 남긴다고 적혀 있다", () => assert.ok(all(privacy).includes("지금 보고 있는 길 찾기")));
