/* Editor overlay. Loaded only when the page is opened from the admin panel.
   It never rewrites the page structure: it highlights what is editable and
   edits text nodes / image sources in place, so the design stays identical. */
(function () {
  "use strict";
  if (!window.__SITE_EDIT__) return;

  var style = document.createElement("style");
  style.textContent =
    ".cms-inline-text{display:inline;box-decoration-break:clone;-webkit-box-decoration-break:clone;background:rgba(201,163,106,.08);border:1px dashed #c9a36a;border-radius:3px;padding:0 .2em;margin:0;cursor:text;transition:background-color .15s,box-shadow .15s}" +
    ".cms-inline-text:hover{background:rgba(201,163,106,.18)}" +
    ".cms-inline-text:focus{outline:0;background:rgba(255,255,255,.95)!important;color:#17140f!important;border-style:solid;box-shadow:0 0 0 3px rgba(201,163,106,.35)}" +
    "[data-ck-attr]:hover{outline:2px dashed #c9a36a!important;outline-offset:2px;cursor:text}" +
    "[data-no-edit],[data-no-edit] [data-ck-attr]{outline:0!important;cursor:pointer}" +
    "[data-ik],[data-ik-bg]{cursor:pointer;outline:3px dashed #c9a36a!important;outline-offset:-3px;transition:filter .15s}" +
    "[data-ik]:hover,[data-ik-bg]:hover{filter:brightness(.75)}" +
    ".cms-inline-text:empty:before{content:'Text';color:#8a7f6e}";
  document.head.appendChild(style);

  function send(message) {
    window.parent.postMessage(Object.assign({ source: "cms-editor" }, message), "*");
  }

  function makeTextEditable(el) {
    var keys = (el.getAttribute("data-ck") || "").split("|").filter(Boolean);
    var nodes = [];
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim()) nodes.push(n);
    }
    keys.forEach(function (key, i) {
      if (!nodes[i]) return;
      var node = nodes[i];
      var raw = node.nodeValue || "";
      var leading = (raw.match(/^\s*/) || [""])[0];
      var trailing = (raw.match(/\s*$/) || [""])[0];
      var span = document.createElement("span");
      span.className = "cms-inline-text";
      span.setAttribute("contenteditable", "plaintext-only");
      span.setAttribute("role", "textbox");
      span.setAttribute("aria-label", "Edit text");
      span.setAttribute("data-cms-key", key);
      span.spellcheck = true;
      span.textContent = raw.trim();
      var fragment = document.createDocumentFragment();
      if (leading) fragment.appendChild(document.createTextNode(leading));
      fragment.appendChild(span);
      if (trailing) fragment.appendChild(document.createTextNode(trailing));
      node.parentNode.replaceChild(fragment, node);
      span.addEventListener("input", function () {
        send({ type: "text", key: key, value: span.textContent || "" });
      });
      span.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          span.blur();
        }
      });
    });
  }

  document.querySelectorAll("[data-ck]").forEach(function (el) {
    if (el.closest("[data-no-edit]")) return;
    makeTextEditable(el);
  });

  /* Form hints (placeholder) are typed straight into the field. */
  document.querySelectorAll("input[data-ck-attr],textarea[data-ck-attr]").forEach(function (f) {
    var pair = (f.getAttribute("data-ck-attr") || "").split(";").filter(function (x) { return x.indexOf("placeholder:") === 0; })[0];
    if (!pair) return;
    var key = pair.slice("placeholder:".length);
    f.style.outline = "1px dashed #c9a36a";
    f.addEventListener("focus", function () { f.value = f.getAttribute("placeholder") || ""; });
    f.addEventListener("input", function () { send({ type: "text", key: key, value: f.value }); });
    f.addEventListener("blur", function () { f.setAttribute("placeholder", f.value); f.value = ""; });
  });

  /* Photo descriptions (alt) can be changed with a right-click on the photo. */
  document.addEventListener("contextmenu", function (event) {
    var img = event.target.closest && event.target.closest("img[data-ck-attr]");
    if (!img) return;
    var pair = (img.getAttribute("data-ck-attr") || "").split(";").filter(function (x) { return x.indexOf("alt:") === 0; })[0];
    if (!pair) return;
    event.preventDefault();
    var next = window.prompt("Photo description", img.getAttribute("alt") || "");
    if (next === null) return;
    img.setAttribute("alt", next);
    send({ type: "text", key: pair.slice(4), value: next });
  });

  var picker = document.createElement("input");
  picker.type = "file";
  picker.accept = "image/*";
  picker.style.display = "none";
  document.body.appendChild(picker);
  var pendingSlot = null;

  picker.addEventListener("change", function () {
    var file = picker.files && picker.files[0];
    picker.value = "";
    if (!file || !pendingSlot) return;
    send({ type: "image", slot: pendingSlot, file: file });
  });

  window.addEventListener("message", function (event) {
    var data = event.data;
    if (!data || data.source !== "cms-admin") return;
    if (data.type === "image-saved") {
      document
        .querySelectorAll('[data-ik="' + data.slot + '"]')
        .forEach(function (img) {
          img.setAttribute("src", data.url);
        });
      document.querySelectorAll("[data-ik-bg]").forEach(function (el) {
        var slots = (el.getAttribute("data-ik-bg") || "").split("|");
        if (slots.indexOf(data.slot) < 0) return;
        var i = slots.indexOf(data.slot);
        var seen = -1;
        el.setAttribute(
          "style",
          (el.getAttribute("style") || "").replace(
            /url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,
            function (full, quote, url) {
              seen++;
              return seen === i ? "url(" + quote + data.url + quote + ")" : full;
            },
          ),
        );
      });
    }
  });

  /* Menu links open the other page inside the editor, still editable.
     Double-click a menu link to edit its words instead. */
  var PAGES = ["index", "about", "service", "appoinment", "contact"];
  function pageOf(a) {
    if (!a || a.target === "_blank") return null;
    var u;
    try { u = new URL(a.getAttribute("href") || "", location.href); } catch (e) { return null; }
    if (u.origin !== location.origin) return null;
    var slug = u.pathname.replace(/^\/+/, "").replace(/\.html$/, "").replace(/^site\//, "") || "index";
    return PAGES.indexOf(slug) >= 0 ? slug : null;
  }
  var navTimer = null;
  document.addEventListener("click", function (event) {
    var a = event.target.closest && event.target.closest("a[href]");
    if (!a || a.hasAttribute("data-lang") || event.target.closest("img[data-ik]")) return;
    var slug = pageOf(a);
    if (!slug) return;
    var onText = event.target.closest(".cms-inline-text");
    var inMenu = a.closest("header, nav, footer, .lm-header, .lm-footer");
    if (onText && !inMenu) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.detail > 1) return;
    clearTimeout(navTimer);
    navTimer = setTimeout(function () { send({ type: "navigate", page: slug }); }, onText ? 280 : 0);
  }, true);
  document.addEventListener("dblclick", function (event) {
    var text = event.target.closest && event.target.closest(".cms-inline-text");
    if (!text) return;
    clearTimeout(navTimer);
    event.preventDefault();
    text.focus();
  }, true);

  document.addEventListener(
    "click",
    function (event) {
      var target = event.target;
      var image = target.closest("[data-ik],[data-ik-bg]");
      var text = target.closest(".cms-inline-text");

      if (image && (image.hasAttribute("data-ik") || !text || image.contains(text))) {
        event.preventDefault();
        event.stopPropagation();
        pendingSlot = image.hasAttribute("data-ik")
          ? image.getAttribute("data-ik")
          : (image.getAttribute("data-ik-bg") || "").split("|")[0];
        picker.click();
        return;
      }
      if (text) {
        event.preventDefault();
        event.stopPropagation();
        text.focus();
      }
    },
    true,
  );

  /* Links and buttons must not navigate away while editing. */
  document.addEventListener(
    "submit",
    function (e) {
      e.preventDefault();
    },
    true,
  );

  function collectImages() {
    var seen = {};
    var list = [];
    document.querySelectorAll("[data-ik]").forEach(function (img) {
      var slot = img.getAttribute("data-ik");
      if (!slot || seen[slot]) return;
      seen[slot] = 1;
      list.push({ slot: slot, url: img.currentSrc || img.getAttribute("src") || "" });
    });
    document.querySelectorAll("[data-ik-bg]").forEach(function (el) {
      var slots = (el.getAttribute("data-ik-bg") || "").split("|");
      var urls = [];
      (el.getAttribute("style") || "").replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, function (f, q, u) {
        urls.push(u);
        return f;
      });
      slots.forEach(function (slot, i) {
        if (!slot || seen[slot]) return;
        seen[slot] = 1;
        list.push({ slot: slot, url: urls[i] || "" });
      });
    });
    return list;
  }

  window.addEventListener("message", function (event) {
    var data = event.data;
    if (!data || data.source !== "cms-admin") return;
    if (data.type === "image-saved") send({ type: "images", images: collectImages() });
    if (data.type === "scroll-to") {
      var el = document.querySelector('[data-ik="' + data.slot + '"]');
      if (!el) {
        document.querySelectorAll("[data-ik-bg]").forEach(function (b) {
          if (!el && (b.getAttribute("data-ik-bg") || "").split("|").indexOf(data.slot) >= 0) el = b;
        });
      }
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  send({ type: "ready" });
  send({ type: "images", images: collectImages() });
})();
