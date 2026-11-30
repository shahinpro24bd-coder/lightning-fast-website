/* Warm every site image into the browser cache right after the page loads,
   so images on this and other pages appear instantly. */
(function () {
  var all = ["/img/after-smile.jpg","/img/before-smile.jpg","/img/dental-page-header.webp","/img/dr-lama-about.webp","/img/dr-lama-coat.webp","/img/dr-lama-escd.webp","/img/dr-lama-logo.png","/img/dr-lama-logo.webp","/img/dr-lama-microscope.webp","/img/flag-english.png","/img/flag-oman.png","/img/hero-dr-lama-cutout.webp","/img/hero-dr-lama.webp","/img/lama-logo-white.png","/img/lama-signature-white.png","/img/lama-signature.png","/img/reels","/img/service-checkup.webp","/img/service-composite-bonding.webp","/img/service-consultation.webp","/img/service-crowns.webp","/img/service-digital-smile-design.webp","/img/service-full-mouth.webp","/img/service-gap-closure.webp","/img/service-gum-contouring.webp","/img/service-hollywood-smile.webp","/img/service-inlays-onlays.webp","/img/service-no-prep-veneers.webp","/img/service-teeth-whitening.webp","/img/service-veneers.webp","/img/service-white-fillings.webp","/img/transparent-pixel.png"];
  function warm() {
    all.forEach(function (src) { var i = new Image(); i.decoding = "async"; i.src = src; });
  }
  function later() {
    var c = navigator.connection;
    if (c && (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || ""))) return;
    setTimeout(function () {
      if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 4000 }); else warm();
    }, 1500);
  }
  if (document.readyState === "complete") later(); else window.addEventListener("load", later);
})();
