import { createFileRoute } from "@tanstack/react-router";
import { adminSessionUsername, readCookie } from "@/lib/admin-session.server";
import { publicDb } from "@/lib/public-db.server";
import { forgetSiteEdits } from "@/lib/site-edits.server";

const MAX_BYTES = 20_000_000;

/**
 * Website edits made in the admin page editor, shared with every visitor.
 * GET ?format=js returns a tiny script that pages load before local-content.js.
 * PUT (signed-in admin only) replaces the saved edits.
 */
export const Route = createFileRoute("/api/public/site-edits")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { data, error } = await publicDb.rpc("get_site_edits");
        const edits = error || !data ? {} : data;
        if (error) console.error("Could not load site edits:", error.message);
        const asJs = new URL(request.url).searchParams.get("format") === "js";
        const body = asJs
          ? `window.__SITE_EDITS__=${JSON.stringify(edits).replace(/</g, "\\u003c")};`
          : JSON.stringify(edits);
        return new Response(body, {
          headers: {
            "Content-Type": asJs ? "application/javascript; charset=utf-8" : "application/json",
            "Cache-Control": "public, max-age=0, s-maxage=5, stale-while-revalidate=60",
          },
        });
      },
      PUT: async ({ request }) => {
        if (!(await adminSessionUsername(request))) {
          return Response.json({ error: "Not signed in." }, { status: 401 });
        }
        const text = await request.text();
        if (text.length > MAX_BYTES) return Response.json({ error: "Too large." }, { status: 413 });
        let data: unknown;
        try {
          data = JSON.parse(text);
        } catch {
          return Response.json({ error: "Send JSON." }, { status: 400 });
        }
        if (!data || typeof data !== "object") return Response.json({ error: "Send JSON." }, { status: 400 });
        const { data: ok, error } = await publicDb.rpc("admin_save_site_edits", {
          p_token: readCookie(request) ?? "",
          p_data: data as never,
        });
        if (error || !ok) {
          console.error("Could not save site edits:", error?.message);
          return Response.json({ error: "Could not save." }, { status: 502 });
        }
        forgetSiteEdits();
        return Response.json({ ok: true });
      },
    },
  },
});
