<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Keep the home About presentation in `public/about-luxe.css` with its existing markup and reveal hooks; this isolates visual redesigns from editable content and translations.
- Keep the About page sections under the `au-` prefix in `public/about-page.css` and `public/js/about-page.js`, with the shared `pg-hero` header (split layout: copy left, background-free doctor cut-out `/img/hero-dr-lama-cutout.webp` over a gold ring right, styled only in `public/page-hero.css`; no drop-shadow on the masked cut-out, it shows a box edge); reveal states apply only under `.au-js` so content stays visible without JS.
- Appointment bookings are taken on the website itself: the forms in `src/site` post to `/api/public/appointments` and the patient reads the confirmation on the same page, and the admin inbox reads them through `/api/public/admin/*` behind a server-checked session — a booking never opens WhatsApp or another app.
- Keep public/img photos compressed (webp ~q74, service/reel cards ≤1200px wide, portraits ≤1100px) and keep the same file paths so markup and content keys stay valid; why: large originals made sections load late.
- speed.js prefetches nav pages (and their first images) on every page, home included; why: page switches must feel instant.
- public/hero-fast.css loads last on every page and removes slow hero reveals; why: the first screen must appear at once.
- Treatment card photos (public/img/service-*.webp, 800x600) render as real CSS backgrounds, never data-lazy-bg; why: lazy loading made the treatment section appear late.
- public/hero-fast.css caps every [data-reveal]/[data-au] transition at .35s with no delay; why: sections must not wait on slow fades.
- Admin edits (texts, photos, contact, services, FAQs) live in the `site_edits` row and load via `/api/public/site-edits?format=js`; all admin/booking DB access uses the publishable key plus token-checking security-definer RPCs (`src/lib/public-db.server.ts`); why: the site is hosted on Vercel, where no service-role key exists.
- Saved admin edits are merged into the HTML server-side in render.server.ts (via src/lib/site-edits.server.ts) and HTML caches only seconds; why: client-side patching flashed old text/photos.
- In the page editor, new photos stay pending until "Save changes"; "Discard" drops only unsaved changes; why: nothing may go live without Save.
