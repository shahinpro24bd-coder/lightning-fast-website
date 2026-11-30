/* Creative layer: injects decorative, aria-hidden ornaments into each
   section and reveals them on scroll. Safe to re-run (speed.js swaps). */
(function () {
  function mk(tag, cls, html) { var e = document.createElement(tag); e.className = cls; e.setAttribute("aria-hidden", "true"); if (html) e.innerHTML = html; return e; }
  var CARDS = ".x-wc,.x-mile,.x-cred,.x-hcard,.x-spot,.x-rev__slide,.x-ab__services > *,.a-tcard,.a-cert,.a-step,.p-feat,.p-benefit,.x-train__fact";
  var PHOTOS = ".x-ab__frame,.x-why__visual > *,.x-train__photo,.x-ba__frame";
  var SEAL = '<svg viewBox="0 0 100 100"><defs><path id="cxc" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"/></defs><text><textPath href="#cxc">Dr. Lama Ghassan \u2022 Muscat \u2022 Smile Design \u2022</textPath></text></svg><span>L</span>';
  function run() {
    var secs = document.querySelectorAll("section.x-sec, section.x-cta, main section.section, body > section.section, .section");
    var n = 0;
    secs.forEach(function (s) {
      if (s.closest(".lm-footer") || s.dataset.cx) return;
      s.dataset.cx = "1"; n++;
      s.classList.add("cx-host");
      s.querySelectorAll(CARDS).forEach(function (c, i) { c.classList.add("cx-card"); c.style.setProperty("--cx-d", (i % 4) * 0.12 + "s"); });
    });
    var hosts = document.querySelectorAll(".cx-host:not(.cx-in)");
    if (!("IntersectionObserver" in window)) { hosts.forEach(function (h) { h.classList.add("cx-in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("cx-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px 30% 0px", threshold: 0 });
    hosts.forEach(function (h) { io.observe(h); });
  }
  if (window.__cxBound) { run(); return; }
  window.__cxBound = true;
  document.addEventListener("DOMContentLoaded", run);
  window.addEventListener("load", run);
  if (document.readyState !== "loading") run();
})();
