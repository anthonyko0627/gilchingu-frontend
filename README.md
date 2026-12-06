# 길친구 프론트엔드 (교통약자 맞춤형 경로 안내)

경사와 계단을 피해서, 내 조건에 맞는 길을 찾아주는 서비스의 웹 화면이에요. MVP 지원 지역은 경기도 안양시예요.

- 백엔드 저장소: [gilchingu-backend](https://github.com/anthonyko0627/gilchingu-backend)
- 운영 주소: **https://gilchingu.vercel.app** (Vercel) → 백엔드 https://gilchingu.duckdns.org (Oracle Cloud 무료 서버)

### Vercel 환경 변수
| 이름 | 값 |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `https://gilchingu.duckdns.org` (끝에 `/` 없이) |
| `NEXT_PUBLIC_USE_MOCK` | `false` |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 카카오 JavaScript 키 (카카오 콘솔 Web 플랫폼에 `https://gilchingu.vercel.app` 등록) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | 백엔드 `GOOGLE_CLIENT_ID` 와 같은 값 |

`NEXT_PUBLIC_*` 은 빌드할 때 들어가므로 바꾼 뒤 **Redeploy** 해야 반영돼요.

| 항목 | 사용하는 것 |
|---|---|
| 프레임워크 | Next.js 15 (App Router) + React 19, JavaScript |
| 스타일 | Tailwind CSS 4, shadcn/ui 스타일 컴포넌트, lucide-react 아이콘 |
| 지도 | 카카오 지도 JavaScript SDK (키가 없으면 SVG 미리보기 지도) |
| 앱처럼 쓰기 | PWA (manifest · 아이콘 · 서비스 워커) |

## 화면

| 주소 | 화면 |
|---|---|
| `/` | 길 찾기 — 도착지 검색, 이동 조건, 추천 경로, 구간 안내, 경로·도착지 저장 |
| `/info` | 경사·장벽 정보 — 경사 5단계 기준표, 계단·단차·엘리베이터·공사 목록 |
| `/saved` | 저장 — 장소 · 경로 · 최근 경로 |
| `/my` | 마이페이지 — 이동 조건 설정 |
| `/my/report` | 불편 구간 제보 |
| `/my/settings` | 글자 크기·알림, 홈 화면에 추가 |
| `/login` | 로그인 (Google Client ID가 있으면 실제 Google 로그인, 없으면 예시 계정) |
| `/signup` | 첫 로그인 약관 동의 |
| `/admin` | 관리자 · 제보 관리 (메뉴에 없음, 주소로만. 실제 서버 모드에서는 관리자만) |
| `/terms/service` 등 | 약관 전문 (초안) |
| `/onboarding` | 이동 조건 정하기 3단계 (첫 방문 때는 길 찾기 화면 위에 자동으로 떠요) |

## 실행하기

Node.js 20 이상이 필요해요.

```bash
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm install
npm run dev                  # http://localhost:3000
npm run build                # 배포용 빌드 확인
```

`.env.local`의 `NEXT_PUBLIC_USE_MOCK=true`이면 백엔드 없이 가짜 데이터로 화면을 볼 수 있어요. 도착지에 "평촌"을 입력해 보세요.

| 환경 변수 | 예시 | 설명 |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8080` | 백엔드 주소 |
| `NEXT_PUBLIC_USE_MOCK` | `true` | `true`면 가짜 데이터, `false`면 실제 백엔드 |
| `NEXT_PUBLIC_KAKAO_MAP_JS_KEY` | (비어 있음) | 카카오 디벨로퍼스 > 앱 키 > JavaScript 키 (플랫폼 > Web에 `http://localhost:3000` 등록). 없으면 미리보기 지도 |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | (비어 있음) | 구글 OAuth 클라이언트 ID (백엔드 `GOOGLE_CLIENT_ID`와 같은 값). 없으면 예시 계정으로 화면만 확인 |
| `NEXT_PUBLIC_DEV_LOGIN` | `false` | `true`면 로그인 화면에 개발용 이메일 로그인 칸 (백엔드 `DEV_LOGIN=true` 필요) |

## 데이터 저장

실제 계정으로 로그인하면 저장 장소·경로·최근 경로·이동 조건·설정·제보를 백엔드에 저장하고, 로그인 전에는 브라우저 `localStorage`에 저장해요 (`src/lib/store.js`). 자세한 내용은 [`docs/backend-connection.md`](docs/backend-connection.md)에 있어요.

## 문서

- [`docs/backend-connection.md`](docs/backend-connection.md) — 백엔드 연결 안내 (환경 변수, 함수 ↔ API 표, 백엔드에 없는 것)
- [`docs/web-ui-guide.md`](docs/web-ui-guide.md) — 웹 화면 UI 개발 가이드 (디자인 규칙, 화면별 명세, 진행 상황)
- [`docs/mvp-work-log.md`](docs/mvp-work-log.md) — 작업 기록 (폴더 구조, 만든 것, 확인한 것, 남은 일)
- [`docs/ui-ux-review.md`](docs/ui-ux-review.md) — UI/UX 평가와 개선 과제

## 남은 일

**끝난 것 (2026-12-07)**
- [x] 카카오 JavaScript 키로 실제 지도 (localhost·운영 주소)
- [x] Vercel 배포, 운영 백엔드(TiDB) 연결
- [x] 운영 사이트에서 실제 장소 검색·경로 검색
- [x] Google 동의 화면 프로덕션 게시, 승인된 원본에 운영 주소

**남은 일**
- [ ] 운영 사이트에서 실제 Google 로그인 → 가입 → 저장·제보 → 관리자 메뉴까지 확인
- [ ] Google 승인된 원본의 로컬 주소를 `http://localhost:3000` 으로 고치기 (지금 `https://`)
- [ ] 출발지·도착지가 거의 같을 때 "너무 가까워요" 안내
- [ ] 정식 개인정보처리방침 페이지 (`/terms/privacy` 는 가입 동의 문구)
- [ ] 모바일 화면 점검
- [ ] 나중에: 자체 도메인
