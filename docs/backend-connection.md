# 백엔드 연결 안내

> 작성일: 2026-12-06
> 대상: gilchingu-backend의 현재 API (`src/main/java/com/gilchingu/**/*Controller.java` 기준)

**모든 화면이 백엔드에 연결돼 있어요.** 실제 계정으로 로그인하면 저장·제보·설정이 서버에 저장되고, 로그인 전에는 이 기기(`localStorage`)에 저장해요. 키(카카오·T맵·Google)만 넣으면 돼요.

## 1. 환경 변수 (`.env.local`)

| 이름 | 값 | 설명 |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8080` | 백엔드 주소 |
| `NEXT_PUBLIC_USE_MOCK` | `false` | `true`면 가짜 데이터 (장소 검색·경로·장벽) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | 구글 OAuth 클라이언트 ID | 백엔드 `GOOGLE_CLIENT_ID`와 같은 값. 비우면 예시 계정 모드 |
| `NEXT_PUBLIC_DEV_LOGIN` | `true` / `false` | 로그인 화면에 개발용 이메일 로그인 칸 (백엔드 `DEV_LOGIN=true` 필요) |
| `NEXT_PUBLIC_KAKAO_MAP_JS_KEY` | 카카오 JavaScript 키 | 없으면 미리보기 지도 |

백엔드 쪽: `FRONTEND_ORIGIN=http://localhost:3000` (CORS). 구글 콘솔의 "승인된 JavaScript 원본"에 `http://localhost:3000` 등록.

## 2. 이미 연결된 것

| 화면 | API | 프론트 함수 |
|---|---|---|
| 길 찾기 장소 검색 | `GET /api/places/search` | `searchPlaces` |
| 경로 검색 (구간별 `estimated` 포함) | `POST /api/routes` | `searchRoutes` |
| 경사 5단계 기준표 | `GET /api/slope-levels` | `getSlopeLevels` |
| 이동장벽 목록·지도 | `GET /api/barriers` | `getBarriers` |
| 로그인 (Google 버튼 → ID 토큰) | `POST /api/auth/google` | `loginWithGoogle` → `signInWithAuth` |
| 첫 로그인 약관 동의 | `POST /api/auth/google` (`agreeTerms: true`) | `signup-page.jsx` |
| 첫 로그인 뒤 이 기기 데이터 옮기기 | `POST /api/me/import` | `importDeviceData` (약관 동의 직후 자동) |
| 개발용 로그인 | `POST /api/auth/dev-login` | `devLogin` |

로그인하면 토큰(`accessToken`)이 저장되고, 이후 모든 요청에 `Authorization: Bearer …`가 자동으로 붙어요. 401이 오면 자동으로 로그아웃돼요.

## 3. 연결 방식 — `lib/store.js` 함수 ↔ `lib/api.js` 함수 (연결 완료)

- 실제 계정으로 로그인했을 때(`isServerMode()` = 토큰 있음)만 서버를 부르고, 로그인 전·예시 계정은 이 기기에 저장한다.
- 화면에는 바로 반영하고(낙관적 갱신), 서버가 실패하면 원래대로 되돌린 뒤 화면 아래 안내(`SyncNotice`)를 띄운다.
- 로그인 직후와 앱을 열 때마다 `syncFromServer()`로 내 정보·저장 장소·경로·최근 경로·내 제보를 받아 이 기기 상태를 바꾼다 (다른 기기에서 바꾼 것 반영).
- 첫 Google 로그인(약관 동의) 때는 로그인 전 이 기기 데이터를 `/api/me/import`로 옮긴 뒤 다시 받는다. 개발용 로그인은 옮기지 않는다.
- 로그아웃하면 이 기기에 받아 둔 계정 데이터(저장·제보·조건)를 지운다. 글자 크기와 온보딩 여부만 남긴다.
- 제보는 실제 서버 모드(`USE_MOCK=false`)에서 로그인이 필요하다 (화면에 로그인 안내).
- 관리자 화면은 실제 서버 모드에서 서버 목록·처리 API를 쓴다. 처리가 끝난 제보는 서버가 다시 못 바꾸게 해서 "처리 취소"를 숨긴다.

| `store.js` | 부를 API | 주소 | 비고 |
|---|---|---|---|
| (로그인 직후) | `getMe`, `getSavedPlaces`, `getSavedRoutes`, `getRecentRoutes`, `getMyReports` | `GET /api/me` … | 받은 값으로 store를 채운다. `getMe`의 `condition`·`settings`·`mobility`도 |
| `saveCondition` | `saveConditionApi` | `PUT /api/me/condition` | 모양 같음 |
| `updateSettings` | `updateSettingsApi` | `PATCH /api/me/settings` | `{ fontSize, notify }` |
| `completeOnboarding` | `saveConditionApi` + `updateSettingsApi({ mobility })` | | |
| `savePlace` | `createSavedPlace` | `POST /api/me/places` | 같은 주소면 409 `DUPLICATE_PLACE` → "이미 저장했어요" |
| `renamePlace` / `deletePlace` | `renameSavedPlace` / `deleteSavedPlace` | `PATCH` / `DELETE /api/me/places/{id}` | |
| `saveRoute` | `createSavedRoute` | `POST /api/me/routes` | 서버는 `sections`를 저장하지 않아요 (화면은 없으면 막대만 숨김) |
| `renameRoute` / `deleteRoute` | `renameSavedRoute` / `deleteSavedRoute` | `PATCH` / `DELETE /api/me/routes/{id}` | |
| `addRecentRoute` | `createRecentRoute` | `POST /api/me/recent-routes` | |
| `deleteRecentRoute` / `clearRecentRoutes` | `deleteRecentRouteApi` / `clearRecentRoutesApi` | `DELETE /api/me/recent-routes[/{id}]` | |
| `addReport` | `createReport` | `POST /api/reports` | 사진 있으면 multipart(`report` JSON + `photo`), 없으면 JSON. 로그인 필요 |
| (내 제보 목록) | `getMyReports` | `GET /api/me/reports` | `adminMemo`가 "관리자 답변"으로 보임 |
| `signOut` | — | — | 서버 토큰은 상태가 없어서 지우기만 하면 됨 |
| `deleteAccount` | `deleteMe` | `DELETE /api/me` | **연결됨** (`delete-account.jsx`가 실제 계정이면 먼저 부름) |

### 관리자 화면 (`admin-page.jsx`)

| 화면 | API | 비고 |
|---|---|---|
| 목록·상태 탭 | `getAdminReports(status)` → `GET /api/admin/reports?status=` | 한 건이 `{ report, memberId, reporterName, reporterEmail, handlerId, handlerName, barrierId, verifiedSlopeId }` 모양이라 `report`를 꺼내서 쓴다. 번호는 `report.id`, 제보자는 `reporterName` |
| 사진 | `getReportPhotoUrl(id)` → `GET /api/reports/{id}/photo` | 토큰이 필요해서 `<img src>`에 주소를 바로 못 넣음. 함수가 blob URL을 돌려준다 |
| 확인 시작 | `handleReport(id, { status: "CHECKING" })` | |
| 반영 (경사 제보) | `handleReport(id, { status: "APPLIED", slopePercent, memo })` | 화면의 "현장에서 잰 경사도(%)" 값 |
| 반영 (그 밖) | `handleReport(id, { status: "APPLIED", barrier: { type, placeName, detail, available }, memo })` | |
| 반려 | `handleReport(id, { status: "REJECTED", memo })` | 화면에서 이유를 꼭 받는다 |

관리자 권한: 실제 서버 모드(`USE_MOCK=false`)에서는 `session.role === "ADMIN"`일 때만 화면이 열리고, 아니면 "관리자만 볼 수 있어요" 화면이 나와요.

## 4. 백엔드에 아직 없는 것

없어요. (2026-12-06 16시 이후 회원 탈퇴 `DELETE /api/me`와 관리자 응답의 `reporterName`이 추가됐어요.)

## 5. 오류 코드 → 화면

| code | 화면 |
|---|---|
| `OFFLINE` (프론트) | 인터넷 끊김 안내, 다시 연결되면 자동으로 다시 찾기 |
| `NETWORK` (프론트) | "서버에 연결하지 못했어요" |
| `LOGIN_REQUIRED`(401), `INVALID_GOOGLE_TOKEN` | 자동 로그아웃 / 약관 동의 화면에서 "다시 로그인" |
| `FORBIDDEN` | 관리자 화면 권한 안내 |
| `OUT_OF_SERVICE_AREA` | "아직 이 지역은 안내하지 못해요" |
| `PHOTO_TOO_LARGE` | 제보 화면 오류 문구 (프론트도 10MB에서 먼저 막음) |
| `DUPLICATE_PLACE` | 저장 장소 중복 |
| `SLOPE_PERCENT_REQUIRED` | 관리자: 경사 제보는 현장 경사도 필요 (화면에서 먼저 막음) |
| `KAKAO_KEY_MISSING`, `TMAP_KEY_MISSING` | 서버에 키가 없음 (503) |
| 그 밖 | 서버가 보낸 `message`를 그대로 보여줌 |
