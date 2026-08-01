import {
  CAL_API,
  DEFAULT_TIMEZONE,
  authorized,
  calHeaders,
  clean,
  eventTypeId,
  speakSlots,
  speakTime,
  unauthorized,
} from "@/lib/agent";

/**
 * Returns the next few open Intro-call slots, already phrased for speech.
 *
 * Cal.com hands back raw UTC instants. Converting those to the caller's clock
 * is done here rather than in the agent's head — see VOICE_AGENT_GUIDE.md §2 on
 * the timezone layers, and §10 on never surfacing an error mid-call.
 */

const LOOKAHEAD_DAYS = 14;
/** Three options is about the limit of what someone can hold in their head. */
const MAX_SLOTS = 3;
const MAX_DAYS = 2;
const MAX_PER_DAY = 2;

export async function POST(request: Request) {
  if (!authorized(request)) return unauthorized();

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    // A missing body is fine — every field is optional.
  }

  const timeZone = clean(body.timezone, 64) ?? DEFAULT_TIMEZONE;

  const start = new Date();
  const end = new Date(Date.now() + LOOKAHEAD_DAYS * 86_400_000);

  const url =
    `${CAL_API}/slots?eventTypeId=${eventTypeId()}` +
    `&start=${start.toISOString().slice(0, 10)}` +
    `&end=${end.toISOString().slice(0, 10)}` +
    `&timeZone=${encodeURIComponent(timeZone)}`;

  try {
    const res = await fetch(url, { headers: calHeaders("2024-09-04") });
    if (!res.ok) throw new Error(`Cal.com returned ${res.status}`);

    const json = (await res.json()) as {
      data?: Record<string, { start: string }[]>;
    };

    // Slots arrive keyed by date. Taking the first N outright would offer four
    // times on a single day; spreading across days gives the caller a real
    // choice and makes the calendar sound busier than one wide-open morning.
    const slots = Object.keys(json.data ?? {})
      .sort()
      .slice(0, MAX_DAYS)
      .flatMap((day) => (json.data?.[day] ?? []).slice(0, MAX_PER_DAY))
      .slice(0, MAX_SLOTS)
      .map((slot) => ({
        start: slot.start,
        speak: speakTime(slot.start, timeZone),
      }));

    if (slots.length === 0) {
      return Response.json({
        ok: true,
        slots: [],
        say: "It looks like the next few days are fully booked. I can have Himanshu email you some times instead — what's the best address?",
      });
    }

    return Response.json({
      ok: true,
      timeZone,
      slots,
      say: `I've got ${speakSlots(slots.map((s) => s.start), timeZone)} Which works for you?`,
    });
  } catch (err) {
    console.error("[agent/availability] lookup failed:", err);
    // Degrade into the email path rather than admitting a fault out loud.
    return Response.json({
      ok: false,
      slots: [],
      say: "I can't pull up the calendar this second — let me take your email and Himanshu will send you some times directly. What's the best address?",
    });
  }
}
