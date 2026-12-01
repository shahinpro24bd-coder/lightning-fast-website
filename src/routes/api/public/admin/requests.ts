import { createFileRoute } from "@tanstack/react-router";
import { adminSessionUsername, readCookie } from "@/lib/admin-session.server";
import { publicDb } from "@/lib/public-db.server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIST_LIMIT = 300;

/**
 * The admin panel's appointment inbox. Every handler first checks the sign-in
 * cookie, so a visitor who is not the clinic cannot read patient details.
 */
export const Route = createFileRoute("/api/public/admin/requests")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const username = await adminSessionUsername(request);
        if (!username) return Response.json({ error: "Not signed in." }, { status: 401 });

        const { data, error } = await publicDb
          .rpc("admin_list_requests", { p_token: readCookie(request) ?? "" })
          .select("id, name, phone, preferred_date, message, page, created_at, is_read")
          .limit(LIST_LIMIT);

        if (error) {
          console.error("Could not load appointment requests:", error.message);
          return Response.json({ error: "Could not load the requests." }, { status: 502 });
        }
        return Response.json({ requests: data ?? [] });
      },

      /** Mark one request read or unread. */
      PATCH: async ({ request }) => {
        const username = await adminSessionUsername(request);
        if (!username) return Response.json({ error: "Not signed in." }, { status: 401 });

        const body = await request.json().catch(() => null);
        const fields = (body ?? {}) as { id?: unknown; read?: unknown };
        const id = typeof fields.id === "string" ? fields.id : "";
        if (!UUID_RE.test(id)) return Response.json({ error: "Unknown request." }, { status: 400 });
        if (typeof fields.read !== "boolean") {
          return Response.json({ error: "Read state must be true or false." }, { status: 400 });
        }

        const { error } = await publicDb.rpc("admin_mark_request", {
          p_token: readCookie(request) ?? "",
          p_id: id,
          p_read: fields.read,
        });

        if (error) {
          console.error("Could not update appointment request:", error.message);
          return Response.json({ error: "Could not update the request." }, { status: 502 });
        }
        return Response.json({ ok: true });
      },

      /** Delete one request. */
      DELETE: async ({ request }) => {
        const username = await adminSessionUsername(request);
        if (!username) return Response.json({ error: "Not signed in." }, { status: 401 });

        const body = await request.json().catch(() => null);
        const fields = (body ?? {}) as { id?: unknown; read?: unknown };
        const id = typeof fields.id === "string" ? fields.id : "";
        if (!UUID_RE.test(id)) return Response.json({ error: "Unknown request." }, { status: 400 });

        const { error } = await publicDb.rpc("admin_delete_request", {
          p_token: readCookie(request) ?? "",
          p_id: id,
        });

        if (error) {
          console.error("Could not delete appointment request:", error.message);
          return Response.json({ error: "Could not delete the request." }, { status: 502 });
        }
        return Response.json({ ok: true });
      },
    },
  },
});
