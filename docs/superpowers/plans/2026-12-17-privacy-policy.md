# 정식 개인정보처리방침 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/terms/privacy` 를 법정 항목을 갖춘 정식 개인정보처리방침으로 바꾸고, 가입 동의를 "만 14세 이상 · 서비스 이용약관 · 개인정보 수집·이용 동의 · 알림(선택)"으로 정리하며 위치기반서비스 약관을 없앤다.

**Architecture:** `src/lib/terms.js` 의 한 목록(`TERMS`)을 둘로 나눈다 — 가입 화면용 동의 항목 `CONSENTS` 와 공개 문서 `DOCUMENTS`(약관 페이지·푸터). 내용이 사실과 맞는지는 `node --test` 로 문구 자체를 시험한다(필수 항목 제목, 연락처, 금지어). 화면은 새 목록을 쓰도록 고치고 브라우저로 확인한다.

**Tech Stack:** Next.js 15, React 19. 시험은 Node 24 내장 `node --test` (`.js` ESM 자동 감지로 `terms.js` 를 바로 import).

**Spec:** `docs/superpowers/specs/2026-12-17-privacy-policy-design.md`

## Global Constraints
- 브랜치 `feat/privacy-policy`. 백엔드·Google 동의 화면은 고치지 않는다. 새 의존성 없음.
- 주소 `/terms/privacy` 는 그대로 정식 처리방침.
- 보호책임자 **KoKyeongwan**, 연락처 **gilchingu2@gmail.com** (문구 그대로).
- 만 14세 미만 가입 불가. 기기 위치는 수집하지 않음.
- 확인되지 않은 회사 정보(정식 명칭·소재지·연락처)는 지어내지 않는다: 공식 페이지에서 확인한 값만, 못 찾으면 `(확인 필요)` 로 남기고 최종 메시지에 목록으로 알린다.
- 문구는 해요체. 문서 어디에도 "현재 위치", "위치기반서비스" 가 남지 않는다.
- 시행일 = 이 변경을 운영에 배포하는 날 (사용자 결정, 2026-12-17). 지금은 `2026-12-17` 로 두고, 실제 배포일이 다르면 배포할 때 `TERMS_VERSION.effectiveDate` 와 시험 값을 그날로 바꾼다. 지난 날짜로 소급하지 않는다.

## Review Focus
1. 예전 링크 `/terms/location`·`/terms/notify` 로 들어오면 — 깨진 화면이 아니라 404(없는 페이지) 화면이어야 한다. → Task 2 브라우저 확인
2. 가입 화면 "전체 동의" — 새 4개 항목 모두 켜고 끄며, 필수 3개가 켜져야 "시작하기"가 켜진다. 안내 문구의 필수 개수는 목록에서 계산. → Task 2 브라우저 확인
3. 처리방침의 위탁·국외 이전 목록이 코드의 실제 외부 호출(Google·카카오·T맵·행안부·Oracle·TiDB·Vercel)과 하나도 빠짐없이 맞아야 한다. → Task 1 시험 `외부 서비스가 모두 적혀 있다`
4. 가입 전용 항목(만 14세, 수집·이용 동의, 알림)이 약관 페이지 목록·푸터에 나오지 않아야 한다. → Task 1 시험 + Task 2 확인
5. 휴대폰 폭에서 긴 처리방침이 가로로 넘치지 않아야 한다(긴 이메일·표 없이 문단). → Task 2 브라우저 확인

---

### Task 1: 약관 데이터 나누기와 정식 처리방침 문구

**Files:**
- Modify: `src/lib/terms.js` (전체)
- Create: `src/lib/terms.test.mjs`

**Interfaces:**
- Produces (`src/lib/terms.js`):
  - `TERMS_VERSION = { label: string, effectiveDate: "2026-12-17" }`
  - `CONSENTS: Array<{ id, required: boolean, title, body, docHref?: string }>` — 순서대로 id `"age14"`(필수, 제목 "만 14세 이상이에요"), `"service"`(필수, docHref `/terms/service`), `"privacy-consent"`(필수, 제목 "개인정보 수집·이용 동의", docHref `/terms/privacy`), `"notify"`(선택, docHref 없음)
  - `DOCUMENTS: Array<{ id, title, summary, sections: Array<[heading, text]> }>` — id `"service"`, `"privacy"`(제목 "개인정보처리방침")
  - `findDocument(id) => document | undefined`
  - `TERMS`, `findTerms`, `footerTitle`, `required` 는 문서 쪽에서 없앤다 (호출처는 Task 2 가 고친다)

- [ ] **Step 1: 실패하는 시험 쓰기** (`src/lib/terms.test.mjs`)

```js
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
```

- [ ] **Step 2: 실패 확인** — Run: `node --test src/lib/terms.test.mjs` / Expected: FAIL (`CONSENTS` 없음)
- [ ] **Step 3: 확인되지 않은 값 조사** — 공식 페이지에서 확인: Oracle(Oracle Corporation), PingCAP(TiDB Cloud), Vercel Inc., Google LLC 의 개인정보 문의 연락처(이메일 또는 문의 페이지 주소)와 소재 국가; 권익침해 구제 기관(개인정보분쟁조정위원회, 개인정보침해신고센터, 대검찰청, 경찰청) 전화·사이트. 확인한 출처 URL을 커밋 메시지가 아니라 최종 메시지에 적는다. 못 찾으면 `(확인 필요)`.
- [ ] **Step 4: `src/lib/terms.js` 작성** — 설계 문서 "처리방침 항목" 1–13 을 순서대로 `privacy.sections` 의 조항으로(제목에 위 시험 단어가 들어가게). 서비스 이용약관은 지금 문구를 옮기되 위치 관련 표현만 고친다. `privacy-consent.body` 는 지금 요약(수집 항목·이용 목적·보관 기간) + "동의를 거부할 수 있지만 거부하면 가입할 수 없어요". `age14.body`: "만 14세 미만은 가입할 수 없어요. 로그인하지 않아도 길 찾기는 쓸 수 있어요." 파일 머리 주석의 "법률 검토" 문구는 "운영자가 작성한 문서. 바뀌면 시행일과 변경 이력을 고친다"로.
- [ ] **Step 5: 통과 확인** — Run: `node --test src/lib/terms.test.mjs` / Expected: 7 pass, 0 fail
- [ ] **Step 6: Commit** — `git add src/lib/terms.js src/lib/terms.test.mjs` 메시지: `약관 데이터를 가입 동의·공개 문서로 나누고 정식 개인정보처리방침 문구 작성`
  (화면은 아직 옛 이름을 import 하므로 이 커밋에서는 빌드하지 않는다 — Task 2 와 이어서)

### Task 2: 가입 화면·약관 페이지·푸터

**Files:**
- Modify: `src/components/auth/signup-page.jsx:12,20-21,95-140,151`
- Modify: `src/app/terms/[id]/page.js`
- Modify: `src/components/site-footer.jsx:9-14`
- Modify: `docs/web-ui-guide.md:173`, `docs/mvp-work-log.md` (끝에 14장)

**Interfaces:**
- Consumes: Task 1 의 `CONSENTS`, `DOCUMENTS`, `findDocument`, `TERMS_VERSION`

- [ ] **Step 1: 가입 화면** — `TERMS` → `CONSENTS`. "보기"를 펼치면 `body` 와, `docHref` 가 있을 때만 "전문 보기" 링크(`docHref`). 안내 문구 `[필수] 약관 3개` 의 숫자는 `CONSENTS.filter((c) => c.required).length` 로.
- [ ] **Step 2: 약관 페이지** — `generateStaticParams` 는 `DOCUMENTS` 로(→ `service`, `privacy` 만 만들어지고 다른 id 는 404). 왼쪽 목록도 `DOCUMENTS`. "필수/선택" 배지 대신 시행일만 표시(`시행일 2026-12-17`), "초안" 배지 삭제. 위 요약 상자는 `summary`. "약관 동의로 돌아가기" 링크는 그대로.
- [ ] **Step 3: 푸터** — "위치기반서비스 이용약관" 항목 삭제.
- [ ] **Step 4: 문서** — `web-ui-guide.md:173` 을 `/terms/service` · `privacy` (정식 처리방침, 2026-12-17 시행)로. 작업 기록 14장: 정식 처리방침, 가입 동의 4개, 만 14세, 위치 약관 삭제.
- [ ] **Step 5: 확인**
  - Run: `node --test src/lib/terms.test.mjs src/lib/place-picker.test.mjs && npm run lint` / Expected: 모두 통과
  - Run: dev 서버를 끈 상태에서 `npm run build` / Expected: 성공, 정적 페이지 목록에 `/terms/service`·`/terms/privacy` 만
  - 브라우저(가짜 데이터 모드, 빌드 뒤 `.next` 지우고 dev): ① `/signup` 4개 항목·전체 동의·필수 3개 켜야 시작하기 ② 개인정보 수집·이용 동의 "보기 → 전문 보기"가 `/terms/privacy` ③ `/terms/privacy` 조항 13개 안팎, 시행일 표시 ④ `/terms/location`·`/terms/notify` 404 ⑤ 푸터 링크 3개 ⑥ 폭 390px 에서 처리방침 가로 넘침 없음(`document.documentElement.scrollWidth <= innerWidth`)
- [ ] **Step 6: Commit** — 메시지: `가입 동의 4개(만 14세·서비스·개인정보 수집·이용·알림), 약관 페이지는 서비스 이용약관·개인정보처리방침만, 위치 약관 삭제`
