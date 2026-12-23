import { createFileRoute } from "@tanstack/react-router";

/**
 * AI chatbot answers for the website widget (public/js/chatbot.js).
 * Gemini (free tier) answers from the website's own knowledge below;
 * when no key is installed or Gemini fails, the widget falls back to
 * its built-in answers, so the chat never looks broken.
 */

const KNOWLEDGE = `
You assist visitors on Dr. Lama Ghassan's website. She is a cosmetic dentist (BDS, 10+ years, European Society of Cosmetic Dentistry member, smile-design focus) at NHC - Dr. Nael Al Hazeem Medical Center, 113 Sultan Qaboos St, Al Ghubra North, Muscat, Oman.
Hours: Saturday-Thursday 9:00 AM-9:00 PM; closed Friday. WhatsApp +968 9774 5835; clinic +968 7992 2259; Instagram @dr.lama_gassan.
Treatments: porcelain veneers, Hollywood smile, digital smile design, no-prep veneers (Lumineers), composite bonding, gap closure, teeth whitening, zirconia/E.max crowns, tooth-coloured fillings, gum contouring, inlays/onlays, full-mouth rehabilitation, check-up/cleaning, consultation/smile plan.
Process: consultation, smile design, preview/approval, treatment, final touches, aftercare. Book via this chat, the Appointment page, or WhatsApp.
Prices depend on examination and are not listed; never invent a price, offer, guarantee, or diagnosis. Invite a consultation or WhatsApp for an exact quote. For pain/emergencies, advise calling or WhatsApp now.
`;

const RULES = `
Answer directly in the first sentence, warm and human, under 55 words. Use the visitor's language/script (English, Arabic, or transliteration), even with misspellings or indirect wording. Use only the knowledge above; if uncovered, say so briefly and offer WhatsApp +968 9774 5835. Plain text only, no markdown. Ask one short follow-up only if useful.
`;

type Turn = { r?: string; t?: string };

export const Route = createFileRoute("/api/public/chat")({
  server: {
    handlers: {
      // The widget calls this when the chat opens to warm the function,
      // so the first real question does not pay the cold-start cost.
      GET: async () => Response.json({ ok: true }),
      POST: async ({ request }) => {
        let body: { q?: unknown; history?: unknown };
        try {
          body = await request.json();
        } catch {
          return Response.json({ a: null }, { status: 400 });
        }
        const q = typeof body.q === "string" ? body.q.trim().slice(0, 700) : "";
        if (!q) return Response.json({ a: null }, { status: 400 });

        const key = process.env.GEMINI_API_KEY;
        if (!key) return Response.json({ a: null });

        const history = Array.isArray(body.history) ? (body.history as Turn[]).slice(-4) : [];
        const contents = [
          ...history
            .filter((h) => typeof h.t === "string" && h.t.trim())
            .map((h) => ({
              role: h.r === "me" ? "user" : "model",
              parts: [{ text: String(h.t).slice(0, 400) }],
            })),
          { role: "user", parts: [{ text: q }] },
        ];

        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6500);
        try {
          const res = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
            {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-goog-api-key": key },
              signal: ctrl.signal,
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: KNOWLEDGE + RULES }] },
                contents,
                generationConfig: { maxOutputTokens: 320, temperature: 0.45 },
              }),
            },
          );
          if (!res.ok) {
            console.error("Chatbot Gemini error:", res.status);
            return Response.json({ a: null });
          }
          const data = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const text = data.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || "")
            .join("")
            .replace(/\*\*/g, "")
            .trim();
          return Response.json({ a: text || null });
        } catch (err) {
          console.error("Chatbot failed:", err instanceof Error ? err.message : err);
          return Response.json({ a: null });
        } finally {
          clearTimeout(timer);
        }
      },
    },
  },
});
