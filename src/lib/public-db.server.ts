/**
 * Database client that needs only the public (publishable) key, which ships in
 * the repo's .env. Every privileged action goes through security-definer
 * functions that check the admin session token themselves, so the site works
 * on any host (Vercel included) without extra secret keys.
 */
import { createClient } from "@supabase/supabase-js";

const url =
  (typeof process !== "undefined" && process.env?.["SUPABASE_URL"]) ||
  (import.meta.env["VITE_SUPABASE_URL"] as string);
const key =
  (typeof process !== "undefined" && process.env?.["SUPABASE_PUBLISHABLE_KEY"]) ||
  (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string);

export const publicDb = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    // A dead/slow database must fail fast with a clear error instead of
    // leaving the admin login and Save spinning until the host times out.
    fetch: (input, init) =>
      fetch(input, { ...init, signal: AbortSignal.timeout(12_000) }),
  },
});
