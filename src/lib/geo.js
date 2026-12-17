function distanceM(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * 경로 선(path)을 경사 구간(sections)의 거리 비율대로 잘라서, 구간마다 좌표 목록을 만든다.
 * 지도에서 구간을 경사 색으로 칠할 때 쓴다.
 */
export function splitPathBySections(path, sections) {
  if (!path?.length || !sections?.length) return [];
  const total = path.slice(1).reduce((sum, p, i) => sum + distanceM(path[i], p), 0) || 1;
  const sectionTotal = sections.reduce((s, x) => s + x.distanceM, 0) || 1;
  const scale = total / sectionTotal;

  const result = [];
  let i = 1;
  let cursor = path[0];
  let leftInEdge = path.length > 1 ? distanceM(path[0], path[1]) : 0;
  for (const section of sections) {
    let need = section.distanceM * scale;
    const coords = [cursor];
    while (need > 0 && i < path.length) {
      if (leftInEdge <= need) {
        need -= leftInEdge;
        cursor = path[i];
        coords.push(cursor);
        i += 1;
        leftInEdge = i < path.length ? distanceM(path[i - 1], path[i]) : 0;
      } else {
        const t = need / leftInEdge;
        cursor = [cursor[0] + (path[i][0] - cursor[0]) * t, cursor[1] + (path[i][1] - cursor[1]) * t];
        coords.push(cursor);
        leftInEdge -= need;
        need = 0;
      }
    }
    result.push({ level: section.level, estimated: section.estimated !== false, caution: section.caution === true, coords });
  }
  return result;
}
