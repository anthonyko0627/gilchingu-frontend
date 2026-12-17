"use client";

import MapAttribution from "@/components/common/map-attribution";
import { useEffect, useMemo, useRef, useState } from "react";
import ElevatorIcon, { elevatorSvg } from "@/components/icons/elevator-icon";
import { splitPathBySections } from "@/lib/geo";
import { slopeOf } from "@/lib/slope";
import { SEARCH_CENTER } from "@/lib/mock";

export const KAKAO_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_JS_KEY;
/** 짧은 급경사가 있을 수 있는 구간의 점선 색 (경로 카드의 주의 문구와 같은 색) */
const CAUTION_COLOR = "#8a4b0f";

/**
 * 경로 지도.
 * - NEXT_PUBLIC_KAKAO_MAP_JS_KEY 가 있으면 카카오 지도 위에 경로를 그린다.
 * - 키가 없으면 간단한 미리보기 지도(SVG)로 그린다.
 */
export default function RouteMap({ origin, destination, routes = [], selectedId }) {
  // 출처 표시는 카카오 지도·미리보기 지도 모두에 (미리보기에도 OSM 장벽·고도 정보가 나온다)
  return (
    <>
      {KAKAO_KEY ? (
        <KakaoRouteMap origin={origin} destination={destination} routes={routes} selectedId={selectedId} />
      ) : (
        <PreviewMap origin={origin} destination={destination} routes={routes} selectedId={selectedId} />
      )}
      <MapAttribution />
    </>
  );
}

export function loadKakao() {
  if (typeof window === "undefined") return Promise.reject();
  if (window.kakao?.maps?.LatLng) return Promise.resolve(window.kakao);
  if (!window.__kakaoLoading) {
    window.__kakaoLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false`;
      s.onload = () => window.kakao.maps.load(() => resolve(window.kakao));
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return window.__kakaoLoading;
}

function KakaoRouteMap({ origin, destination, routes, selectedId }) {
  const box = useRef(null);
  const map = useRef(null);
  const drawn = useRef([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadKakao()
      .then((kakao) => {
        if (!alive || !box.current) return;
        if (!map.current) {
          map.current = new kakao.maps.Map(box.current, {
            // 출발지·도착지가 아직 없으면 지원 지역(안양시) 가운데를 보여준다
            center: (() => {
              const c = origin ?? destination ?? SEARCH_CENTER;
              return new kakao.maps.LatLng(c.lat, c.lng);
            })(),
            level: 4,
          });
        }
        drawn.current.forEach((o) => o.setMap(null));
        drawn.current = [];
        const bounds = new kakao.maps.LatLngBounds();
        const ordered = [...routes].sort((a) => (a.id === selectedId ? 1 : -1)); // 선택한 경로를 맨 위에
        for (const r of ordered) {
          const selected = r.id === selectedId;
          for (const part of splitPathBySections(r.path, r.sections)) {
            const line = new kakao.maps.Polyline({
              map: map.current,
              path: part.coords.map(([lat, lng]) => new kakao.maps.LatLng(lat, lng)),
              strokeWeight: selected ? 8 : 5,
              strokeColor: selected ? getComputedStyle(document.documentElement).getPropertyValue(`--color-slope-${part.level}`).trim() || "#8b78d6" : "#a1a1aa",
              strokeOpacity: selected ? 1 : 0.6,
            });
            drawn.current.push(line);
            if (selected && part.estimated) {
              // 추정 구간: 흰 점선을 겹쳐 확인된 구간과 구분 (짧은 급경사 주의 구간은 진한 점선)
              drawn.current.push(new kakao.maps.Polyline({
                map: map.current,
                path: part.coords.map(([lat, lng]) => new kakao.maps.LatLng(lat, lng)),
                strokeWeight: 3,
                strokeColor: part.caution ? CAUTION_COLOR : "#ffffff",
                strokeOpacity: 0.85,
                strokeStyle: "shortdash",
              }));
            }
            part.coords.forEach(([lat, lng]) => bounds.extend(new kakao.maps.LatLng(lat, lng)));
          }
        }
        for (const b of elevatorsOf(routes, selectedId)) {
          drawn.current.push(new kakao.maps.CustomOverlay({
            map: map.current,
            position: new kakao.maps.LatLng(b.lat, b.lng),
            content: elevatorElement(b),
            xAnchor: 0.5,
            yAnchor: 0.5,
            zIndex: 2,
          }));
        }
        // 출발지(보라 원)·도착지(핀)를 미리보기 지도와 같은 모양으로 구분해서 그린다
        for (const [p, kind] of [[origin, "origin"], [destination, "destination"]]) {
          if (!p) continue;
          const position = new kakao.maps.LatLng(p.lat, p.lng);
          drawn.current.push(new kakao.maps.CustomOverlay({
            map: map.current,
            position,
            content: endpointElement(kind, p.name),
            xAnchor: 0.5,
            yAnchor: kind === "origin" ? 0.5 : 1,
            zIndex: 3,
          }));
          bounds.extend(position);
        }
        const points = [origin, destination].filter(Boolean);
        if (routes.length || points.length > 1) map.current.setBounds(bounds, 40, 40, 40, 40);
        else if (points.length === 1) map.current.setCenter(new kakao.maps.LatLng(points[0].lat, points[0].lng));
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [origin, destination, routes, selectedId]);

  if (failed) return <PreviewMap origin={origin} destination={destination} routes={routes} selectedId={selectedId} />;
  return <div ref={box} className="absolute inset-0" role="region" aria-label="경로 지도" />;
}

/** 카카오 지도 위 출발·도착 표시 (미리보기 지도의 원·핀과 같은 모양). 이름은 마우스를 올리면 보인다. */
function endpointElement(kind, name) {
  const el = document.createElement("div");
  el.title = `${kind === "origin" ? "출발" : "도착"}: ${name}`;
  el.innerHTML =
    kind === "origin"
      ? '<span style="display:block;width:22px;height:22px;border-radius:9999px;background:#8b78d6;border:4px solid #fff;box-shadow:0 1px 4px rgb(0 0 0 / .35)"></span>'
      : '<svg width="34" height="42" viewBox="-17 -40 34 42" style="display:block;filter:drop-shadow(0 1px 2px rgb(0 0 0 / .35))"><path d="M0 0c-10-10-16-16-16-24a16 16 0 0 1 32 0c0 8-6 14-16 24z" fill="#5a45ae" stroke="#fff" stroke-width="3"/><circle cy="-24" r="5.5" fill="#fff"/></svg>';
  return el;
}

/** 고른 경로 근처 엘리베이터 (고장 난 곳도 표시해서 헛걸음하지 않게 한다) */
const elevatorsOf = (routes, selectedId) => (routes.find((r) => r.id === selectedId)?.barriers || []).filter((b) => b.type === "ELEVATOR");
const elevatorLabel = (b) => `${b.placeName || "엘리베이터"}${b.available === false ? " (이용 불가)" : ""}`;
const elevatorColor = (b) => (b.available === false ? "#a3302a" : "#6d58c7");

function elevatorElement(b) {
  const el = document.createElement("div");
  el.title = elevatorLabel(b);
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", elevatorLabel(b));
  el.style.cssText = `display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;border:3px solid #fff;background:${elevatorColor(b)};box-shadow:0 1px 4px rgb(0 0 0 / .35)`;
  el.innerHTML = elevatorSvg(24, "#fff");
  return el;
}

/** 지도 키 없이 보는 미리보기 지도 */
function PreviewMap({ origin, destination, routes, selectedId }) {
  const W = 1000;
  const H = 800;
  const project = useMemo(() => {
    const pts = [origin, destination].filter(Boolean).map((p) => [p.lat, p.lng]);
    if (!pts.length) pts.push([SEARCH_CENTER.lat, SEARCH_CENTER.lng]);
    routes.forEach((r) => r.path.forEach((p) => pts.push(p)));
    const lats = pts.map((p) => p[0]);
    const lngs = pts.map((p) => p[1]);
    let minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const pad = 0.004;
    minLat -= pad; maxLat += pad; minLng -= pad; maxLng += pad;
    const sx = W / (maxLng - minLng);
    const sy = H / (maxLat - minLat);
    const s = Math.min(sx, sy);
    const ox = (W - (maxLng - minLng) * s) / 2;
    const oy = (H - (maxLat - minLat) * s) / 2;
    return ([lat, lng]) => [ox + (lng - minLng) * s, oy + (maxLat - lat) * s];
  }, [origin, destination, routes]);

  const ordered = [...routes].sort((a) => (a.id === selectedId ? 1 : -1));
  const o = origin ? project([origin.lat, origin.lng]) : null;
  const d = destination ? project([destination.lat, destination.lng]) : null;

  return (
    <svg className="absolute inset-0 size-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label="경로를 구간별 경사 색으로 표시한 미리보기 지도">
      <rect width={W} height={H} fill="#ebe8f1" />
      <g stroke="#ffffff" strokeLinecap="round" fill="none">
        {[120, 300, 480, 660].map((y) => <path key={`h${y}`} d={`M0 ${y}H${W}`} strokeWidth="18" />)}
        {[150, 400, 650, 880].map((x) => <path key={`v${x}`} d={`M${x} 0V${H}`} strokeWidth="18" />)}
        {[210, 570].map((y) => <path key={`hh${y}`} d={`M0 ${y}H${W}`} strokeWidth="8" />)}
        {[275, 525, 765].map((x) => <path key={`vv${x}`} d={`M${x} 0V${H}`} strokeWidth="8" />)}
      </g>
      <rect x="560" y="150" width="200" height="120" rx="14" fill="#d3ebdc" />
      {ordered.map((r) => {
        const selected = r.id === selectedId;
        return splitPathBySections(r.path, r.sections).map((part, i) => {
          const points = part.coords.map((c) => project(c).join(",")).join(" ");
          return (
            <g key={`${r.id}-${i}`}>
              <polyline
                points={points}
                fill="none"
                stroke={selected ? slopeOf(part.level).color : "#a1a1aa"}
                strokeOpacity={selected ? 1 : 0.7}
                strokeWidth={selected ? 11 : 7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* 추정 구간: 흰 점선을 겹쳐 확인된 구간과 구분 */}
              {selected && part.estimated && (
                <polyline points={points} fill="none" stroke={part.caution ? CAUTION_COLOR : "#fff"} strokeOpacity={0.85} strokeWidth={3} strokeDasharray="6 8" strokeLinejoin="round" />
              )}
            </g>
          );
        });
      })}
      {elevatorsOf(routes, selectedId).map((b) => {
        const [x, y] = project([b.lat, b.lng]);
        return (
          <g key={b.id} transform={`translate(${x} ${y})`}>
            <title>{elevatorLabel(b)}</title>
            <rect x="-18" y="-18" width="36" height="36" rx="10" fill={elevatorColor(b)} stroke="#fff" strokeWidth="3" />
            <ElevatorIcon x="-12" y="-12" color="#fff" />
          </g>
        );
      })}
      {o && <circle cx={o[0]} cy={o[1]} r="11" fill="#8b78d6" stroke="#fff" strokeWidth="4" />}
      {d && (
        <path
          transform={`translate(${d[0]} ${d[1]})`}
          d="M0 0c-10-10-16-16-16-24a16 16 0 0 1 32 0c0 8-6 14-16 24z"
          fill="#5a45ae"
          stroke="#fff"
          strokeWidth="3"
        />
      )}
    </svg>
  );
}
