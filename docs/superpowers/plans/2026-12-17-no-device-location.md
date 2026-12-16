# 기기 위치 사용 없애기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 프론트엔드에서 `navigator.geolocation` 을 없애고, 길찾기 출발지는 검색·저장한 장소로, 제보 위치는 검색으로만 고르게 한다.

**Architecture:** 판단 로직(저장 장소 목록을 보일지, 경로를 찾을 수 있는지, 옛 "현재 위치" 기록 처리)은 의존성 없는 순수 모듈 `src/lib/place-picker.mjs` 로 빼서 `node --test` 로 시험한다. 화면(`find-page.jsx`, `report-form.jsx`)은 그 함수를 쓰도록 고치고, 화면 동작은 가짜 데이터 모드에서 브라우저로 확인한다.

**Tech Stack:** Next.js 15, React 19, Tailwind 4, lucide-react. 테스트는 새 의존성 없이 Node 24 내장 `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-17-no-device-location-design.md`

## Global Constraints
- 브랜치 `feat/no-device-location` (fix/9-mobile-results 위). 백엔드는 고치지 않는다.
- 새 npm 의존성 추가 금지.
- 작업이 끝나면 `src` 안에 `geolocation` 문자열이 없어야 한다.
- 검색 정렬 기준점: 안양시청 `{ lat: 37.3943, lng: 126.9568 }`. 이름에 "현재 위치"를 쓰지 않는다.
- 옛 기록 표식 이름: `"현재 위치"` (정확히 이 글자).
- 화면 문구는 기존 말투(해요체)를 따른다.
- 실패 기준: 저장한 "집"을 출발지로 고르는 데 두 번 넘게 눌러야 하면 안 된다 (칸 누르기 1 + 고르기 1).

## Review Focus
1. 출발지만 정하고 도착지가 없을 때(또는 반대) — 경로 요청을 보내지 않고 안내만 보여야 한다. → Task 1 `canSearchRoute` 시험, Task 2 브라우저 확인
2. 저장한 장소가 0개일 때 칸을 누르면 — 빈 드롭다운이 열리지 않아야 한다. → Task 1 `shouldShowSaved` 시험
3. 이미 고른 장소가 칸에 있을 때 다시 누르면 — 저장 장소 목록이 보여야 한다(다른 곳으로 바꾸기 쉽게). → Task 1 시험
4. 옛 최근 경로("현재 위치 → 평촌역")를 누르면 — 지금 출발지를 덮어쓰지 않고 도착지만 채워야 한다. → Task 1 `originFromRecent` 시험
5. 저장 화면에서 `?to=` 만 넘어온 경우 — 도착지만 차고 출발지 안내가 보여야 한다. → Task 2 브라우저 확인

---

### Task 1: 판단 로직 모듈과 검색 기준점 상수

**Files:**
- Create: `src/lib/place-picker.mjs`
- Create: `src/lib/place-picker.test.mjs`
- Modify: `src/lib/mock.js:5` (`DEFAULT_ORIGIN` → `SEARCH_CENTER`)

**Interfaces:**
- Produces:
  - `LEGACY_CURRENT_LOCATION = "현재 위치"`
  - `shouldShowSaved({ query: string, value: {name}|null, savedCount: number }) => boolean` — 저장 장소가 1개 이상이고, 입력이 비었거나(공백만 포함) 입력이 지금 고른 장소 이름과 같을 때 true
  - `canSearchRoute(origin, destination) => boolean` — 둘 다 있을 때만 true
  - `originFromRecent(recentOrigin, currentOrigin) => place|null` — 기록의 출발지 이름이 `"현재 위치"` 면 `currentOrigin`, 아니면 `recentOrigin`
  - `mock.js`: `export const SEARCH_CENTER = { lat: 37.3943, lng: 126.9568 }` (`DEFAULT_ORIGIN` 은 없앤다)

- [ ] **Step 1: 실패하는 시험 쓰기** (`src/lib/place-picker.test.mjs`, `node:test` + `node:assert/strict`)

```js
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
```

- [ ] **Step 2: 실패 확인** — Run: `node --test src/lib/place-picker.test.mjs` / Expected: FAIL (모듈 없음)
- [ ] **Step 3: `src/lib/place-picker.mjs` 에 위 네 가지 구현.** `mock.js` 의 `DEFAULT_ORIGIN` 을 `SEARCH_CENTER` 로 바꾼다 (이 시점에 find-page·report-form 의 import 가 깨지므로 Task 2·3 과 같은 커밋 전까지 빌드하지 않는다 — 대신 Step 4 만 확인).
- [ ] **Step 4: 통과 확인** — Run: `node --test src/lib/place-picker.test.mjs` / Expected: 7 pass, 0 fail
- [ ] **Step 5: Commit** — `git add src/lib/place-picker.mjs src/lib/place-picker.test.mjs` 만 (mock.js 는 Task 2 커밋에 포함). 메시지: `출발지 고르기 판단 로직 분리 (저장 장소 목록·경로 찾기 조건·옛 현재 위치 기록)`

### Task 2: 길찾기 — 현재 위치 없애고 저장 장소 드롭다운

**Files:**
- Modify: `src/lib/mock.js:5`
- Modify: `src/components/find/find-page.jsx` (상태 `origin` 33행, `runSearch` 효과 71행 근처, `locate` 84–97행, 출발지 `PlaceSearch` 의 `trailing`, `onPickRoute`, `PlaceSearch` 228–368행)

**Interfaces:**
- Consumes: Task 1 의 `shouldShowSaved`, `canSearchRoute`, `originFromRecent`, `SEARCH_CENTER`
- `PlaceSearch` 새 prop: `saved: Array<{id, alias, name, roadAddress, lat, lng}>` (부모가 `useStore((s) => s.savedPlaces)` 로 넘김). 출발지에도 `onClear` 를 넘긴다.

- [ ] **Step 1: 상태와 검색 조건**
  - `useState(null)` 로 출발지 시작. `DEFAULT_ORIGIN` import 를 지우고 `SEARCH_CENTER` 를 import.
  - 경로 검색 효과: `canSearchRoute(origin, destination) && hydrated` 일 때만 `runSearch`. 온라인 재시도 효과도 같은 조건.
  - 둘 중 하나가 없어 상태가 `idle` 이 아닌 상태로 남지 않게: 출발지를 지우면 `clearDestination` 과 같은 방식으로 진행 중 요청을 버리고 `state` 를 `idle` 로 (도착지는 유지).
  - 결과 자리 안내: 도착지는 있는데 출발지가 없으면 `"출발지를 정하면 길을 찾아요. 칸을 누르면 저장한 장소에서 고를 수 있어요."`, 출발지만 있으면 기존 `IdleContent` 를 그대로 보인다.
- [ ] **Step 2: 현재 위치 제거** — `locate()`, 과녁 버튼(`trailing`), `LocateFixed` import, 위치 관련 `notice` 문구를 없앤다. `notice` 상태를 더 쓰는 곳이 없으면 상태와 표시 블록도 없앤다.
- [ ] **Step 3: 나머지 연결**
  - 두 `PlaceSearch` 의 `near` 는 `origin ?? SEARCH_CENTER`.
  - 바꾸기 버튼 `disabled={!origin && !destination}`.
  - `onPickRoute`: `setOrigin(originFromRecent(r.origin, origin))`.
- [ ] **Step 4: `PlaceSearch` 저장 장소 목록**
  - 포커스 중이고 `shouldShowSaved({ query, value, savedCount: saved.length })` 가 true 면 드롭다운에 제목 "저장한 장소" + 항목(아이콘 `House`(별칭에 "집") 또는 `MapPin`, 굵게 별칭, 아래 줄 `roadAddress`)을 보인다. 모양은 기존 검색 결과 항목과 같은 클래스.
  - 키보드 ↑↓·Enter·Escape 는 지금 보이는 목록(저장 장소 또는 검색 결과)에 똑같이 동작. `aria-controls`·`role="listbox"`·`option` id 도 같은 규칙(`${kind}-${i}`).
  - 고르면 `choose(item)` (저장 장소 객체 그대로 넘김).
  - 지우기 버튼: `onClear` 가 있으면 언제나(출발지 포함) 보인다. 기존 "출발지는 비워 둘 수 없음" 주석과 조건을 고친다.
- [ ] **Step 5: 확인**
  - Run: `npm run lint` / Expected: 오류 0
  - Run: `npm run build` / Expected: 성공 (report-form 의 `DEFAULT_ORIGIN` import 가 깨져 실패하면 Task 3 Step 1 을 먼저 하고 다시)
  - 브라우저(가짜 데이터 모드 `npm run dev`, 기본 `.env.local`): ① 처음 화면 출발지 빈칸, 경로 요청 없음 ② 도착지만 고르면 출발지 안내 ③ 장소 하나를 도착지 저장한 뒤 새로고침, 출발지 칸 클릭 → "저장한 장소" 목록 → 고르면 경로 검색(클릭 2번) ④ 저장 장소 0개일 때 빈 칸 클릭해도 드롭다운 없음 ⑤ 출발지 지우기 → 결과가 사라지고 도착지는 남음 ⑥ `/?to=…` 로 들어오면 출발지 안내 ⑦ 키보드로 저장 장소 고르기
- [ ] **Step 6: Commit** — `git add src/lib/mock.js src/components/find/find-page.jsx` (+ Task 3 Step 1 을 먼저 했다면 report-form). 메시지: `길 찾기: 현재 위치 대신 출발지를 검색·저장한 장소로 고르기, 둘 다 정해야 길 찾기`

### Task 3: 제보 — 지금 있는 곳 버튼 없애기, 문서 고치기

**Files:**
- Modify: `src/components/my/report-form.jsx:5,12,167-240`
- Modify: `docs/web-ui-guide.md:90,111`, `docs/mvp-work-log.md:84,204`

**Interfaces:**
- Consumes: Task 1 의 `SEARCH_CENTER`

- [ ] **Step 1: 제보 위치 고르기** — `locate()`, "지금 있는 곳으로 정하기" 버튼, `LocateFixed` import 를 없앤다. `searchPlaces(query, SEARCH_CENTER)`. 주석 `/** 제보 위치 고르기: 장소 검색 */`.
- [ ] **Step 2: 문서** — 두 문서의 "현재 위치"/"현재 위치 버튼" 설명을 "출발지 검색(칸을 누르면 저장한 장소 목록)"과 "장소 검색"으로 고친다. 작업 기록에는 2026-12-17 항목으로 "기기 위치를 쓰지 않음(위치정보법 부담·약관 불일치 해소)" 한 줄.
- [ ] **Step 3: 확인**
  - Run: `git grep -n geolocation -- src` / Expected: 출력 없음
  - Run: `node --test src/lib/place-picker.test.mjs && npm run lint && npm run build` / Expected: 모두 성공
  - 브라우저: `/my/report` 장소 칸 옆에 검색 버튼만 있고, 검색해서 고르면 "어디인가요?"에 장소가 들어간다
- [ ] **Step 4: Commit** — 메시지: `제보: 지금 있는 곳 버튼 없애고 장소 검색만, 문서에서 현재 위치 설명 고침`
