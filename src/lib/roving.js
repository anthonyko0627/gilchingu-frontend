/**
 * 하나만 고르는 묶음(role="radio" / role="tab")의 키보드 이동 (WAI-ARIA 패턴).
 * - Tab 은 고른 항목에만 멈춘다 (아무것도 안 골랐으면 첫 항목).
 * - 방향키·Home·End 로 옆 항목을 고르고 그 항목으로 포커스를 옮긴다. 끝에서는 처음으로 돌아간다.
 * - 가로 탭(orientation: "horizontal")은 왼쪽·오른쪽 방향키만 쓴다.
 *
 * 사용: <button role="radio" {...rovingProps({ index: i, selectedIndex, count, onSelect })} />
 */
export function rovingProps({ index, selectedIndex, count, onSelect, role = "radio", orientation = "both" }) {
  const current = selectedIndex >= 0 ? selectedIndex : 0;
  const steps = {
    ArrowRight: 1,
    ArrowLeft: -1,
    ...(orientation === "horizontal" ? {} : { ArrowDown: 1, ArrowUp: -1 }),
  };
  return {
    tabIndex: index === current ? 0 : -1,
    onKeyDown(e) {
      let next;
      if (e.key in steps) next = (index + steps[e.key] + count) % count;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = count - 1;
      else return;
      e.preventDefault();
      onSelect(next);
      const group = e.currentTarget.closest('[role="radiogroup"], [role="tablist"]');
      group?.querySelectorAll(`[role="${role}"]`)[next]?.focus();
    },
  };
}
