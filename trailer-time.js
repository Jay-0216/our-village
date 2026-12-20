// 예고편 막대의 순수 계산(시간 글자, 10초 이동, 비율). 브라우저에선 window.TrailerTime, 테스트에선 require.
(function (factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.TrailerTime = api;
})(function () {
  const STEP = 10;
  const num = (n) => (Number.isFinite(n) ? n : 0);
  /** 초 → "0:12" / "1:05" (시간이 넘으면 "1:02:03") */
  function fmt(sec) {
    const s = Math.max(0, Math.floor(num(sec)));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
  }
  /** 현재 시간에서 delta초 이동. 0~전체 사이로 막는다(넘어가지 않고 끝에 머문다). */
  function seekBy(cur, delta, dur) {
    const d = Math.max(0, num(dur));
    return Math.min(d, Math.max(0, num(cur) + delta));
  }
  /** 0~1 비율(전체를 모르면 0) */
  function ratio(cur, dur) {
    const d = num(dur);
    return d > 0 ? Math.min(1, Math.max(0, num(cur) / d)) : 0;
  }
  /** 막대 위 위치 비율(0~1) → 초 */
  function fromRatio(r, dur) {
    return Math.min(num(dur), Math.max(0, num(r) * num(dur)));
  }
  return { STEP, fmt, seekBy, ratio, fromRatio };
});
