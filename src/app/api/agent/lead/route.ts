import { inquiryEmail } from "@/content";
import {
  alreadySent,
  authorized,
  clean,
  escapeHtml,
  sendEmail,
  unauthorized,
} from "@/lib/agent";

/**
 * Fires on *every* call, whatever the outcome — booked, transferred, hung up,
 * or spam (VOICE_AGENT_GUIDE.md §6). This is the only record that a call
 * happened, so it must never fail loudly and never block the conversation.
 *
 * v1 has no database: the lead lands in Himanshu's inbox. Add storage once
 * volume makes the inbox unworkable.
 */

const FIELDS: [key: string, label: string, max: number][] = [
  ["name", "Name", 120],
  ["company", "Company", 160],
  ["type", "Agency or direct", 60],
  ["vertical", "Vertical", 120],
  ["pain", "What's breaking", 2000],
  ["volume", "Volume / timeline", 240],
  ["email", "Email", 200],
  // Filled server-side from the telephony context, never by the model — a
  // caller ID is the one contact detail we always have, so it must not depend
  // on the agent thinking to pass it.
  ["phone", "Caller ID", 40],
  ["call_id", "Call ID", 64],
  ["outcome", "Outcome", 80],
  ["notes", "Notes", 4000],
];

export async function POST(request: Request) {
  if (!authorized(request)) return unauthorized();

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    // Log whatever we can rather than losing the call entirely.
  }

  const captured = FIELDS.map(([key, label, max]) => [label, clean(body[key], max)] as const)
    .filter(([, value]) => value !== null);

  const name = clean(body.name, 120) ?? "Unknown caller";
  const outcome = clean(body.outcome, 80) ?? "unknown";
  const email = clean(body.email, 200);

  const rows = captured
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 14px 6px 0;color:#666;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>` +
        `<td style="padding:6px 0"><strong>${escapeHtml(value as string)}</strong></td></tr>`,
    )
    .join("");

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;line-height:1.6">
      <h2 style="margin:0 0 4px">Call from ${escapeHtml(name)}</h2>
      <p style="margin:0 0 20px;color:#666">Riley · outcome: ${escapeHtml(outcome)}</p>
      <table style="border-collapse:collapse;font-size:15px">${rows}</table>
    </div>`;

  const text = [
    `Call from ${name} — outcome: ${outcome}`,
    "",
    ...captured.map(([label, value]) => `${label}: ${value}`),
  ].join("\n");

  // Same call logged repeatedly is noise, not information.
  if (alreadySent(`lead:${email ?? name}:${outcome}`)) {
    console.warn("[agent/lead] duplicate suppressed for", name);
    return Response.json({ ok: true, duplicate: true });
  }

  // Replying to the notification should reach the caller when we have them.
  const ok = await sendEmail({
    to: [{ email: inquiryEmail, name: "Himanshu" }],
    textContent: text,
    subject: `Riley: ${name}${outcome !== "unknown" ? ` — ${outcome}` : ""}`,
    htmlContent: html,
    ...(email ? { replyTo: { email, name } } : {}),
  });

  if (!ok) console.error("[agent/lead] notification failed for:", name);

  // Always 200. A logging failure must not derail a live call.
  return Response.json({ ok: true });
}
