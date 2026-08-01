/**
 * Shared helpers for the voice-agent endpoints under `/api/agent/*`.
 *
 * These are called by Riley (the phone agent) mid-call, which shapes every
 * decision here:
 *
 * - Nothing may ever surface a raw error. A caller is on the line, so every
 *   failure returns a `say` string the agent can read out instead. See
 *   VOICE_AGENT_GUIDE.md §10.
 * - Times go out pre-formatted for speech. The agent must never do timezone
 *   arithmetic itself — that failure is silent and books people 9.5 hours off.
 * - Endpoints are secret-gated, since they can write to a real calendar.
 */

export const CAL_API = "https://api.cal.com/v2";
export const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

/** Matches the launch endpoint — no mailbox needed, replies route via replyTo. */
export const SENDER_EMAIL = "noreply@thesoloshipper.com";
export const SENDER_NAME = "The Solo Shipper";

/** Callers are US-first; anything else has to be stated explicitly. */
export const DEFAULT_TIMEZONE = "America/New_York";

export const eventTypeId = () =>
  Number(process.env.CAL_EVENT_TYPE_ID ?? "6523788");

/**
 * Shared-secret gate. These routes book real meetings and send real email, so
 * they can't sit open on a public domain.
 */
export function authorized(request: Request) {
  const expected = process.env.AGENT_SHARED_SECRET;
  if (!expected) return false;
  return request.headers.get("x-agent-secret") === expected;
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized." }, { status: 401 });
}

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Trims and caps a free-text field coming off a live transcript. */
export function clean(value: unknown, max = 200): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Renders an instant as something a person would actually say out loud:
 * "Tuesday, August 4th at 10 AM Eastern".
 *
 * Deliberately drops ":00" and collapses "Eastern Daylight Time" to "Eastern",
 * because the agent reads this verbatim and the long form sounds robotic. The
 * zone is always spoken — a bare "10 AM" to a caller in another timezone is the
 * single easiest way to get a booking wrong.
 */
export function describeSlot(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "long",
  }).formatToParts(new Date(iso));

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const dayNum = Number(get("day"));
  const minute = get("minute");

  return {
    /** "Monday the 3rd" — how someone refers to a day out loud. */
    day: `${get("weekday")} the ${dayNum}${ordinal(dayNum)}`,
    /** "10 AM" — the ":00" is dropped, it sounds mechanical spoken. */
    time:
      minute === "00"
        ? `${get("hour")} ${get("dayPeriod")}`
        : `${get("hour")}:${minute} ${get("dayPeriod")}`,
    /** "Eastern", not "Eastern Daylight Time". */
    zone: get("timeZoneName")
      .replace(/\s*(Daylight|Standard)\s*/, " ")
      .replace(/\s*Time$/, "")
      .trim(),
  };
}

/** Full single-slot phrasing, for confirming a booking back to the caller. */
export function speakTime(iso: string, timeZone: string): string {
  const { day, time, zone } = describeSlot(iso, timeZone);
  return `${day} at ${time} ${zone}`;
}

/**
 * Groups slots by day so the agent offers options the way a person would —
 * "Monday the 3rd at 10 AM, 1 PM or 4 PM Eastern, or Tuesday the 4th at 10 AM"
 * — instead of restating the date before every single time.
 */
export function speakSlots(slots: string[], timeZone: string): string {
  const days: { day: string; times: string[]; zone: string }[] = [];

  for (const iso of slots) {
    const { day, time, zone } = describeSlot(iso, timeZone);
    const existing = days.find((d) => d.day === day);
    if (existing) existing.times.push(time);
    else days.push({ day, times: [time], zone });
  }

  // Day groups always take a comma before the final "or" — without it the two
  // levels of "or" run together and the sentence stops being parseable by ear.
  return days
    .map(
      ({ day, times, zone }, i) =>
        // Name the timezone once, on the first group — repeating it grates.
        `${day} at ${speakList(times)}${i === 0 ? ` ${zone}` : ""}`,
    )
    .join(", or ");
}

function ordinal(n: number) {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ["th", "st", "nd", "rd"][n % 10] ?? "th";
}

/** Joins spoken options the way a person would: "A", "A or B", "A, B, or C". */
export function speakList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} or ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, or ${items[items.length - 1]}`;
}

export function calHeaders(version: string) {
  return {
    Authorization: `Bearer ${process.env.CAL_API_KEY}`,
    "cal-api-version": version,
    "Content-Type": "application/json",
  };
}

/**
 * Suppresses repeat sends for the same key inside a short window.
 *
 * A live agent can decide to call the same tool several times in a row — during
 * testing one call produced five identical summary emails in seconds. Prompt
 * rules are advisory; a prospect receiving five copies is not recoverable, so
 * the endpoint refuses instead of relying on the model behaving.
 *
 * Module scope, so it lives as long as the warm serverless instance. That is
 * exactly the window that matters: duplicates arrive seconds apart and land on
 * the same instance. A cold start losing the record only risks one extra send.
 */
const recentSends = new Map<string, number>();
const DEDUPE_WINDOW_MS = 5 * 60 * 1000;

export function alreadySent(key: string): boolean {
  const now = Date.now();
  for (const [k, at] of recentSends) {
    if (now - at > DEDUPE_WINDOW_MS) recentSends.delete(k);
  }
  const seen = recentSends.get(key);
  if (seen && now - seen < DEDUPE_WINDOW_MS) return true;
  recentSends.set(key, now);
  return false;
}

/**
 * Fire-and-report email send. Callers decide whether a failure matters — for
 * the lead notification it must never break the call, so the result is logged
 * and swallowed upstream.
 */
export async function sendEmail(payload: {
  to: { email: string; name?: string }[];
  subject: string;
  htmlContent: string;
  /** Always send one. HTML-only mail is a spam-filter deduction. */
  textContent: string;
  replyTo?: { email: string; name?: string };
}): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.error("[agent] BREVO_API_KEY is not set — email not sent");
    return false;
  }

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: SENDER_NAME, email: SENDER_EMAIL },
        ...payload,
      }),
    });

    if (!res.ok) {
      console.error("[agent] Brevo rejected the send:", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("[agent] Brevo request failed:", err);
    return false;
  }
}
