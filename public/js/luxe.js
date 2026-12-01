/* LUXE — refined motion layer. Safe to re-run after in-place page swaps. */
(function () {
  var RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  var SECS = "main section, body > section, .x-hero, .ph, section.x-sec, section.x-cta";
  var CARDS = ".x-wc,.x-mile,.x-cred,.x-hcard,.x-spot,.x-rev__slide,.a-tcard,.a-cert,.a-step,.p-feat,.p-benefit,.x-train__fact,.s-card,.x-tcard,[class*='__card']";
  var BTNS = ".btn,.x-btn,.x-why__btn,.x-ab__btn,.x-ab__ghost-btn,.lm-header [class*='book'],.lm-header a[href*='appoin']";
  var KICK = ".eyebrow,.x-ab__eyebrow,.x-stage__eyebrow,.x-spot__kicker,.x-chapter__label,.script-kicker,[class*='__kicker'],[class*='__eyebrow']";
  var io;

  function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; e.setAttribute("aria-hidden", "true"); if (html) e.innerHTML = html; return e; }

  function splitWords(h) {
    if (window.__SITE_EDIT__ || h.dataset.lx || h.classList.contains("x-split") || h.querySelector(".x-split, [class*='char'], [class*='word']")) return false;
    h.dataset.lx = "1";
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var parts = c.textContent.split(/(\s+)/);
          if (!c.textContent.trim()) return;
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "lx-w";
            var inner = document.createElement("span"); inner.textContent = p; inner.style.setProperty("--i", i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== "BR" && c.tagName !== "SVG") walk(c);
      });
    })(h);
    h.classList.add("lx-head");
    return true;
  }

  function observe(n) { if (io) io.observe(n); else n.classList.add("lx-on"); }

  function countUp(n) {
    if (n.dataset.lxc) return; n.dataset.lxc = "1";
    var m = (n.textContent || "").match(/^(\D*)([\d.]+)(.*)$/); if (!m) return;
    var end = parseFloat(m[2]), dec = (m[2].split(".")[1] || "").length, t0 = null;
    function f(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1600); p = 1 - Math.pow(1 - p, 4);
      n.textContent = m[1] + (end * p).toFixed(dec) + m[3]; if (p < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }

  function run() {
    document.documentElement.classList.add("lx");
    if (!RM && "IntersectionObserver" in window && !io) {
      io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var t = e.target; t.classList.add("lx-on"); io.unobserve(t);
          if (t.classList.contains("lx-count")) countUp(t);
        });
      }, { rootMargin: "0px 0px 30% 0px", threshold: 0 });
    }

    // Headings
    document.querySelectorAll("main h1, main h2, section h1, section h2, .ph h1").forEach(function (h) {
      if (h.closest(".lm-footer, .lm-header")) return;
      if (h.closest(".ab2")) { if (splitWords(h)) h.classList.add("lx-on-wait"); return; }
      if (splitWords(h)) observe(h);
    });
    // Kickers / eyebrows
    document.querySelectorAll(KICK).forEach(function (k) {
      if (k.dataset.lxk || k.closest(".lm-footer, .lm-header, .ab2")) return; k.dataset.lxk = "1";
      k.classList.add("lx-kick"); observe(k);
    });
    // Images: curtain reveal on the direct frame of large photos
    document.querySelectorAll("section img, .ph img").forEach(function (img) {
      if (img.closest(".lm-footer, .lm-header, .x-hero, [class*='card'], [class*='tile'], .x-ba, [class*='icon'], [class*='logo'], [class*='flag']")) return;
      var p = img.parentElement; if (!p || p.dataset.lxm) return;
      var r = img.getBoundingClientRect(); if (r.width && r.width < 180) return;
      if (p.tagName === "PICTURE") p = p.parentElement;
      if (p.closest(".ab2, .ap") || p.tagName === "SECTION" || p.tagName === "FORM" || p.children.length > 2 || p.querySelector("form, input, h1, h2, h3, p, a, button")) return;
      var ps = getComputedStyle(p).position; if (ps === "absolute" || ps === "fixed") return;
      if (ps === "static") p.style.position = "relative";
      p.dataset.lxm = "1"; p.classList.add("lx-media"); observe(p);
    });
    // Sections: seams + stagger direct grid children
    document.querySelectorAll(SECS).forEach(function (s, idx) {
      if (s.dataset.lxs || s.closest(".lm-footer")) return; s.dataset.lxs = "1";
      if (idx > 0 && !s.classList.contains("x-hero")) { s.classList.add("lx-seam"); observe(s); }
    });
    // Cards: tilt + sheen (desktop)
    document.querySelectorAll(CARDS).forEach(function (c) {
      if (c.dataset.lxt || c.closest(".lm-footer, .lm-header")) return; c.dataset.lxt = "1";
      if (!FINE || RM) return;
      c.classList.add("lx-tilt");
      if (getComputedStyle(c).position === "static") c.style.position = "relative";
      c.appendChild(el("span", "lx-sheen"));
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.classList.add("lx-hot");
        c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%");
        c.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * 6).toFixed(2) + "deg) rotateY(" + ((x - 0.5) * 7).toFixed(2) + "deg) translateY(-4px)";
      });
      c.addEventListener("pointerleave", function () { c.classList.remove("lx-hot"); c.style.transform = ""; });
    });
    // Buttons: sweep + magnetic
    document.querySelectorAll(BTNS).forEach(function (b) {
      if (b.dataset.lxb) return; b.dataset.lxb = "1"; b.classList.add("lx-btn");
      if (!FINE || RM) return;
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
    // Numbers
    document.querySelectorAll("[data-count], .x-stat strong, .x-hero [class*='stat'] strong, .x-hero [class*='num']").forEach(function (n) {
      if (window.__SITE_EDIT__ || n.children.length || RM || n.dataset.lxn) return; n.dataset.lxn = "1";
      n.classList.add("lx-count"); observe(n);
    });
    // Footer
    var f = document.querySelector(".lm-footer"); if (f && !f.dataset.lxf) { f.dataset.lxf = "1"; observe(f); }

    // Hero: glow + parallax + scroll cue
    var hero = document.querySelector(".x-hero, .ph");
    if (hero && !hero.dataset.lxh) {
      hero.dataset.lxh = "1";
      if (getComputedStyle(hero).position === "static") hero.style.position = "relative";
      hero.insertBefore(el("div", "lx-glow"), hero.firstChild);
      if (hero.classList.contains("x-hero")) hero.appendChild(el("div", "lx-scroll-cue", "<span>Scroll</span><i></i>"));
      var kids = hero.querySelectorAll("img, [class*='stat'], [class*='portrait'], [class*='visual']");
      kids.forEach(function (k, i) { if (k.closest("a,button")) return; k.classList.add("lx-par"); k.style.setProperty("--d", (i % 3 + 1) * -6 + "px"); });
      if (FINE && !RM) hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        hero.style.setProperty("--lx-hx", (x - 0.5) * 2); hero.style.setProperty("--lx-hy", (y - 0.5) * 2);
        var g = hero.querySelector(".lx-glow"); if (g) { g.style.setProperty("--gx", x * 100 + "%"); g.style.setProperty("--gy", y * 100 + "%"); }
      });
    }
    var ab = document.querySelector(".ab2");
    if (ab && !ab.dataset.lxa) {
      ab.dataset.lxa = "1";
      var abio = "IntersectionObserver" in window && !RM ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) {
        ab.classList.add("lx-on"); var h2 = ab.querySelector(".lx-head"); if (h2) setTimeout(function () { h2.classList.add("lx-on"); }, 250);
        setTimeout(function () { ab.classList.add("ab2--live"); }, 900); abio.disconnect(); } }); }, { threshold: 0.05 }) : null;
      if (abio) abio.observe(ab); else { ab.classList.add("lx-on"); var hh = ab.querySelector(".lx-head"); if (hh) hh.classList.add("lx-on"); }
      ab.querySelectorAll(".ab2__services a").forEach(function (a) {
        a.addEventListener("pointerenter", function (e) { var r = a.getBoundingClientRect(); a.style.setProperty("--cx", e.clientX - r.left + "px"); a.style.setProperty("--cy", e.clientY - r.top + "px"); });
      });
    }
    buildRail();
  }

  // ---------- Global, once ----------
  var rail, railSecs = [];
  function buildRail() {
    railSecs = Array.prototype.slice.call(document.querySelectorAll("main > section, body > section, section.x-sec, section.x-cta, .x-hero, .ph"))
      .filter(function (s, i, a) { return a.indexOf(s) === i && !s.closest(".lm-footer") && s.offsetHeight > 300; });
    if (!rail) return;
    rail.dataset.idx = "";
  }
  function labelOf(s) {
    var k = s.querySelector(".eyebrow, [class*='__eyebrow'], [class*='kicker'], [class*='__label']");
    var t = (k && k.textContent.trim()) || (s.getAttribute("aria-labelledby") || "").replace(/-title$/, "").replace(/-/g, " ");
    return (t || "").split(/[·|—\-]/)[0].trim().slice(0, 28);
  }
  function onScroll() {
    var h = document.documentElement, max = h.scrollHeight - innerHeight, y = scrollY;
    if (prog) prog.style.setProperty("--lx-p", max > 0 ? (y / max).toFixed(4) : 0);
    var head = document.querySelector(".lm-header");
    if (head) {
      head.classList.toggle("lx-scrolled", y > 40);
      head.classList.toggle("lx-hide", y > 600 && y > lastY + 4 && !head.matches(":hover, :focus-within"));
      if (y < lastY - 4) head.classList.remove("lx-hide");
    }
    lastY = y;
    var abs = document.querySelector(".ab2");
    if (abs && !RM) { var ar = abs.getBoundingClientRect(); if (ar.bottom > 0 && ar.top < innerHeight) {
      var k = (ar.top + ar.height / 2 - innerHeight / 2);
      abs.style.setProperty("--ab2-p", (k * -0.08).toFixed(1)); abs.style.setProperty("--ab2-x", (k * 0.25).toFixed(1)); } }
    if (rail && railSecs.length) {
      var mid = innerHeight * 0.45, idx = 0, sp = 0;
      railSecs.forEach(function (s, i) { var r = s.getBoundingClientRect(); if (r.top < mid) { idx = i; sp = Math.min(1, Math.max(0, (mid - r.top) / r.height)); } });
      rail.classList.toggle("is-on", y > innerHeight * 0.6);
      rail.style.setProperty("--lx-sp", sp.toFixed(3));
      if (rail.dataset.idx !== String(idx)) {
        rail.dataset.idx = String(idx);
        var n = rail.querySelector(".lx-rail__n span"); n.style.transform = "translateY(-110%)";
        setTimeout(function () { n.textContent = (idx + 1 < 10 ? "0" : "") + (idx + 1); n.style.transition = "none"; n.style.transform = "translateY(110%)";
          void n.offsetWidth; n.style.transition = ""; n.style.transform = ""; }, 260);
        rail.querySelector(".lx-rail__t").textContent = labelOf(railSecs[idx]);
      }
    }
    ticking = false;
  }
  var prog, lastY = 0, ticking = false;
  function bindOnce() {
    if (window.__lxBound) return; window.__lxBound = true;
    if (!RM) document.body.appendChild(el("div", "lx-grain"));
    prog = el("div", "lx-progress"); document.body.appendChild(prog);
    rail = el("div", "lx-rail", '<div class="lx-rail__n"><span>01</span></div><div class="lx-rail__bar"></div><div class="lx-rail__t"></div>');
    document.body.appendChild(rail);
    if (FINE && !RM) {
      var cur = el("div", "lx-cursor"), dot = el("div", "lx-dot"); document.body.appendChild(cur); document.body.appendChild(dot);
      var tx = 0, ty = 0, cx = 0, cy = 0;
      window.__lxPM = function (e) { tx = e.clientX; ty = e.clientY; cur.classList.add("is-on"); dot.classList.add("is-on");
        dot.style.transform = "translate(" + tx + "px," + ty + "px)";
        cur.classList.toggle("is-link", !!(e.target.closest && e.target.closest("a,button,[role=button],input,select,textarea,label"))); };
      document.addEventListener("mouseleave", function () { cur.classList.remove("is-on"); dot.classList.remove("is-on"); });
      (function loop() { cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18; cur.style.transform = "translate(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px)"; requestAnimationFrame(loop); })();
    }
  }
  function onScrollEv() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  function attach() {
    window.removeEventListener("scroll", window.__lxSE || onScrollEv); window.__lxSE = onScrollEv;
    window.addEventListener("scroll", onScrollEv, { passive: true });
    if (window.__lxPM) { window.removeEventListener("pointermove", window.__lxPM); window.addEventListener("pointermove", window.__lxPM, { passive: true }); }
  }

  function boot() { if (!document.body) return; bindOnce(); prog = document.querySelector(".lx-progress"); rail = document.querySelector(".lx-rail"); attach(); run(); onScroll(); }
  document.addEventListener("DOMContentLoaded", boot);
  window.addEventListener("load", boot);
  if (document.readyState !== "loading") boot();
})();
