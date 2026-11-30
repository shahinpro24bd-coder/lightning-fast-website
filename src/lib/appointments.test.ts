import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateAppointment } from "./appointments";

describe("appointment bookings are taken on the website", () => {
  it("accepts a normal booking and keeps the digits of the phone number", () => {
    const result = validateAppointment({
      name: "  Ayaan H. ",
      phone: "+968 9774 5835",
      date: "2026-12-05",
      message: "Veneers question",
      page: "/appoinment.html",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.name).toBe("Ayaan H.");
      expect(result.value.phone).toBe("96897745835");
      expect(result.value.preferredDate).toBe("2026-12-05");
      expect(result.value.message).toBe("Veneers question");
    }
  });

  it("asks for the name when it is missing or blank", () => {
    expect(validateAppointment({ name: "   ", phone: "97745835" })).toEqual({
      ok: false,
      error: "Please enter your full name.",
    });
  });

  it("asks for a phone number and refuses one that is not 6-15 digits", () => {
    expect(validateAppointment({ name: "Aya", phone: "" })).toEqual({
      ok: false,
      error: "Please enter your phone number.",
    });
    // Letters are stripped, so a phone made of them is treated as missing.
    expect(validateAppointment({ name: "Aya", phone: "abc" })).toEqual({
      ok: false,
      error: "Please enter your phone number.",
    });
    expect(validateAppointment({ name: "Aya", phone: "12345" })).toEqual({
      ok: false,
      error: "Phone number must be between 6 and 15 digits.",
    });
    expect(validateAppointment({ name: "Aya", phone: "1234567890123456" })).toEqual({
      ok: false,
      error: "Phone number must be between 6 and 15 digits.",
    });
  });

  it("refuses a date that is not written as YYYY-MM-DD", () => {
    const result = validateAppointment({ name: "Aya", phone: "97745835", date: "05/12/2026" });
    expect(result).toEqual({ ok: false, error: "Preferred date must be written as YYYY-MM-DD." });
  });

  it("refuses a message over 2000 characters and a body that is not an object", () => {
    expect(
      validateAppointment({ name: "Aya", phone: "97745835", message: "x".repeat(2001) }),
    ).toEqual({ ok: false, error: "Message is too long (maximum 2000 characters)." });
    expect(validateAppointment("not json")).toEqual({
      ok: false,
      error: "Send the booking details as JSON.",
    });
  });
});

describe("the appointment page books on the site itself", () => {
  const page = readFileSync(resolve("src/site/appoinment.html"), "utf8");
  const script = readFileSync(resolve("public/js/booking-form.js"), "utf8");
  // Only the page body counts: the footer keeps WhatsApp as a contact channel.
  const body = page.slice(page.indexOf("<main>"), page.indexOf("</main>"));

  it("has a booking form that sends to the website's own endpoint", () => {
    expect(page).toContain('<form id="appo13"');
    expect(page).toContain('id="appo19"');
    expect(script).toContain('"/api/public/appointments"');
    expect(page).toContain("js/booking-form.js");
  });

  it("sends nobody to WhatsApp from the booking part of the page", () => {
    expect(body).not.toContain("wa.me");
    expect(body).not.toContain("api.whatsapp.com");
    expect(body).not.toContain("whatsapp");
  });
});
