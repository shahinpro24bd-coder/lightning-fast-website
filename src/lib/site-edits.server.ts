import { publicDb } from "./public-db.server";

type Edits = Record<string, unknown>;
let cached: { at: number; edits: Edits; hash: string } | null = null;
const TTL_MS = 3000;

function hashOf(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36) + text.length.toString(36);
}

/** Saved admin edits, briefly memoised; `fresh` skips the memo (edit mode). */
export async function loadSiteEdits(fresh = false): Promise<{ edits: Edits; hash: string }> {
  if (!fresh && cached && Date.now() - cached.at < TTL_MS) return cached;
  const { data, error } = await publicDb.rpc("get_site_edits");
  if (error) console.error("Could not load site edits:", error.message);
  const edits = (error || !data || typeof data !== "object" ? {} : data) as Edits;
  cached = { at: Date.now(), edits, hash: hashOf(JSON.stringify(edits)) };
  return cached;
}

export function forgetSiteEdits() {
  cached = null;
}

/** Text and photo edits for one language, ready to render into the HTML. */
export function contentEdits(edits: Edits, lang: string) {
  const c = edits["site_local_content_v2"] as
    | { langs?: Record<string, Record<string, string>>; images?: Record<string, string> }
    | undefined;
  return { texts: c?.langs?.[lang] ?? {}, images: c?.images ?? {} };
}
