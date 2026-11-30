/**
 * Appointment forms (appointment page and contact page).
 *
 * A booking stays on this website: the form posts to /api/public/appointments,
 * the request is stored, and the patient reads the confirmation on the same
 * page. Nothing here opens WhatsApp or any other app.
 */
(function () {
  var form = document.getElementById("appo13");
  var notice = document.getElementById("appo11");
  var noticeText = document.getElementById("appo18");
  var noticeIcon = notice ? notice.querySelector("i") : null;
  var booked = document.getElementById("appo19");
  var bookedText = document.getElementById("appo20");
  var dateField = document.getElementById("appo16");

  function arabic() {
    return window.__SITE_LANG__ === "ar";
  }

  function show(message, type) {
    if (!notice || !noticeText) return;
    noticeText.textContent = message;
    notice.className = "appo11 " + type + " show";
    if (noticeIcon) {
      noticeIcon.className =
        type === "error" ? "fas fa-exclamation-circle" : "fas fa-check-circle";
    }
    setTimeout(function () {
      notice.classList.remove("show");
    }, 4000);
  }

  // A day that has already passed cannot be picked.
  if (dateField) {
    dateField.min = new Date().toISOString().split("T")[0];
  }

  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var name = document.getElementById("appo14").value.trim();
    var phone = document.getElementById("appo15").value.trim();
    var message = document.getElementById("appo17").value.trim();

    if (!name) {
      show(arabic() ? "يرجى إدخال اسمك الكامل" : "Please enter your full name", "error");
      document.getElementById("appo14").focus();
      return;
    }
    if (!phone) {
      show(arabic() ? "يرجى إدخال رقم هاتفك" : "Please enter your phone number", "error");
      document.getElementById("appo15").focus();
      return;
    }

    var button = form.querySelector("button[type=submit]");
    var label = button ? button.innerHTML : "";
    if (button) {
      button.disabled = true;
      button.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> ' +
        (arabic() ? "جارٍ الإرسال…" : "Sending…");
    }

    function restoreButton() {
      if (!button) return;
      button.disabled = false;
      button.innerHTML = label;
    }

    fetch("/api/public/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name,
        phone: phone,
        date: dateField ? dateField.value : "",
        message: message,
        page: location.pathname,
      }),
    })
      .then(function (res) {
        return res.json().then(
          function (data) {
            return { ok: res.ok, data: data };
          },
          function () {
            return { ok: false, data: {} };
          },
        );
      })
      .then(function (out) {
        restoreButton();
        if (!out.ok) {
          show(
            out.data && out.data.error
              ? out.data.error
              : arabic()
                ? "تعذر حفظ طلبك. حاول مرة أخرى أو اتصل بالعيادة."
                : "Your booking could not be saved. Please try again or call the clinic.",
            "error",
          );
          return;
        }
        form.reset();
        if (booked) {
          if (bookedText) {
            bookedText.textContent = arabic()
              ? "شكراً لك. سنعاود الاتصال بك على الرقم الذي أعطيته لنا لتأكيد وقت الموعد."
              : "Thank you. We will call you on the number you gave us to confirm your appointment time.";
          }
          booked.hidden = false;
          booked.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          show(
            arabic() ? "تم إرسال طلب الموعد." : "Your appointment request has been sent.",
            "success",
          );
        }
      })
      .catch(function () {
        restoreButton();
        show(
          arabic()
            ? "تعذر الإرسال. تحقق من اتصالك بالإنترنت أو اتصل بالعيادة."
            : "Could not send your request. Check your internet connection or call the clinic.",
          "error",
        );
      });
  });
})();
