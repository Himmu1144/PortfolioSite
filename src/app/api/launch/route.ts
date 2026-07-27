import { inquiryEmail } from "@/content";

/**
 * Enquiry endpoint for the launch console (section 3).
 *
 * Sends through Brevo's transactional API. The `from` address must be on the
 * domain authenticated in Brevo — you can't send *as* the visitor — so the
 * visitor's address goes in `replyTo` instead, which makes hitting Reply in the
 * inbox go straight back to them.
 */

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

/**
 * Sending from a different address on the same authenticated domain avoids the
 * self-addressed from/to pattern some providers treat as suspicious. No mailbox
 * is needed for it — replies go to the visitor via `replyTo`.
 */
const SENDER_EMAIL = "noreply@thesoloshipper.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX = { name: 120, email: 200, brief: 4000, offer: 120 };

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(request: Request) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.error("[launch] BREVO_API_KEY is not set — enquiry not sent");
    return Response.json(
      { error: "Email is not configured on the server." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const { name, email, brief, offer } = (body ?? {}) as Record<string, unknown>;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof brief !== "string" ||
    !name.trim() ||
    !brief.trim() ||
    !EMAIL_RE.test(email)
  ) {
    return Response.json({ error: "Please check your details." }, { status: 400 });
  }

  const clean = {
    name: name.trim().slice(0, MAX.name),
    email: email.trim().slice(0, MAX.email),
    brief: brief.trim().slice(0, MAX.brief),
    offer:
      typeof offer === "string" && offer.trim()
        ? offer.trim().slice(0, MAX.offer)
        : null,
  };

  const subject = clean.offer
    ? `New enquiry: ${clean.offer}`
    : "New enquiry from thesoloshipper.com";

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6">
      <h2 style="margin:0 0 4px">${escapeHtml(clean.offer ?? "New enquiry")}</h2>
      <p style="margin:0 0 20px;color:#666">via the launch console</p>
      <p><strong>Name:</strong> ${escapeHtml(clean.name)}<br/>
         <strong>Email:</strong> <a href="mailto:${escapeHtml(clean.email)}">${escapeHtml(clean.email)}</a></p>
      <p><strong>Brief:</strong></p>
      <p style="white-space:pre-wrap;padding:12px 14px;background:#f5f4fa;border-radius:8px">${escapeHtml(clean.brief)}</p>
      <p style="color:#888;font-size:13px">Reply to this email to answer ${escapeHtml(clean.name)} directly.</p>
    </div>`;

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "The Solo Shipper", email: SENDER_EMAIL },
        to: [{ email: inquiryEmail, name: "Himanshu" }],
        replyTo: { email: clean.email, name: clean.name },
        subject,
        htmlContent: html,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("[launch] Brevo rejected the send:", res.status, detail);
      return Response.json({ error: "Could not send right now." }, { status: 502 });
    }

    return Response.json({ ok: true });
  } catch (err) {
    console.error("[launch] Brevo request failed:", err);
    return Response.json({ error: "Could not send right now." }, { status: 502 });
  }
}
