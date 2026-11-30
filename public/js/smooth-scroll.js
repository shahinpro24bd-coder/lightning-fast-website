/* Smooth inertia scrolling for mouse wheels (desktop only). Touch and
   trackpad-native scrolling stay untouched; respects reduced motion. */
(function () {
  if (window.__smoothScroll || window.__LITE__) return; window.__smoothScroll = 1;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!matchMedia("(pointer: fine)").matches) return;
  var target = scrollY, cur = scrollY, raf = 0, ease = 0.11;
  function max() { return document.documentElement.scrollHeight - innerHeight; }
  function scrollable(el) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      var s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight) return true;
    }
    return false;
  }
  function tick() {
    cur += (target - cur) * ease;
    if (Math.abs(target - cur) < 0.5) { cur = target; raf = 0; }
    window.scrollTo(0, cur);
    if (raf) raf = requestAnimationFrame(tick);
  }
  addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.defaultPrevented || scrollable(e.target)) return;
    if (document.body.classList.contains("menu-open") || document.documentElement.style.overflow === "hidden") return;
    // trackpads send small pixel deltas and already scroll smoothly
    if (e.deltaMode === 0 && Math.abs(e.deltaY) < 40) { target = cur = scrollY; return; }
    e.preventDefault();
    var d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
    if (!raf) target = cur = scrollY;
    target = Math.max(0, Math.min(max(), target + d * 1.1));
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: false });
  // keyboard, scrollbar, anchor jumps: resync
  addEventListener("scroll", function () { if (!raf) target = cur = scrollY; }, { passive: true });
})();
