"use client";

import MapAttribution from "@/components/common/map-attribution";
import { createElement, useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KAKAO_KEY, loadKakao } from "@/components/find/route-map";
import { BARRIER_TYPES, isBlocked } from "@/lib/barrier";

/** 종류별 표시 색 (모양·아이콘도 함께 달라서 색만으로 구분하지 않는다) */
export const BARRIER_COLOR = {
  ELEVATOR: "#6d58c7",
  STAIRS: "#a3302a",
  CURB: "#9a5a10",
  CONSTRUCTION: "#3f3f46",
  ETC: "#71717a",
};

/**
 * 이동장벽·편의시설 위치 지도. label: 무엇의 지도인지 (화면 낭독기용). 카카오 키가 있으면 카카오 지도, 없으면 미리보기 지도.
 * barriers: 지도에 표시할 곳 (목록에 보이는 곳과 같게). area: 처음·종류를 바꿀 때 한눈에 보이게 맞출 전체 범위.
 * 표시를 누르면 목록에서 그 항목을 고른다.
 * 카카오 지도는 움직임이 끝날 때마다 onViewChange({ center, bounds, byUser }) 로 보이는 범위를 알려 준다
 * (byUser: 사용자가 직접 움직였는지). focus 장소를 주면 그 장소와 가장 가까운 nearCount 곳이 보이게 맞춘다.
 */
export default function BarrierMap({ label, barriers, area = barriers, selectedId, onSelect, focus, nearCount = 5, onViewChange }) {
  // 출처 표시는 카카오 지도·미리보기 지도 모두에
  return (
    <>
      {KAKAO_KEY ? (
        <KakaoBarrierMap label={label} barriers={barriers} area={area} selectedId={selectedId} onSelect={onSelect} focus={focus} nearCount={nearCount} onViewChange={onViewChange} />
      ) : (
        <PreviewBarrierMap label={label} barriers={barriers} selectedId={selectedId} onSelect={onSelect} />
      )}
      <MapAttribution />
    </>
  );
}

function KakaoBarrierMap({ label, barriers, area, selectedId, onSelect, focus, nearCount, onViewChange }) {
  const box = useRef(null);
  const map = useRef(null);
  const drawn = useRef([]);
  const quietMove = useRef(false); // 항목을 골라서 지도를 옮길 때는 목록 순서를 바꾸지 않는다
  const programmatic = useRef(false); // 코드로 지도를 맞춘 움직임 (사용자가 움직인 게 아님)
  const [kakao, setKakao] = useState(null);
  const [failed, setFailed] = useState(false);
  const report = useRef(onViewChange);
  report.current = onViewChange;

  // 지도 만들기 (한 번): 사용자가 지도를 움직이거나 확대·축소를 마치면 보이는 범위를 알린다
  useEffect(() => {
    let alive = true;
    loadKakao()
      .then((k) => {
        if (!alive || !box.current || map.current) return;
        map.current = new k.maps.Map(box.current, { center: new k.maps.LatLng(37.3943, 126.9568), level: 6 });
        k.maps.event.addListener(map.current, "idle", () => {
          if (quietMove.current) {
            quietMove.current = false;
            return;
          }
          report.current?.({ ...viewOf(map.current), byUser: !programmatic.current });
          programmatic.current = false;
        });
        setKakao(k);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // 표시 그리기
  useEffect(() => {
    if (!kakao) return;
    drawn.current.forEach((m) => m.setMap(null));
    drawn.current = barriers.map((b) => {
      const selected = b.id === selectedId;
      return new kakao.maps.CustomOverlay({
        map: map.current,
        position: new kakao.maps.LatLng(b.lat, b.lng),
        content: barrierMarkerElement(b, selected, () => onSelect(b.id)),
        clickable: true,
        xAnchor: 0.5,
        yAnchor: 0.5,
        zIndex: selected ? 3 : isBlocked(b) ? 2 : 1,
      });
    });
  }, [kakao, barriers, selectedId, onSelect]);

  // 처음·종류 거르기가 바뀌면(장소를 고르지 않았을 때) 그 종류 전체가 보이게 맞춘다
  useEffect(() => {
    if (!kakao || focus || !area.length) return;
    const bounds = new kakao.maps.LatLngBounds();
    area.forEach((b) => bounds.extend(new kakao.maps.LatLng(b.lat, b.lng)));
    programmatic.current = true;
    map.current.setBounds(bounds, 30, 30, 30, 30);
    // focus 는 장소를 고를 때만 따로 처리한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kakao, area]);

  // 장소를 고르면 그 장소와 가장 가까운 몇 곳(nearCount)이 함께 보이게 지도를 맞춘다
  useEffect(() => {
    if (!kakao || !focus) return;
    const near = [...area]
      .sort((a, b) => Math.hypot(a.lat - focus.lat, a.lng - focus.lng) - Math.hypot(b.lat - focus.lat, b.lng - focus.lng))
      .slice(0, nearCount);
    const bounds = new kakao.maps.LatLngBounds();
    bounds.extend(new kakao.maps.LatLng(focus.lat, focus.lng));
    near.forEach((b) => bounds.extend(new kakao.maps.LatLng(b.lat, b.lng)));
    programmatic.current = true;
    map.current.setBounds(bounds, 40, 40, 40, 40);
    // 장소를 고를 때만 맞춘다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kakao, focus]);

  // 항목을 고르면 그 표시가 보이게 옮긴다 (목록 순서는 그대로)
  useEffect(() => {
    if (!kakao || selectedId == null) return;
    const b = barriers.find((x) => x.id === selectedId);
    if (!b) return;
    const pos = new kakao.maps.LatLng(b.lat, b.lng);
    if (map.current.getBounds().contain(pos)) return;
    quietMove.current = true;
    map.current.panTo(pos);
    // 고른 항목이 바뀔 때만 옮긴다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kakao, selectedId]);

  if (failed) return <PreviewBarrierMap label={label} barriers={barriers} selectedId={selectedId} onSelect={onSelect} />;
  return <div ref={box} className="absolute inset-0" role="region" aria-label={`${label} 위치 지도`} />;
}

/** 카카오 지도의 지금 보이는 범위 */
function viewOf(m) {
  const b = m.getBounds();
  const sw = b.getSouthWest();
  const ne = b.getNorthEast();
  const c = m.getCenter();
  return {
    center: { lat: c.getLat(), lng: c.getLng() },
    bounds: { south: sw.getLat(), west: sw.getLng(), north: ne.getLat(), east: ne.getLng() },
  };
}

/** 종류별 아이콘 SVG 문자열 (카카오 지도 위 HTML 표시용, 종류마다 한 번만 만든다) */
const iconMarkup = {};
function iconSvg(type) {
  if (!iconMarkup[type]) {
    const t = BARRIER_TYPES[type] || BARRIER_TYPES.ETC;
    iconMarkup[type] = renderToStaticMarkup(createElement(t.icon, { size: type === "ELEVATOR" ? 28 : 18, color: "#fff", strokeWidth: 2.4, "aria-hidden": "true" }));
  }
  return iconMarkup[type];
}

/**
 * 카카오 지도 위 장벽 표시: 미리보기 지도와 같은 종류별 색·아이콘, 통행 불가 ✕, 고른 표시 강조·이름.
 * 버튼이라 키보드(Tab·Enter)로도 고를 수 있다.
 */
function barrierMarkerElement(b, selected, onClick) {
  const t = BARRIER_TYPES[b.type] || BARRIER_TYPES.ETC;
  const name = b.placeName || "이름 없는 곳";
  // 엘리베이터는 찾아가서 쓰는 곳이라 더 크게, 안내판처럼 네모나게 그린다
  const elevator = b.type === "ELEVATOR";
  const size = (elevator ? 44 : 32) + (selected ? 8 : 0);
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-pressed", String(selected));
  button.setAttribute("aria-label", `${t.label}: ${name}${isBlocked(b) ? " (지금 지나갈 수 없음)" : ""}`);
  button.style.cssText = "position:relative;display:block;padding:0;border:0;background:none;cursor:pointer";
  button.innerHTML = `
    <span style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:${elevator ? "12px" : "9999px"};background:${BARRIER_COLOR[b.type] || BARRIER_COLOR.ETC};border:3px solid #fff;box-shadow:0 0 0 ${selected ? 3 : 0}px #5a45ae, 0 1px 4px rgb(0 0 0 / .35)">${iconSvg(b.type)}</span>
    ${isBlocked(b) ? '<span aria-hidden="true" style="position:absolute;top:-6px;right:-6px;display:flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:9999px;background:#a3302a;border:2px solid #fff;color:#fff;font:700 11px/1 sans-serif">✕</span>' : ""}
    ${selected ? `<span aria-hidden="true" style="position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:4px;white-space:nowrap;font:700 13px/1.2 sans-serif;color:#18181b;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff">${escapeHtml(name)}</span>` : ""}`;
  button.addEventListener("click", onClick);
  return button;
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function PreviewBarrierMap({ label, barriers, selectedId, onSelect }) {
  const W = 1000;
  const H = 450; // 지도 칸의 가로세로 비율(aspect-[20/9])과 맞춘다
  const project = useMemo(() => {
    const lats = barriers.map((b) => b.lat);
    const lngs = barriers.map((b) => b.lng);
    // 표시가 가장자리에 붙지 않게 여백을 두고, 한 곳만 있어도 범위가 0이 되지 않게 최소 폭을 둔다
    const span = (arr, min) => {
      const lo = Math.min(...arr), hi = Math.max(...arr);
      const pad = Math.max((hi - lo) * 0.15, min);
      return [lo - pad, hi + pad];
    };
    const [minLat, maxLat] = span(lats, 0.003);
    const [minLng, maxLng] = span(lngs, 0.004);
    const s = Math.min(W / (maxLng - minLng), H / (maxLat - minLat));
    const ox = (W - (maxLng - minLng) * s) / 2;
    const oy = (H - (maxLat - minLat) * s) / 2;
    return (lat, lng) => [ox + (lng - minLng) * s, oy + (maxLat - lat) * s];
  }, [barriers]);

  // 고른 표시를 맨 위에 그린다
  const ordered = [...barriers].sort((a) => (a.id === selectedId ? 1 : -1));

  return (
    <svg
      className="absolute inset-0 size-full"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label={`${label} 위치 미리보기 지도. 아래 목록과 같은 내용이에요.`}
    >
      <rect width={W} height={H} fill="#ebe8f1" />
      <g stroke="#ffffff" strokeLinecap="round" fill="none" aria-hidden="true">
        {[90, 230, 370].map((y) => <path key={`h${y}`} d={`M0 ${y}H${W}`} strokeWidth="16" />)}
        {[140, 380, 620, 860].map((x) => <path key={`v${x}`} d={`M${x} 0V${H}`} strokeWidth="16" />)}
        {[160, 300, 440].map((y) => <path key={`hh${y}`} d={`M0 ${y}H${W}`} strokeWidth="7" />)}
        {[260, 500, 740].map((x) => <path key={`vv${x}`} d={`M${x} 0V${H}`} strokeWidth="7" />)}
      </g>
      {ordered.map((b) => {
        const [x, y] = project(b.lat, b.lng);
        const t = BARRIER_TYPES[b.type] || BARRIER_TYPES.ETC;
        const selected = b.id === selectedId;
        const r = selected ? 40 : 32;
        return (
          <g
            key={b.id}
            transform={`translate(${x} ${y})`}
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            aria-label={`${t.label}: ${b.placeName || "이름 없는 곳"}${isBlocked(b) ? " (지금 지나갈 수 없음)" : ""}`}
            onClick={() => onSelect(b.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(b.id);
              }
            }}
            className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-brand"
          >
            <circle r={r + 5} fill="#fff" stroke={selected ? "#5a45ae" : "#fff"} strokeWidth={selected ? 4 : 0} />
            <circle r={r} fill={BARRIER_COLOR[b.type] || BARRIER_COLOR.ETC} />
            <t.icon x={-r * 0.55} y={-r * 0.55} width={r * 1.1} height={r * 1.1} color="#fff" strokeWidth={2.4} aria-hidden="true" />
            {isBlocked(b) && (
              <g transform={`translate(${r * 0.8} ${-r * 0.8})`} aria-hidden="true">
                <circle r="15" fill="#a3302a" stroke="#fff" strokeWidth="4" />
                <path d="M-6 -6L6 6M6 -6L-6 6" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
            {selected && (
              <text y={r + 40} textAnchor="middle" fontSize="34" fontWeight="700" fill="#18181b" stroke="#fff" strokeWidth="9" paintOrder="stroke" aria-hidden="true">
                {b.placeName || "이름 없는 곳"}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** 지도 아래 범례. types: 이 지도에 나올 수 있는 종류, blocked: ✕ 표시 설명도 보여줄지 */
export function BarrierLegend({ types, blocked }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] text-zinc-600" aria-label="지도 표시 설명">
      {types.map((k) => {
        const t = BARRIER_TYPES[k];
        return (
          <li key={k} className="inline-flex items-center gap-1.5">
            <span className={k === "ELEVATOR" ? "flex size-7 items-center justify-center rounded-lg text-white" : "flex size-5 items-center justify-center rounded-full text-white"} style={{ background: BARRIER_COLOR[k] }}>
              <t.icon size={k === "ELEVATOR" ? 18 : 12} aria-hidden="true" />
            </span>
            {t.label}
          </li>
        );
      })}
      {blocked && (
        <li className="inline-flex items-center gap-1.5">
          <span className="flex size-5 items-center justify-center rounded-full bg-[#a3302a] text-[0.6875rem] font-bold text-white" aria-hidden="true">✕</span>
          지금 지나갈 수 없음
        </li>
      )}
    </ul>
  );
}
