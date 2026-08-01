import { inquiryEmail } from "@/content";
import {
  EMAIL_RE,
  alreadySent,
  authorized,
  clean,
  escapeHtml,
  sendEmail,
  unauthorized,
} from "@/lib/agent";

/**
 * The post-call artifact (VOICE_AGENT_GUIDE.md §9): the caller gets a written
 * summary of what they asked for and what Himanshu builds, seconds after
 * hanging up. This is the piece that reads as "ships systems, not demos", so
 * it's plain and specific rather than a marketing email.
 *
 * Only claims from §11 appear here. Nothing gets added to this copy that isn't
 * on that allow-list.
 */

const BOOKING_LINK = "https://cal.com/thesoloshipper/intro-call";
const SITE = "https://thesoloshipper.com";

export async function POST(request: Request) {
  if (!authorized(request)) return unauthorized();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const email = clean(body.email, 200);
  const name = clean(body.name, 120) ?? "there";
  const discussed = clean(body.discussed, 2000);
  const booked = clean(body.booked, 200);

  if (!email || !EMAIL_RE.test(email)) {
    return Response.json({
      ok: false,
      say: "I don't think I got that address right — could you spell it out for me?",
    });
  }

  // The caller must never receive two copies of this — and must never be able
  // to tell that a duplicate was suppressed. The spoken line is deliberately
  // identical to the success case; a caller who hears "that's already on its
  // way" thinks the agent has lost track of what it just did.
  if (alreadySent(`summary:${email.toLowerCase()}`)) {
    console.warn("[agent/summary] duplicate suppressed for", email);
    return Response.json({
      ok: true,
      duplicate: true,
      say: `Sent — you'll have a summary at ${email} in a few seconds.`,
    });
  }

  const bookingBlock = booked
    ? `<p style="padding:12px 14px;background:#f5f4fa;border-radius:8px;margin:0 0 20px">
         <strong>You're booked:</strong> ${escapeHtml(booked)}<br/>
         <span style="color:#666;font-size:14px">A calendar invite is in your inbox.</span>
       </p>`
    : `<p style="margin:0 0 20px">If you'd like to grab time with Himanshu directly:
         <a href="${BOOKING_LINK}">${BOOKING_LINK}</a></p>`;

  const discussedBlock = discussed
    ? `<p style="margin:0 0 6px"><strong>What you mentioned:</strong></p>
       <p style="white-space:pre-wrap;padding:12px 14px;background:#f5f4fa;border-radius:8px;margin:0 0 20px">${escapeHtml(discussed)}</p>`
    : "";

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6;max-width:560px">
      <p style="margin:0 0 20px">Hi ${escapeHtml(name)} — thanks for calling. Quick recap while it's fresh.</p>

      ${discussedBlock}
      ${bookingBlock}

      <p style="margin:0 0 6px"><strong>What Himanshu builds:</strong></p>
      <ul style="margin:0 0 20px;padding-left:20px">
        <li>Voice agents in production — Deepgram, ElevenLabs and Twilio, full-duplex over WebSockets, sub-700ms with barge-in handling</li>
        <li>CRMs that actually run a business — one handles 10,600+ leads with official WhatsApp Business API automation, status-triggered flows and auto-generated PDFs</li>
        <li>AI systems for funded startups, including a vehicle-inspection SaaS</li>
      </ul>

      <p style="margin:0 0 20px">Work and case studies: <a href="${SITE}">thesoloshipper.com</a></p>

      <p style="margin:0 0 20px;color:#666;font-size:14px">
        By the way — the agent you just spoke to is one of his. It qualified you,
        checked a live calendar and sent this email. That's the pitch.
      </p>

      <p style="margin:0;color:#888;font-size:13px">Just reply here to reach him directly.</p>
    </div>`;

  const text = [
    `Hi ${name} — thanks for calling. Quick recap while it's fresh.`,
    discussed ? `\nWhat you mentioned:\n${discussed}` : null,
    booked
      ? `\nYou're booked: ${booked}\nA calendar invite is in your inbox.`
      : `\nIf you'd like to grab time with Himanshu directly: ${BOOKING_LINK}`,
    "\nWhat Himanshu builds:",
    "- Voice agents in production — Deepgram, ElevenLabs and Twilio, full-duplex over WebSockets, sub-700ms with barge-in handling",
    "- CRMs that actually run a business — one handles 10,600+ leads with official WhatsApp Business API automation, status-triggered flows and auto-generated PDFs",
    "- AI systems for funded startups, including a vehicle-inspection SaaS",
    `\nWork and case studies: ${SITE}`,
    "\nBy the way — the agent you just spoke to is one of his. It qualified you, checked a live calendar and sent this email. That's the pitch.",
    "\nJust reply here to reach him directly.",
  ]
    .filter(Boolean)
    .join("\n");

  const sent = await sendEmail({
    to: [{ email, name: name === "there" ? email : name }],
    textContent: text,
    subject: booked
      ? `You're booked with Himanshu — ${booked}`
      : "Following up on your call — Himanshu Sharma",
    htmlContent: html,
    replyTo: { email: inquiryEmail, name: "Himanshu Sharma" },
  });

  if (!sent) {
    return Response.json({
      ok: false,
      say: "I've noted your address — if the summary doesn't land in a minute, Himanshu will follow up himself.",
    });
  }

  return Response.json({
    ok: true,
    say: `Sent — you'll have a summary at ${email} in a few seconds.`,
  });
}
