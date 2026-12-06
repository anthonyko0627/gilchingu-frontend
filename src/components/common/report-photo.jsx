"use client";

import { useEffect, useState } from "react";
import { getReportPhotoUrl } from "@/lib/api";
import { isServerMode } from "@/lib/store";

/**
 * 제보 사진. 이 기기에 있는 사진(data URL)은 바로 보여주고,
 * 서버에만 있는 사진은 로그인 토큰으로 받아서 보여준다 (GET /api/reports/{id}/photo).
 */
export default function ReportPhoto({ report, alt = "", className }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  const needsFetch = !report.photo && report.hasPhoto && typeof report.id === "number";

  useEffect(() => {
    if (!needsFetch || !isServerMode()) return;
    let alive = true;
    let objectUrl = null;
    getReportPhotoUrl(report.id)
      .then((u) => {
        objectUrl = u;
        if (alive) setUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [needsFetch, report.id]);

  const src = report.photo || url;
  if (!src) {
    if (!needsFetch) return null;
    return (
      <span className={`${className} flex items-center justify-center bg-zinc-100 text-center text-[0.75rem] text-zinc-500`}>
        {failed ? "사진을 못 불러왔어요" : "사진 불러오는 중"}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- data URL·blob URL 이라 next/image 를 쓰지 않는다
  return <img src={src} alt={alt} className={className} />;
}
