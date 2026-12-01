/**
 * Admin edits are kept in the website database so every visitor (and every
 * device the admin signs in from) sees them. The admin panel mirrors them into
 * localStorage so the existing editor code can keep reading them synchronously.
 */
const SHARED_KEYS = [
  "site_local_content_v2",
  "site_admin_contact_v2",
  "site_admin_services_v2",
  "site_admin_faqs_v2",
];

let shared: Record<string, unknown> = {};

/** Loads the saved edits from the server into localStorage. Call before rendering the panel. */
export async function primeSharedEdits(): Promise<void> {
  try {
    const res = await fetch(`/api/public/site-edits?t=${Date.now()}`, { cache: "no-store" });
    shared = res.ok ? ((await res.json()) as Record<string, unknown>) : {};
  } catch {
    shared = {};
  }
  for (const key of SHARED_KEYS) {
    if (key in shared) window.localStorage.setItem(key, JSON.stringify(shared[key]));
    else window.localStorage.removeItem(key);
  }
}

/** Saves one value for everyone. Resolves false when the server refused it. */
export async function pushSharedEdit(key: string, value: unknown): Promise<boolean> {
  if (!SHARED_KEYS.includes(key)) return true;
  const next = { ...shared };
  if (value === undefined) delete next[key];
  else next[key] = value;
  try {
    const res = await fetch("/api/public/site-edits", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!res.ok) return false;
    shared = next;
    return true;
  } catch {
    return false;
  }
}
