/**
 * 저장 화면 → 길 찾기 화면으로 장소를 넘기는 주소.
 * 예: /?to=평촌중앙공원&toLat=37.38&toLng=126.96&toAddr=…&from=…
 */
export function findHref({ origin, destination }) {
  const q = new URLSearchParams();
  const put = (prefix, p) => {
    q.set(prefix, p.name);
    q.set(`${prefix}Lat`, p.lat);
    q.set(`${prefix}Lng`, p.lng);
    if (p.roadAddress) q.set(`${prefix}Addr`, p.roadAddress);
  };
  put("to", destination);
  if (origin && origin.name !== "현재 위치") put("from", origin);
  return `/?${q}`;
}

export function placeFromParams(params, prefix) {
  const name = params.get(prefix);
  const lat = Number(params.get(`${prefix}Lat`));
  const lng = Number(params.get(`${prefix}Lng`));
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) return null;
  return { id: `${prefix}-${lat},${lng}`, name, lat, lng, roadAddress: params.get(`${prefix}Addr`) || "" };
}
