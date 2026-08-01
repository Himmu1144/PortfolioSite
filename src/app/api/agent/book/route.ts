import {
  CAL_API,
  DEFAULT_TIMEZONE,
  EMAIL_RE,
  authorized,
  calHeaders,
  clean,
  eventTypeId,
  speakTime,
  unauthorized,
} from "@/lib/agent";

/**
 * Books an Intro call. `start` must be one of the ISO instants handed back by
 * `/api/agent/availability` — the agent should never construct a time itself.
 *
 * Failure here is expensive (the caller is waiting), so every branch returns
 * something speakable and the fallback is always "Himanshu will email you".
 */

export async function POST(request: Request) {
  if (!authorized(request)) return unauthorized();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const start = clean(body.start, 40);
  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const company = clean(body.company, 160);
  const notes = clean(body.notes, 2000);
  const timeZone = clean(body.timezone, 64) ?? DEFAULT_TIMEZONE;

  if (!start || !name || !email || !EMAIL_RE.test(email)) {
    return Response.json({
      ok: false,
      say: "I don't think I caught all of that — can you give me your name and email again?",
    });
  }

  const description = [
    company ? `Company: ${company}` : null,
    "Booked by Riley (voice agent) during an inbound call.",
    notes,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const res = await fetch(`${CAL_API}/bookings`, {
      method: "POST",
      headers: calHeaders("2026-02-25"),
      body: JSON.stringify({
        start: new Date(start).toISOString(),
        eventTypeId: eventTypeId(),
        attendee: { name, email, timeZone, language: "en" },
        metadata: { source: "voice-agent", ...(company ? { company } : {}) },
        bookingFieldsResponses: { notes: description },
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("[agent/book] Cal.com rejected:", res.status, detail);

      // The reason matters enormously to the caller. Reporting an email
      // problem as "that slot is taken" sends the agent into a loop offering
      // slots that were never the issue — which is exactly what happened on a
      // live call before this branch existed.
      if (/cannot_receive_mail|cannot receive mail|invalid.*email/i.test(detail)) {
        return Response.json({
          ok: false,
          reason: "bad_email",
          retry: false,
          say: `I don't think ${email} can receive mail — I might have misheard it. Could you spell out the part before the at sign for me?`,
        });
      }

      if (/no_available_users|slot|already booked|not available/i.test(detail)) {
        return Response.json({
          ok: false,
          reason: "slot_taken",
          retry: true,
          say: "That slot just got taken while we were talking — let me get you the next few options.",
        });
      }

      return Response.json({
        ok: false,
        reason: "unknown",
        retry: false,
        say: "I can't lock that in from here, but I've got your details — Himanshu will email you to confirm.",
      });
    }

    const spoken = speakTime(start, timeZone);
    return Response.json({
      ok: true,
      start,
      timeZone,
      say: `Done — you're booked for ${spoken}. The invite is on its way to ${email}.`,
    });
  } catch (err) {
    console.error("[agent/book] request failed:", err);
    return Response.json({
      ok: false,
      say: "I couldn't lock that in just now, but I've got your details — Himanshu will email you to confirm.",
    });
  }
}
