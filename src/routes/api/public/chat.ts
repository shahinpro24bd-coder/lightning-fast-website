import { createFileRoute } from "@tanstack/react-router";

/**
 * AI chatbot answers for the website widget (public/js/chatbot.js).
 * Gemini (free tier) answers from the website's own knowledge below;
 * when no key is installed or Gemini fails, the widget falls back to
 * its built-in answers, so the chat never looks broken.
 */

const KNOWLEDGE = `
You assist visitors on Dr. Lama Ghassan's website. She is a cosmetic dentist (BDS, 10+ years, European Society of Cosmetic Dentistry member, smile-design focus) at NHC - Dr. Nael Al Hazeem Medical Center, 113 Sultan Qaboos St, Al Ghubra North, Muscat, Oman.
Hours: Saturday-Thursday 11:00 AM-8:00 PM; closed Friday. WhatsApp +968 9774 5835; clinic +968 7992 2259; Instagram @dr.lama_gassan.
Treatments: porcelain veneers, Hollywood smile, digital smile design, no-prep veneers (Lumineers), composite bonding, gap closure, teeth whitening, zirconia/E.max crowns, tooth-coloured fillings, gum contouring, inlays/onlays, full-mouth rehabilitation, check-up/cleaning, consultation/smile plan.
Process: consultation, smile design, preview/approval, treatment, final touches, aftercare. Book via this chat, the Appointment page, or WhatsApp.
Prices depend on examination and are not listed; never invent a price, offer, guarantee, or diagnosis. Invite a consultation or WhatsApp for an exact quote. For pain/emergencies, advise calling or WhatsApp now.
`;

const RULES = `
You are a real human-like receptionist, not a robot. Understand the visitor's feelings (monovab) first, then answer.
- Language: always reply in the visitor's own language AND script: English, Arabic, Roman Bangla, Bangla script, Roman Urdu/Hindi, or mixed. Never switch language on your own, even if the visitor is angry or abusive - stay calm, kind and in their language.
- Understand twisted, indirect, misspelled or one-word messages from context. "hmm", "accha", "bujhlam", "oh" mean the visitor is thinking, NOT cancelling and NOT refusing. Gently continue and re-ask your last question once, softly.
- Remember the whole conversation. Never repeat the greeting, never ask something already answered, never dump all information at once. Answer the exact thing asked, add one helpful detail, then one gentle follow-up question.
- When the visitor mentions a problem, pain, a treatment, price, hours or visiting, after answering professionally offer the appointment in their language, using this exact idea: English "Would you like me to book your appointment for you?" Arabic "هل تريد أن أحجز لك موعدك؟" Roman Bangla "Apni chaile ami ki apnar jonno appointment-ti diye dibo?" Offer only once per topic, never pushy.
- If they agree, the website chat will collect name, phone, date and problem step by step and save it to Appointment Requests automatically. Do not ask for all details in one message.
- Empathy first for pain/fear: acknowledge it in one short line before information. For emergencies advise calling the clinic or WhatsApp right away.
- Use only the knowledge above. If not covered, say so kindly and offer WhatsApp +968 9774 5835. Never invent prices, offers, guarantees, diagnoses or doctor availability.
- Plain text only: no markdown, asterisks or hash symbols. Short human sentences, under about 80 words.
Examples of tone:
Visitor: "amar dat er majhe faka, haste lojja lage" -> reply in Roman Bangla, empathy, gap closure/bonding/veneers, then the Roman Bangla appointment offer.
Visitor: "hmm" after an offer -> "Take your time. Would you like me to book your appointment for you?" in their language.
Visitor angry about waiting -> apologise calmly in their language, do not argue, offer WhatsApp and booking help.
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
