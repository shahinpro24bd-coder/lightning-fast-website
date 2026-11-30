import { createFileRoute } from "@tanstack/react-router";
import {
  ADMIN_COOKIE,
  adminSessionUsername,
  endAdminSession,
  isHttps,
  readCookie,
  sessionCookie,
  startAdminSession,
} from "@/lib/admin-session.server";

const SESSION_MAX_AGE = 12 * 3600;

/**
 * Admin panel sign-in. The password is checked here, on the server, against the
 * stored hash; the browser only ever receives an httpOnly session cookie.
 */
export const Route = createFileRoute("/api/public/admin/session")({
  server: {
    handlers: {
      /** Who is signed in right now (used when the panel opens). */
      GET: async ({ request }) => {
        const username = await adminSessionUsername(request);
        if (!username) return Response.json({ error: "Not signed in." }, { status: 401 });
        return Response.json({ username });
      },

      /** Sign in: verify the credentials, then hand out a session cookie. */
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Send the sign-in details as JSON." }, { status: 400 });
        }

        const fields = (body ?? {}) as { username?: unknown; password?: unknown };
        const username = typeof fields.username === "string" ? fields.username.trim() : "";
        const password = typeof fields.password === "string" ? fields.password : "";

        if (!username || !password) {
          return Response.json({ error: "Username and password are required." }, { status: 400 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.rpc("admin_verify", {
          p_username: username,
          p_password: password,
        });

        if (error) {
          console.error("Admin sign-in check failed:", error.message);
          return Response.json({ error: "Sign in failed. Please try again." }, { status: 502 });
        }
        if (!data) {
          return Response.json({ error: "Wrong username or password." }, { status: 401 });
        }

        const token = await startAdminSession(username);
        return Response.json(
          { ok: true, username },
          {
            status: 200,
            headers: {
              "set-cookie": sessionCookie(token, SESSION_MAX_AGE, isHttps(request)),
            },
          },
        );
      },

      /** Sign out: drop the stored session and the cookie. */
      DELETE: async ({ request }) => {
        const token = readCookie(request);
        if (token) await endAdminSession(token);
        return Response.json(
          { ok: true },
          {
            headers: {
              "set-cookie": sessionCookie("", 0, isHttps(request)),
            },
          },
        );
      },
    },
  },
});

export { ADMIN_COOKIE };
