/** 지도 화면: 헤더를 화면 끝까지 넓게 쓰고, 푸터를 두지 않는다 (디자인 규칙) */
export const MAP_PAGES = ["/"];

export function isMapPage(pathname) {
  return MAP_PAGES.includes(pathname);
}

/** 내용 화면의 가로 폭 (헤더·본문·푸터 모두 같은 폭) */
export const CONTAINER = "mx-auto w-full max-w-[75rem] px-4 md:px-8";
