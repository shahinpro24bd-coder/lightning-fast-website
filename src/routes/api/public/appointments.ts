import { createFileRoute } from "@tanstack/react-router";
import { validateAppointment } from "@/lib/appointments";

/**
 * Where the website's appointment forms send a booking. The request stays on
 * this site: the booking is stored and the patient sees the confirmation here.
 */
export const Route = createFileRoute("/api/public/appointments")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Send the booking details as JSON." }, { status: 400 });
        }

        const booking = validateAppointment(body);
        if (!booking.ok) {
          return Response.json({ error: booking.error }, { status: 400 });
        }

        const { publicDb } = await import("@/lib/public-db.server");
        const { data, error } = await publicDb.rpc("submit_appointment", {
          p_name: booking.value.name,
          p_phone: booking.value.phone,
          p_date: booking.value.preferredDate || "",
          p_message: booking.value.message || "",
          p_page: booking.value.page || "",
        });

        if (error || !data) {
          console.error("Booking could not be saved:", error?.message);
          return Response.json(
            { error: "Your booking could not be saved. Please try again or call the clinic." },
            { status: 502 },
          );
        }

        return Response.json({ ok: true, id: data }, { status: 201 });
      },
    },
  },
});
