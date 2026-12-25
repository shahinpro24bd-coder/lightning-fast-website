/* AI chatbot widget — black/gold theme matching the site, floating above
   the back-to-top button. Answers come from /api/public/chat (Gemini,
   website knowledge) with built-in answers as instant fallback.
   Greeting bubble, quick
   questions, human-like replies in the visitor's language, and it can
   book an appointment straight into the admin inbox. */
(function () {
  "use strict";
  if (window.__lamaChatbot) return;
  window.__lamaChatbot = true;

  var lang = window.__SITE_LANG__ || "en";
  var T = {
    en: {
      title: "Dr. Lama Ghassan Assistant",
      sub: "Ask about treatments, hours, appointments",
      hello:
        "Hello! I can help with treatments, clinic hours and appointments. What would you like to know?",
      placeholder: "Type your question...",
      send: "Send",
      typing: "Typing...",
      checking:
        "One moment, I am checking that for you. For an immediate answer, WhatsApp +968 9774 5835.",
      fallback:
        "Sorry, I could not answer that just now. Please WhatsApp +968 9774 5835 and we will help you directly.",
      quick: ["Clinic hours", "Book appointment", "Treatments"],
      askName: "Of course! May I have your full name?",
      askPhone: "Thank you. What is your phone / WhatsApp number?",
      askDate:
        "And which date would you prefer? Write it like 2026-12-28, or write skip.",
      badPhone: "That number looks incomplete. Please write your full phone number.",
      booked:
        "Done! Your appointment request is saved and the clinic will confirm with you soon. Anything else I can help with?",
      bookFail:
        "Sorry, I could not save that just now. Please WhatsApp +968 9774 5835 and we will book you directly.",
      cancelled: "No problem, booking cancelled. What else can I help with?",
    },
    ar: {
      title: "مساعد د. لما غسان",
      sub: "اسأل عن العلاجات وساعات العمل والمواعيد",
      hello:
        "مرحباً! يمكنني مساعدتك في العلاجات وساعات العيادة وحجز المواعيد. ما الذي تريد معرفته؟",
      placeholder: "اكتب سؤالك...",
      send: "إرسال",
      typing: "يكتب...",
      checking:
        "لحظة واحدة، أتحقق لك من ذلك. للإجابة الفورية راسلنا على واتساب ‎+968 9774 5835‎.",
      fallback:
        "عذراً، لم أستطع الإجابة الآن. يرجى مراسلتنا على واتساب ‎+968 9774 5835‎ وسنساعدك مباشرة.",
      quick: ["ساعات العيادة", "حجز موعد", "العلاجات"],
      askName: "بكل سرور! ما اسمك الكامل؟",
      askPhone: "شكراً لك. ما رقم هاتفك / واتساب؟",
      askDate: "وما التاريخ الذي تفضله؟ اكتبه مثل 2026-12-28 أو اكتب تخطي.",
      badPhone: "يبدو الرقم غير مكتمل. يرجى كتابة رقم هاتفك كاملاً.",
      booked:
        "تم! تم حفظ طلب موعدك وستؤكده العيادة معك قريباً. هل من شيء آخر أساعدك فيه؟",
      bookFail:
        "عذراً، لم أستطع الحفظ الآن. يرجى مراسلتنا على واتساب ‎+968 9774 5835‎ وسنحجز لك مباشرة.",
      cancelled: "لا مشكلة، تم إلغاء الحجز. كيف أساعدك أيضاً؟",
    },
  };
  var t = T[lang] || T.en;
  var rtl = lang === "ar";

  var css =
    ".lg-chat-wrap{position:fixed;right:20px;bottom:20px;z-index:99990;display:flex;flex-direction:column;align-items:flex-end;gap:12px;font-family:inherit}" +
    ".lg-chat-btn{width:60px;height:60px;border-radius:50%;border:2px solid #b8955e;background:linear-gradient(145deg,#1a1a17,#0b0b0a);color:#d9bc85;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:26px;box-shadow:0 12px 32px rgba(11,11,10,.45)}" +
    ".lg-chat-btn:hover{transform:translateY(-2px)}" +
    ".lg-greet{display:none;max-width:270px;background:#fffdf7;border:1px solid #e3d3ae;border-radius:18px 18px 4px 18px;box-shadow:0 18px 44px rgba(11,11,10,.3);padding:14px 16px 12px;cursor:pointer;animation:lgGreetIn .45s cubic-bezier(.2,.8,.2,1) both}" +
    ".lg-greet.show{display:block}" +
    ".lg-greet p{margin:0;font-size:14.5px;line-height:1.6;color:#2b2b26}" +
    ".lg-greet-x{float:right;background:none;border:none;color:#7e6034;font-size:18px;cursor:pointer;line-height:1;padding:0 0 4px 8px}" +
    "@keyframes lgGreetIn{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}" +
    ".lg-chat-box{display:none;width:min(370px,calc(100vw - 32px));height:min(540px,calc(100dvh - 190px));background:#fffdf7;border:1px solid #e3d3ae;border-radius:20px;overflow:hidden;box-shadow:0 24px 60px rgba(11,11,10,.35);flex-direction:column}" +
    ".lg-chat-box.open{display:flex}" +
    ".lg-chat-head{background:linear-gradient(135deg,#1a1a17,#0b0b0a);color:#fff;padding:16px 18px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px}" +
    ".lg-chat-head h4{margin:0;font-size:17px;color:#d9bc85}" +
    ".lg-chat-head p{margin:3px 0 0;font-size:12.5px;color:#e8e2d0;line-height:1.45}" +
    ".lg-chat-close{background:none;border:none;color:#d9bc85;font-size:22px;cursor:pointer;line-height:1;padding:2px}" +
    ".lg-chat-msgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#fbf7ec}" +
    ".lg-msg{max-width:85%;padding:10px 14px;border-radius:16px;font-size:14.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word}" +
    ".lg-msg.bot{background:#fff;border:1px solid #eadfbc;color:#2b2b26;border-bottom-left-radius:4px;align-self:flex-start}" +
    ".lg-msg.me{background:#141412;color:#fff;border-bottom-right-radius:4px;align-self:flex-end}" +
    ".lg-quick{display:flex;flex-wrap:wrap;gap:8px;padding:0 16px 12px;background:#fbf7ec}" +
    ".lg-quick button{border:1px solid #b8955e;background:#fff;color:#7e6034;border-radius:999px;padding:6px 13px;font-size:13px;cursor:pointer;font-family:inherit}" +
    ".lg-quick button:hover{background:#f7ecc8}" +
    ".lg-chat-form{display:flex;gap:8px;padding:12px;border-top:1px solid #eadfbc;background:#fff}" +
    ".lg-chat-form input{flex:1;border:1px solid #e0d2a4;border-radius:999px;padding:11px 16px;font-size:14.5px;outline:none;font-family:inherit;min-width:0}" +
    ".lg-chat-form input:focus{border-color:#b8955e}" +
    ".lg-chat-form button{background:linear-gradient(145deg,#b8955e,#7e6034);color:#fff;border:none;border-radius:999px;padding:11px 18px;font-size:14.5px;cursor:pointer;font-family:inherit;font-weight:600}" +
    ".lm-top{bottom:92px!important}.lg-chat-btn svg{width:28px;height:28px}.lg-chat-btn{position:relative}.lg-dot{position:absolute;top:2px;right:2px;width:13px;height:13px;border-radius:50%;background:#25d366;border:2px solid #fff}@media(max-width:576px){.lg-chat-wrap{right:14px;bottom:14px}.lg-chat-btn{width:56px;height:56px}}";

  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var wrap = document.createElement("div");
  wrap.className = "lg-chat-wrap";
  if (rtl) wrap.setAttribute("dir", "rtl");
  wrap.innerHTML =
    '<div class="lg-greet" role="button" aria-label="' + t.title + '"><button type="button" class="lg-greet-x" aria-label="Close">&times;</button><p>' + t.hello + "</p></div>" +
    '<div class="lg-chat-box" role="dialog" aria-label="' + t.title + '">' +
    '<div class="lg-chat-head"><div><h4>' + t.title + "</h4><p>" + t.sub + "</p></div>" +
    '<button type="button" class="lg-chat-close" aria-label="Close">&times;</button></div>' +
    '<div class="lg-chat-msgs"></div>' +
    '<div class="lg-quick"></div>' +
    '<form class="lg-chat-form"><input type="text" autocomplete="off" placeholder="' +
    t.placeholder +
    '"><button type="submit">' + t.send + "</button></form></div>" +
    '<button type="button" class="lg-chat-btn" aria-label="' + t.title + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><circle cx="8" cy="10" r="1.4" fill="#0b0b0a"/><circle cx="12" cy="10" r="1.4" fill="#0b0b0a"/><circle cx="16" cy="10" r="1.4" fill="#0b0b0a"/></svg><span class="lg-dot"></span></button>';
  document.body.appendChild(wrap);
  var early = document.getElementById("lg-chat-early");
  if (early) early.remove();

  var box = wrap.querySelector(".lg-chat-box");
  var msgs = wrap.querySelector(".lg-chat-msgs");
  var quick = wrap.querySelector(".lg-quick");
  var form = wrap.querySelector(".lg-chat-form");
  var input = form.querySelector("input");
  var history = [];
  var greeted = false;
  var warmed = false;
  var booking = null; // {step, name, phone} while the chat books an appointment

  function addMsg(text, who) {
    var d = document.createElement("div");
    d.className = "lg-msg " + who;
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  function botSay(text) {
    addMsg(text, "bot");
    history.push({ r: "bot", t: text });
  }

  var OFFER = {
    en: "\n\nWould you like me to book your appointment for you?",
    ar: "\n\nهل تريد أن أحجز لك موعدك؟",
    bn: "\n\nApni chaile ami ki apnar jonno appointment-ti diye dibo?",
  };
  function localAnswer(q) {
    var s = q.toLowerCase();
    var ar = /[؀-ۿ]/.test(q) || lang === "ar";
    function has() {
      for (var i = 0; i < arguments.length; i++)
        if (s.indexOf(arguments[i]) > -1) return true;
      return false;
    }
    if (/^(hi|hello|hey|salam|assalamu alaikum|مرحبا|السلام عليكم)[!. ]*$/.test(s.trim()))
      return ar
        ? "مرحباً! كيف يمكنني مساعدتك؟ يمكنك السؤال عن العلاجات أو ساعات العيادة أو حجز موعد."
        : "Hello! How can I help? You can ask about treatments, clinic hours, or booking an appointment.";
    if (has("hour", "opening", "opens", "open ", "open?", "closed", "close at", "timing", "friday", "ساعات", "دوام", "تفتح", "تغلق", "متى تفتح", "الجمعة", "مواعيد العمل"))
      return ar
        ? "العيادة مفتوحة من السبت إلى الخميس، 9 صباحاً حتى 9 مساءً، ومغلقة يوم الجمعة. نحن في مركز NHC الطبي، الغبرة الشمالية، مسقط. هل تريد حجز موعد؟"
        : "We are open Saturday to Thursday, 9:00 AM to 9:00 PM, and closed on Friday. You will find us at NHC Medical Center, Al Ghubra North, Muscat. Would you like to book a visit?";
    if (has("where", "location", "address", "directions", "أين", "عنوان", "موقع", "الغبرة"))
      return ar
        ? "نحن في مركز NHC الطبي (د. نائل الحازم)، شارع السلطان قابوس 113، الغبرة الشمالية، مسقط، عُمان."
        : "We are at NHC - Dr. Nael Al Hazeem Medical Center, 113 Sultan Qaboos St, Al Ghubra North, Muscat, Oman.";
    if (has("phone", "whatsapp", "contact", "call", "number", "هاتف", "واتساب", "اتصال", "رقم", "تواصل"))
      return ar
        ? "واتساب: ‎+968 9774 5835‎، هاتف العيادة: ‎+968 7992 2259‎."
        : "WhatsApp: +968 9774 5835, clinic phone: +968 7992 2259.";
    if (has("who is", "about dr", "about doctor", "qualification", "experience", "من هي", "خبرة", "مؤهلات", "سنوات"))
      return ar
        ? "د. لما غسان طبيبة أسنان تجميلية، بكالوريوس طب الأسنان وخبرة أكثر من 10 سنوات، وعضو الجمعية الأوروبية لطب الأسنان التجميلي، متخصصة في تصميم الابتسامة الطبيعية."
        : "Dr. Lama Ghassan is a cosmetic dentist with a BDS and 10+ years of experience, a member of the European Society of Cosmetic Dentistry, focused on natural smile design.";
    if (has("price", "cost", "fee", "charge", "quote", "how much", "سعر", "تكلفة", "بكم", "كم سعر", "كم تكلفة"))
      return ar
        ? "الأسعار تعتمد على حالتك والفحص، لذلك لا نذكر سعراً ثابتاً هنا. احجز استشارة أو راسلنا على واتساب ‎+968 9774 5835‎ وسنعطيك عرضاً دقيقاً."
        : "Prices depend on your smile and examination, so we do not quote a fixed price here. Book a consultation or WhatsApp +968 9774 5835 and we will give you an exact quote.";
    if (has("treatment", "service", "veneer", "lumineer", "bonding", "whitening", "smile", "crown", "gap", "cleaning", "check-up", "checkup", "filling", "gum", "علاج", "علاجات", "قشرة", "لومينيرز", "تبييض", "ابتسامة", "تاج", "فراغ", "تنظيف", "حشو", "لثة"))
      return ar
        ? "علاجاتنا: قشرة البورسلين، ابتسامة هوليوود، تصميم الابتسامة الرقمي، القشرة بدون تحضير (لومينيرز)، الحشوات التجميلية، إغلاق الفراغات، تبييض الأسنان، تيجان الزركونيا والإيماكس، تجميل اللثة، وإعادة تأهيل الفم الكاملة. أي علاج يهمك أكثر؟"
        : "Our treatments include porcelain veneers, Hollywood smile, digital smile design, no-prep veneers (Lumineers), composite bonding, gap closure, teeth whitening, zirconia and E.max crowns, gum contouring and full-mouth rehabilitation. Which one are you interested in?";
    return null;
  }

  // Common, simple questions answer instantly on the device. Nuanced
  // questions still go to the AI, with the local answer only as a
  // fast fallback if the AI is slow.
  function isSimpleQuestion(q) {
    if (q.length > 110) return false;
    var s = q.toLowerCase();
    var nuanced = [
      "pain", "hurt", "last", "duration", "how long", "difference", " vs ",
      "versus", "suitable", "safe", "risk", "recovery", "pregnant",
      "diabetes", "allergy", "why", "can i", "should i", "better",
      "compare", "sessions", "visits", "permanent", "guarantee",
      "ألم", "يؤلم", "يدوم", "مدة", "الفرق", "مناسب", "آمن", "خطر",
      "تعافي", "حامل", "سكري", "لماذا", "هل يمكن", "أفضل", "جلسات",
      "زيارات", "دائم", "ضمان",
    ];
    for (var i = 0; i < nuanced.length; i++)
      if (s.indexOf(nuanced[i]) > -1) return false;
    return true;
  }

  function wantsBooking(q) {
    var s = q.toLowerCase().trim();
    if (s === "book appointment" || s === "حجز موعد") return true;
    if (/(^|\b)(book|booking|reserve|reservation)(\b|$)/.test(s)) return true;
    if (s.indexOf("make an appointment") > -1) return true;
    if (s.indexOf("schedule an appointment") > -1) return true;
    if (hasBookingArabic(s)) return true;
    // A bare short mention of an appointment is a booking request; a
    // longer question about appointments goes to the answer flow.
    return s.length <= 30 && s.indexOf("appointment") > -1;
  }
  function hasBookingArabic(s) {
    return (
      s.indexOf("احجز") > -1 ||
      s.indexOf("حجز موعد") > -1 ||
      s.indexOf("أريد موعد") > -1 ||
      s.indexOf("اريد موعد") > -1
    );
  }

  function bookingStep(q) {
    var s = q.trim();
    if (/^(cancel|stop|إلغاء|الغاء)$/i.test(s)) {
      booking = null;
      botSay(t.cancelled);
      return;
    }
    if (booking.step === "name") {
      booking.name = s.slice(0, 120);
      booking.step = "phone";
      botSay(t.askPhone);
      return;
    }
    if (booking.step === "phone") {
      var digits = s.replace(/[^0-9]/g, "");
      if (digits.length < 7 || digits.length > 15) {
        botSay(t.badPhone);
        return;
      }
      booking.phone = digits;
      booking.step = "date";
      botSay(t.askDate);
      return;
    }
    if (booking.step === "date") {
      booking.date = /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
      booking.dateText = booking.date ? "" : s.slice(0, 60);
      booking.step = "problem";
      botSay(lang === "ar" ? "وما المشكلة أو العلاج الذي تحتاجه؟" : "And what problem or treatment do you need help with?");
      return;
    }
    if (booking.step === "problem") {
      var payload = {
        name: booking.name,
        phone: booking.phone,
        date: booking.date || "",
        message: "Booked via AI chatbot. Problem/treatment: " + s.slice(0, 200) + (booking.dateText ? " (preferred date: " + booking.dateText + ")" : ""),
        page: "chatbot",
      };
      booking = null;
      var typing = addMsg(t.typing, "bot");
      fetch("/api/public/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(function (r) {
          typing.textContent = r.ok ? t.booked : t.bookFail;
          history.push({ r: "bot", t: typing.textContent });
          msgs.scrollTop = msgs.scrollHeight;
        })
        .catch(function () {
          typing.textContent = t.bookFail;
          history.push({ r: "bot", t: t.bookFail });
        });
    }
  }

  function lastBotOffered() {
    for (var i = history.length - 1; i >= 0; i--) {
      if (history[i].r === "bot")
        return /book your appointment for you|appointment-ti diye dibo|book.*appointment/i.test(history[i].t) || history[i].t.indexOf("أحجز لك موعدك") > -1;
    }
    return false;
  }
  function isYes(q) {
    return /^(yes|yeah|yep|ok|okay|sure|please|ha|hya|ji|thik ache|diye din|diye dao|din|dao|হ্যাঁ|জি|ঠিক আছে|দিয়ে দিন)[.! ]*$/i.test(q.trim()) || /^(نعم|تمام|حسنا|حسناً)[.! ]*$/.test(q.trim());
  }
  function isAmbiguous(q) {
    return /^(hmm+|accha|acha|bujhlam|oh|ah|আচ্ছা|হুম+)[.! ]*$/i.test(q.trim());
  }

  function ask(q) {
    q = (q || "").trim();
    if (!q) return;
    addMsg(q, "me");
    history.push({ r: "me", t: q });
    if (booking) {
      bookingStep(q);
      return;
    }
    if (lastBotOffered() && isAmbiguous(q)) {
      botSay(lang === "ar" ? "خذ وقتك. هل تريد أن أحجز لك موعدك؟" : "Take your time. Would you like me to book your appointment for you?");
      return;
    }
    if (wantsBooking(q) || (lastBotOffered() && isYes(q))) {
      booking = { step: "name" };
      botSay(t.askName);
      return;
    }
    var local = localAnswer(q);
    if (local && (t.quick.indexOf(q) > -1 || isSimpleQuestion(q))) {
      botSay(local);
      return;
    }
    var typing = addMsg(t.typing, "bot");
    var done = false;
    var slowTimer = setTimeout(function () {
      if (!done) {
        typing.textContent = local || t.checking;
        msgs.scrollTop = msgs.scrollHeight;
      }
    }, 2500);
    var ctrl = window.AbortController ? new AbortController() : null;
    var hardTimer = setTimeout(function () {
      if (ctrl) ctrl.abort();
    }, 7000);
    function finish(a) {
      if (done) return;
      done = true;
      clearTimeout(slowTimer);
      clearTimeout(hardTimer);
      typing.textContent = a;
      history.push({ r: "bot", t: a });
      msgs.scrollTop = msgs.scrollHeight;
    }
    fetch("/api/public/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: q, history: history.slice(-5, -1) }),
      signal: ctrl ? ctrl.signal : undefined,
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (j) {
        finish((j && j.a) || local || t.fallback);
      })
      .catch(function () {
        finish(local || t.fallback);
      });
  }

  t.quick.forEach(function (label) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", function () {
      ask(label);
    });
    quick.appendChild(b);
  });

  function openChat() {
    if (!warmed) {
      warmed = true;
      try {
        fetch("/api/public/chat", { method: "GET" }).catch(function () {});
      } catch (err) {}
    }
    greet.classList.remove("show");
    box.classList.add("open");
    if (!greeted) {
      greeted = true;
      botSay(t.hello);
    }
    setTimeout(function () {
      input.focus();
    }, 60);
  }
  wrap.querySelector(".lg-chat-btn").addEventListener("click", function () {
    if (box.classList.contains("open")) box.classList.remove("open");
    else openChat();
  });
  wrap.querySelector(".lg-chat-close").addEventListener("click", function () {
    box.classList.remove("open");
  });
  var greet = wrap.querySelector(".lg-greet");
  greet.addEventListener("click", openChat);
  greet.querySelector(".lg-greet-x").addEventListener("click", function (e) {
    e.stopPropagation();
    greet.classList.remove("show");
    try {
      sessionStorage.setItem("lg-greet-closed", "1");
    } catch (err) {}
  });
  setTimeout(function () {
    var closed = false;
    try {
      closed = sessionStorage.getItem("lg-greet-closed") === "1";
    } catch (err) {}
    if (!closed && !box.classList.contains("open")) greet.classList.add("show");
  }, 900);
  if (window.__lgChatOpen) openChat();
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value;
    input.value = "";
    ask(q);
  });
})();
