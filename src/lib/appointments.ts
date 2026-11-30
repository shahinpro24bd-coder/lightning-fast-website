/**
 * Booking requests sent from the website's appointment forms.
 *
 * The rules live here (not inside the route) so the server route and the tests
 * share one definition of what a valid booking looks like.
 */

export type AppointmentInput = {
  name: string;
  phone: string;
  preferredDate: string;
  message: string;
  page: string;
};

export const NAME_MAX = 120;
export const MESSAGE_MAX = 2000;
export const PAGE_MAX = 200;
export const PHONE_MIN = 6;
export const PHONE_MAX = 15;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type AppointmentValidation =
  | { ok: true; value: AppointmentInput }
  | { ok: false; error: string };

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Accepts anything parsed from a request body and returns either clean
 *  booking values or the first reason the booking cannot be saved. */
export function validateAppointment(raw: unknown): AppointmentValidation {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, error: "Send the booking details as JSON." };
  }

  const fields = raw as {
    name?: unknown;
    phone?: unknown;
    date?: unknown;
    message?: unknown;
    page?: unknown;
  };

  const name = text(fields.name);
  if (!name) return { ok: false, error: "Please enter your full name." };
  if (name.length > NAME_MAX) {
    return { ok: false, error: `Name is too long (maximum ${NAME_MAX} characters).` };
  }

  const phone = text(fields.phone).replace(/[^0-9]/g, "");
  if (!phone) return { ok: false, error: "Please enter your phone number." };
  if (phone.length < PHONE_MIN || phone.length > PHONE_MAX) {
    return { ok: false, error: `Phone number must be between ${PHONE_MIN} and ${PHONE_MAX} digits.` };
  }

  const preferredDate = text(fields.date);
  if (preferredDate && !DATE_RE.test(preferredDate)) {
    return { ok: false, error: "Preferred date must be written as YYYY-MM-DD." };
  }

  const message = text(fields.message);
  if (message.length > MESSAGE_MAX) {
    return { ok: false, error: `Message is too long (maximum ${MESSAGE_MAX} characters).` };
  }

  return {
    ok: true,
    value: {
      name,
      phone,
      preferredDate,
      message,
      page: text(fields.page).slice(0, PAGE_MAX),
    },
  };
}
