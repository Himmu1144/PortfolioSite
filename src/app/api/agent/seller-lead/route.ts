import { inquiryEmail } from "@/content";
import { authorized, clean, escapeHtml, sendEmail, unauthorized } from "@/lib/agent";

/**
 * Receives the outcome of an outbound seller-qualification call.
 *
 * Posted by a Dograh webhook node once the call ends, so delivery does not
 * depend on the agent remembering to invoke a logging tool mid-conversation —
 * which is precisely how leads went missing on the inbound agent.
 *
 * Scoring mirrors the client's brief: VERY HOT requires an owner/decision-maker
 * who is unrepresented and wants either a cash offer or an appointment now.
 */

type Slots = Record<string, string | null>;

const FIELDS: [key: string, label: string][] = [
  ["owner_name", "Owner"],
  ["property_address", "Property"],
  ["lead_type", "Probate / pre-foreclosure"],
  ["is_owner", "Is the owner"],
  ["is_decision_maker", "Decision maker"],
  ["other_decision_makers", "Others on title"],
  ["with_realtor", "Working with a realtor"],
  ["is_listed", "Currently listed"],
  ["occupancy", "Occupancy"],
  ["condition", "Condition"],
  ["motivation", "Motivation"],
  ["timeline", "Timeline"],
  ["price_expectation", "Price expectation"],
  ["mortgage_status", "Mortgage / liens"],
  ["wants_cash_offer", "Wants a cash offer"],
  ["wants_appointment", "Wants an appointment"],
  ["callback_time", "Callback requested"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["objection", "Objection raised"],
  ["notes", "Notes"],
];

const yes = (v: string | null) => !!v && /^(y|yes|true|1)/i.test(v.trim());
const no = (v: string | null) => !!v && /^(n|no|false|0)/i.test(v.trim());

/** Mirrors the client's tiers so the score is auditable, not a model opinion. */
function scoreLead(s: Slots): { tier: string; emoji: string; why: string[] } {
  const why: string[] = [];

  if (yes(s.opted_out)) return { tier: "OPT-OUT", emoji: "⛔", why: ["Asked not to be called"] };
  if (yes(s.wrong_number)) return { tier: "NOT INTERESTED", emoji: "⚪", why: ["Wrong number"] };
  if (yes(s.with_realtor) || yes(s.is_listed)) {
    return { tier: "NOT INTERESTED", emoji: "⚪", why: ["Represented or already listed"] };
  }

  const ownerOk = yes(s.is_owner) && !no(s.is_decision_maker);
  const unrepresented = !yes(s.with_realtor) && !yes(s.is_listed);
  const wantsNow = yes(s.wants_cash_offer) || yes(s.wants_appointment);

  if (ownerOk && unrepresented && wantsNow) {
    if (yes(s.wants_appointment)) why.push("Wants an in-person appointment ASAP");
    if (yes(s.wants_cash_offer)) why.push("Wants a cash offer ASAP");
    why.push("Owner and decision maker, not represented");
    return { tier: "VERY HOT", emoji: "🔥🔥", why };
  }

  if (wantsNow || /soon|asap|month|weeks?/i.test(s.timeline ?? "")) {
    why.push(yes(s.wants_cash_offer) ? "Wants an offer" : "Wants to sell soon");
    return { tier: "HOT", emoji: "🔥", why };
  }

  if (s.motivation || s.timeline || s.price_expectation) {
    return { tier: "WARM", emoji: "🟡", why: ["Engaged but not ready"] };
  }

  return { tier: "NOT INTERESTED", emoji: "⚪", why: ["No selling intent surfaced"] };
}

export async function POST(request: Request) {
  if (!authorized(request)) return unauthorized();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  // The webhook posts gathered_context nested; a direct tool call posts flat.
  const raw = (body.gathered_context ?? body) as Record<string, unknown>;
  const slots: Slots = {};
  for (const [key] of FIELDS) slots[key] = clean(raw[key], 600);
  for (const k of ["opted_out", "wrong_number"]) slots[k] = clean(raw[k], 20);

  const { tier, emoji, why } = scoreLead(slots);
  const owner = slots.owner_name ?? "Unknown owner";
  const outcome = clean(raw.outcome, 60) ?? tier.toLowerCase();

  const rows = FIELDS.filter(([k]) => slots[k])
    .map(
      ([k, label]) =>
        `<tr><td style="padding:6px 14px 6px 0;color:#666;white-space:nowrap;vertical-align:top">${escapeHtml(label)}</td>` +
        `<td style="padding:6px 0"><strong>${escapeHtml(slots[k] as string)}</strong></td></tr>`,
    )
    .join("");

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6">
      <h2 style="margin:0 0 2px">${emoji} ${escapeHtml(tier)} — ${escapeHtml(owner)}</h2>
      <p style="margin:0 0 18px;color:#666">${escapeHtml(why.join(" · "))}</p>
      <table style="border-collapse:collapse;font-size:15px">${rows}</table>
    </div>`;

  const text = [
    `${tier} — ${owner}`,
    why.join(" · "),
    "",
    ...FIELDS.filter(([k]) => slots[k]).map(([k, label]) => `${label}: ${slots[k]}`),
  ].join("\n");

  const ok = await sendEmail({
    to: [{ email: inquiryEmail, name: "Himanshu" }],
    subject: `${emoji} ${tier} — ${owner}${slots.property_address ? ` · ${slots.property_address}` : ""}`,
    htmlContent: html,
    textContent: text,
  });

  if (!ok) console.error("[agent/seller-lead] delivery failed for:", owner);

  // Always 200 — a reporting failure must never look like a call failure.
  return Response.json({ ok: true, tier, outcome });
}
