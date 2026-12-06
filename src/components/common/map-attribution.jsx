/**
 * 지도 위 데이터 출처 (라이선스상 데이터를 보여주는 곳에 표시해야 함).
 * 계단·엘리베이터·지원 지역 경계: OpenStreetMap (ODbL), 고도: 국토지리정보원 공개DEM.
 * 카카오 로고·저작권은 카카오 지도가 따로 표시한다 (왼쪽 아래 로고 위에 둔다).
 */
export default function MapAttribution() {
  return (
    <p className="pointer-events-auto absolute bottom-6 left-1 z-[1] rounded bg-white/80 px-1.5 py-0.5 text-[0.625rem] leading-tight text-zinc-600">
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="hover:underline">
        © OpenStreetMap 기여자
      </a>
      {" · 고도: 국토지리정보원"}
    </p>
  );
}
