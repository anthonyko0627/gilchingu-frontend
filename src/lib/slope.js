/** 경사 5단계 기준 (db/seed.sql 과 같은 값. 서버 /api/slope-levels 로도 받을 수 있다) */
export const SLOPE_LEVELS = [
  { level: 1, name: "평지", range: "0 ~ 2%", color: "var(--color-slope-1)", text: "#18181b", description: "누구나 편하게 이동할 수 있어요" },
  { level: 2, name: "완만", range: "2 ~ 5%", color: "var(--color-slope-2)", text: "#18181b", description: "휠체어 혼자 이동할 수 있어요" },
  { level: 3, name: "보통", range: "5 ~ 8.3%", color: "var(--color-slope-3)", text: "#18181b", description: "휠체어 경사로 기준(1/12) 안이에요" },
  { level: 4, name: "가파름", range: "8.3 ~ 12%", color: "var(--color-slope-4)", text: "#ffffff", description: "보호자와 함께 가는 걸 권해요" },
  { level: 5, name: "매우 가파름", range: "12% 이상", color: "var(--color-slope-5)", text: "#ffffff", description: "다른 길로 돌아가는 걸 추천해요" },
];

export function slopeOf(level) {
  return SLOPE_LEVELS[Math.min(Math.max(level, 1), 5) - 1];
}

/** 경사도(%) → 단계 (db/seed.sql 경계값: 2 · 5 · 8.33 · 12, 아래 경계는 그 단계에 포함) */
export function levelOfPercent(percent) {
  if (percent < 2) return 1;
  if (percent < 5) return 2;
  if (percent < 8.33) return 3;
  if (percent < 12) return 4;
  return 5;
}
