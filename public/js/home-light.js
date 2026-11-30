/* Home: adds decorative light layers to each section (no content change). */
(function () {
  if (!document.body.classList.contains("page-index")) return;
  document.querySelectorAll("main > section.x-sec, main section.x-sec").forEach(function (s) {
    if (s.querySelector(":scope > .hl")) return;
    var l = document.createElement("span");
    l.className = "hl"; l.setAttribute("aria-hidden", "true");
    l.innerHTML = '<i class="hl__glow"></i><i class="hl__beam"></i><i class="hl__line"></i>';
    s.prepend(l);
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle("hl-on", e.isIntersecting); });
  }, { threshold: 0.15 });
  document.querySelectorAll("section.x-sec").forEach(function (s) { io.observe(s); });
  var cards = ".x-why__cards > *, .x-ba__cards > *, .x-train__grid > *, .x-high__grid > *, .x-tr__grid > *";
  document.querySelectorAll(cards).forEach(function (c) {
    c.classList.add("hl-card");
    c.addEventListener("pointermove", function (ev) {
      var r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (ev.clientX - r.left) + "px");
      c.style.setProperty("--my", (ev.clientY - r.top) + "px");
    });
  });
})();
