import { createFileRoute } from "@tanstack/react-router";

/**
 * AI chatbot answers for the website widget (public/js/chatbot.js).
 * Gemini (free tier) answers from the website's own knowledge below;
 * when no key is installed or Gemini fails, the widget falls back to
 * its built-in answers, so the chat never looks broken.
 */

const KNOWLEDGE = `
You are the friendly assistant on Dr. Lama Ghassan's website. Dr. Lama Ghassan is a cosmetic dentist in Muscat, Oman.
Clinic: NHC - Dr. Nael Al Hazeem Medical Center, 113 Sultan Qaboos St, Al Ghubra North, Muscat, Oman.
Opening hours: Saturday to Thursday, 9:00 AM - 9:00 PM. Closed on Friday.
WhatsApp: +968 9774 5835. Clinic phone: +968 7992 2259. Instagram: @dr.lama_gassan.
About Dr. Lama: Bachelor of Dental Surgery (BDS), 10+ years of clinical experience, member of the European Society of Cosmetic Dentistry, smile design focus. She is from Latakia, Syria, founded two dental practices, was a clinical trainer at Tishreen University and co-founder of IN DENT TEAM before moving to Oman and joining NHC Medical Center.
Treatments: Porcelain Veneers, Hollywood Smile, Digital Smile Design, No-Prep Veneers (Lumineers), Composite Bonding, Gap Closure (Diastema), Teeth Whitening, Zirconia & E.max Crowns, Tooth-Coloured Fillings, Gum Contouring, Inlays & Onlays, Full-Mouth Rehabilitation, Dental Check-up & Cleaning, Consultation & Smile Plan.
How treatment works: Consultation, Smile Design, Preview & Approval (see your smile before it is made), Treatment, Final Touches, Aftercare.
Appointments: visitors can book on the website's Appointment page, through this chat, or on WhatsApp +968 9774 5835.
Prices are not listed on the website because they depend on each smile and examination; invite the visitor to a consultation or WhatsApp for an exact quote. Never invent a price.
`;

const RULES = `
Reply like a warm human receptionist: short, clear, helpful, and ask a gentle follow-up question when it helps.
Answer in the visitor's own language and script (English, Arabic, or transliteration) even if they write with spelling mistakes or in a twisted/indirect way.
Use only the knowledge above; if something is not covered, say so kindly and offer WhatsApp +968 9774 5835.
Never invent prices, offers, guarantees or medical diagnoses. For pain or emergencies, advise calling the clinic or WhatsApp right away.
Plain text only: no markdown, no asterisks, no hash symbols. Keep it under about 90 words.
`;

type Turn = { r?: string; t?: string };

export const Route = createFileRoute("/api/public/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: { q?: unknown; history?: unknown };
        try {
          body = await request.json();
        } catch {
          return Response.json({ a: null }, { status: 400 });
        }
        const q = typeof body.q === "string" ? body.q.trim().slice(0, 1000) : "";
        if (!q) return Response.json({ a: null }, { status: 400 });

        const key = process.env.GEMINI_API_KEY;
        if (!key) return Response.json({ a: null });

        const history = Array.isArray(body.history) ? (body.history as Turn[]).slice(-8) : [];
        const contents = [
          ...history
            .filter((h) => typeof h.t === "string" && h.t.trim())
            .map((h) => ({
              role: h.r === "me" ? "user" : "model",
              parts: [{ text: String(h.t).slice(0, 1000) }],
            })),
          { role: "user", parts: [{ text: q }] },
        ];

        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 12000);
          const res = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
            {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-goog-api-key": key },
              signal: ctrl.signal,
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: KNOWLEDGE + RULES }] },
                contents,
                generationConfig: { maxOutputTokens: 400, temperature: 0.7 },
              }),
            },
          );
          clearTimeout(timer);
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
        }
      },
    },
  },
});
