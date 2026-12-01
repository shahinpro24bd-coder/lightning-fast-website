/* About page: editorial reveals, cinematic horizontal story, live process path,
   counters, parallax, active craft rows, tilt and magnetic actions. */
(function () {
  function run() {
    var root = document.querySelector("main.au");
    if (!root || root.dataset.aub) return;
    root.dataset.aub = "1";
    var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    var fine = !!(window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches);
    var clamp = function (n) { return Math.max(0, Math.min(1, n)); };
    document.documentElement.classList.add("au-js");

    // Split only headings marked for word choreography; existing translation text is untouched.
    if (!window.__SITE_EDIT__) root.querySelectorAll('[data-au="words"]').forEach(function (h) {
      var i = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              var w = document.createElement("span"); w.className = "au-w";
              var s = document.createElement("span"); s.textContent = part; s.style.setProperty("--i", i++);
              w.appendChild(s); frag.appendChild(w);
            });
            n.parentNode.replaceChild(frag, n);
          } else if (n.nodeType === 1) walk(n);
        });
      })(h);
    });

    function count(el) {
      if (window.__SITE_EDIT__ || el.dataset.counted) return;
      el.dataset.counted = "1";
      var end = parseInt(el.getAttribute("data-count"), 10);
      if (isNaN(end) || RM) { el.textContent = el.getAttribute("data-count") || el.textContent; return; }
      var start = end > 1000 ? Math.floor(end * .96) : 0, t0 = null, dur = 1600;
      function step(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
        el.textContent = String(Math.round(start + (end - start) * e));
        if (p < 1) requestAnimationFrame(step); else el.textContent = String(end);
      }
      requestAnimationFrame(step);
    }
    function on(el) { el.classList.add("is-on"); el.querySelectorAll("[data-count]").forEach(count); }
    var items = root.querySelectorAll("[data-au]"), secs = root.querySelectorAll("[data-au-sec]");
    if (!("IntersectionObserver" in window) || RM) {
      items.forEach(on); secs.forEach(function (s) { s.classList.add("is-in"); });
    } else {
      var map = new Map();
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          (map.get(e.target) || []).forEach(on);
          map.delete(e.target); io.unobserve(e.target);
        });
      }, { threshold: 0, rootMargin: "0px 0px 20% 0px" });
      items.forEach(function (el) {
        // Fully clipped figures do not intersect, so their parent is the observer target.
        var key = /^(mask|sign)$/.test(el.getAttribute("data-au")) ? el.parentElement : el;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(el); io.observe(key);
      });
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); so.unobserve(e.target); } });
      }, { threshold: .04 });
      secs.forEach(function (s) { so.observe(s); });
    }

    // Fixed reading progress and chapter counter.
    var progress = document.createElement("div"); progress.className = "au-progress"; progress.setAttribute("aria-hidden", "true");
    var chapter = document.createElement("div"); chapter.className = "au-chapter"; chapter.setAttribute("aria-hidden", "true");
    chapter.innerHTML = "<b>01</b><i><span></span></i><small>07</small>";
    root.appendChild(progress); root.appendChild(chapter);

    var story = root.querySelector(".au-story");
    var track = story && story.querySelector("[data-au-tl]");
    var storyRail = story && story.querySelector(".au-tl__rail");
    var journey = root.querySelector(".au-journey");
    var steps = root.querySelector(".au-steps");
    var stepItems = Array.prototype.slice.call(root.querySelectorAll(".au-step"));
    var pars = root.querySelectorAll("[data-au-par]");
    var scheduled = false;

    function storyEnabled() {
      return !!story && innerWidth > 900 && !RM && document.documentElement.dir !== "rtl";
    }
    function measureStory() {
      if (!story || !track) return;
      var enabled = storyEnabled();
      story.classList.toggle("au-story--ready", enabled);
      track.style.transform = "";
      if (enabled) {
        story.style.height = "auto";
        var travel = Math.max(0, track.scrollWidth - innerWidth);
        story.style.height = Math.ceil(innerHeight + travel + innerHeight * .2) + "px";
      } else story.style.height = "";
      frame();
    }

    function frame() {
      scheduled = false;
      var vh = innerHeight, doc = document.documentElement;
      var maxScroll = Math.max(1, doc.scrollHeight - vh);
      progress.style.setProperty("--page-p", clamp(scrollY / maxScroll).toFixed(4));

      var current = 0;
      secs.forEach(function (sec, i) {
        var r = sec.getBoundingClientRect();
        if (r.top <= vh * .52 && r.bottom > vh * .3) current = i;
      });
      var currentSec = secs[current];
      if (currentSec) {
        var kickNum = currentSec.querySelector(".au-kick__n");
        chapter.querySelector("b").textContent = kickNum ? kickNum.textContent : "07";
        var cr = currentSec.getBoundingClientRect();
        chapter.style.setProperty("--chapter-p", clamp((vh * .5 - cr.top) / Math.max(1, cr.height)).toFixed(3));
        chapter.classList.toggle("is-visible", cr.bottom > 0 && cr.top < vh && currentSec.getBoundingClientRect().top < vh * .75);
      }

      if (story && track) {
        var sr = story.getBoundingClientRect();
        if (story.classList.contains("au-story--ready")) {
          var distance = Math.max(1, story.offsetHeight - vh);
          var sp = clamp(-sr.top / distance);
          var travel = Math.max(0, track.scrollWidth - innerWidth);
          track.style.transform = "translate3d(" + (-sp * travel).toFixed(1) + "px,0,0)";
          if (storyRail) storyRail.style.setProperty("--p", sp.toFixed(3));
          track.querySelectorAll(".au-tl__item").forEach(function (item) {
            item.classList.toggle("is-lit", item.getBoundingClientRect().left < innerWidth * .78);
          });
        } else {
          track.style.transform = "";
          var tp = clamp((vh * .62 - track.getBoundingClientRect().top) / Math.max(1, track.offsetHeight));
          if (storyRail) storyRail.style.setProperty("--p", tp.toFixed(3));
          track.querySelectorAll(".au-tl__item").forEach(function (item) {
            item.classList.toggle("is-lit", item.getBoundingClientRect().top + 25 < vh * .65);
          });
        }
      }

      if (journey && steps) {
        var jr = journey.getBoundingClientRect();
        var jp = clamp((vh * .76 - jr.top) / Math.max(1, jr.height * .72));
        steps.style.setProperty("--steps-p", jp.toFixed(3));
        stepItems.forEach(function (step, i) { step.classList.toggle("is-lit", jp >= (i + .35) / stepItems.length); });
      }

      if (!RM) pars.forEach(function (img) {
        var box = img.parentElement.getBoundingClientRect();
        if (box.bottom > 0 && box.top < vh) img.style.setProperty("--py", (((box.top + box.height / 2) - vh / 2) * -.065).toFixed(1) + "px");
      });
    }
    function onScroll() { if (!scheduled) { scheduled = true; requestAnimationFrame(frame); } }
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", function () { measureStory(); onScroll(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureStory);
    measureStory(); frame();

    // The digital process rows gently cycle, and respond directly to hover/focus.
    var craftRows = Array.prototype.slice.call(root.querySelectorAll(".au-craft__list li"));
    var craftIndex = 0, craftTimer;
    function activateCraft(row) {
      craftRows.forEach(function (r) { r.classList.toggle("is-active", r === row); });
      if (row) craftIndex = craftRows.indexOf(row);
    }
    if (craftRows.length) {
      activateCraft(craftRows[0]);
      craftRows.forEach(function (row) {
        row.addEventListener("pointerenter", function () { activateCraft(row); });
        row.addEventListener("focusin", function () { activateCraft(row); });
      });
      if (!RM) craftTimer = setInterval(function () {
        if (!document.documentElement.contains(root)) { clearInterval(craftTimer); return; }
        var section = root.querySelector(".au-craft");
        if (!section) return;
        var r = section.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight && !section.matches(":hover")) activateCraft(craftRows[(craftIndex + 1) % craftRows.length]);
      }, 2800);
    }

    if (!fine || RM) return;
    root.querySelectorAll("[data-au-spot]").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty("--mx", x + "px"); card.style.setProperty("--my", y + "px");
        card.style.transform = "rotateX(" + ((y / r.height - .5) * -7).toFixed(2) + "deg) rotateY(" + ((x / r.width - .5) * 7).toFixed(2) + "deg) translateY(-8px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
    root.querySelectorAll("[data-au-tilt]").forEach(function (media) {
      media.addEventListener("pointermove", function (e) {
        var r = media.getBoundingClientRect();
        media.style.transform = "perspective(1100px) rotateY(" + (((e.clientX - r.left) / r.width - .5) * 8).toFixed(2) + "deg) rotateX(" + (((e.clientY - r.top) / r.height - .5) * -8).toFixed(2) + "deg)";
      });
      media.addEventListener("pointerleave", function () { media.style.transform = ""; });
    });
    root.querySelectorAll("[data-au-mag]").forEach(function (button) {
      button.addEventListener("pointermove", function (e) {
        var r = button.getBoundingClientRect();
        button.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .14).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * .22).toFixed(1) + "px)";
      });
      button.addEventListener("pointerleave", function () { button.style.transform = ""; });
    });
  }

  // Sparse ambient particles; CSS handles the continuous motion.
  function fx() {
    var main = document.querySelector("main.au");
    if (!main || main.dataset.aufx) return;
    main.dataset.aufx = "1";
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    main.querySelectorAll(".au-sec").forEach(function (sec) {
      var layer = document.createElement("div"); layer.className = "au-fx"; layer.setAttribute("aria-hidden", "true");
      var html = "<b></b><b></b>";
      for (var i = 0; i < 8; i++) html += '<i style="left:' + (Math.random() * 100).toFixed(1) + "%;--s:" + (3 + Math.random() * 5).toFixed(1) + "px;--t:" + (12 + Math.random() * 10).toFixed(1) + "s;--dl:-" + (Math.random() * 16).toFixed(1) + "s;--x:" + (Math.random() * 100 - 50).toFixed(0) + 'px"></i>';
      layer.innerHTML = html; sec.insertBefore(layer, sec.firstChild);
    });
  }
  function boot() { fx(); run(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("load", run);
})();
