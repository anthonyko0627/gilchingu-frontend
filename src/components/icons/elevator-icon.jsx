/** 엘리베이터 그림: 칸 안의 사람 + 위·아래 화살표. 색은 currentColor 를 따른다 */
const SHAPES =
  '<rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>' +
  '<g fill="currentColor"><circle cx="8.5" cy="7.5" r="2"/><path d="M6 10.5h5v4.7H10V19H7v-3.8H6z"/><path d="M16.5 5.5l2.5 4.2h-5z"/><path d="M16.5 18.5l2.5-4.2h-5z"/></g>';

/**
 * lucide 에는 엘리베이터 아이콘이 없고, 위아래 화살표만으로는 뜻을 알기 어려워서 안내판 그림처럼 따로 그렸다.
 * lucide 아이콘과 같은 값(size, color, className…)을 받는다.
 */
export default function ElevatorIcon({ size = 24, color, strokeWidth, ...props }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" color={color} {...props} dangerouslySetInnerHTML={{ __html: SHAPES }} />;
}

/** 카카오 지도 위 HTML 표시용 SVG 문자열 (길 찾기 화면에 react-dom/server 를 싣지 않으려고) */
export const elevatorSvg = (size, color) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" color="${color}" aria-hidden="true">${SHAPES}</svg>`;
