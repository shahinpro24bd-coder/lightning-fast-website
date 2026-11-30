import { createFileRoute } from "@tanstack/react-router";
import { adminSessionUsername } from "@/lib/admin-session.server";

/**
 * Changes the admin panel's username and password. The caller must already be
 * signed in and must re-enter the current password.
 */
export const Route = createFileRoute("/api/public/admin/account")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signedInAs = await adminSessionUsername(request);
        if (!signedInAs) return Response.json({ error: "Not signed in." }, { status: 401 });

        const body = await request.json().catch(() => null);
        const fields = (body ?? {}) as {
          currentPassword?: unknown;
          username?: unknown;
          newPassword?: unknown;
        };
        const currentPassword = typeof fields.currentPassword === "string" ? fields.currentPassword : "";
        const nextUsername =
          typeof fields.username === "string" ? fields.username.trim().slice(0, 60) : "";
        const nextPassword = typeof fields.newPassword === "string" ? fields.newPassword : "";

        if (!currentPassword) {
          return Response.json({ error: "Current password is required." }, { status: 400 });
        }
        if (nextPassword && nextPassword.length < 6) {
          return Response.json(
            { error: "New password must be at least 6 characters." },
            { status: 400 },
          );
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const check = await supabaseAdmin.rpc("admin_verify", {
          p_username: signedInAs,
          p_password: currentPassword,
        });
        if (check.error) {
          console.error("Account update check failed:", check.error.message);
          return Response.json({ error: "Could not verify the current password." }, { status: 502 });
        }
        if (!check.data) {
          return Response.json({ error: "Current password is wrong." }, { status: 401 });
        }

        const update = await supabaseAdmin.rpc("admin_set_password", {
          p_username: signedInAs,
          p_new_username: nextUsername || signedInAs,
          p_new_password: nextPassword || "",
        });
        if (update.error) {
          console.error("Could not update the admin account:", update.error.message);
          return Response.json({ error: "Could not update the account." }, { status: 502 });
        }

        return Response.json({ ok: true, username: nextUsername || signedInAs });
      },
    },
  },
});
