import { catalog } from "./_catalog.js";

export function todayRiyadh() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

function fullyRefunded(c) {
  const refunded = Number(c?.refunded_amount ?? c?.amount_refunded ?? c?.refund?.amount ?? 0);
  return refunded > 0 && refunded >= Number(c.amount || 0) - (catalog.deposit?.price || 0);
}

export async function getBookedDates() {
  const secret = process.env.TAP_SECRET_KEY;
  const today = todayRiyadh();
  const dates = new Set((catalog.blockedDates || []).filter(d => d >= today));
  let after = null;
  for (let page = 0; page < 10; page++) {
    const body = { status: "CAPTURED", limit: 50, order: "reverse_chronological" };
    if (after) body.starting_after = after;
    const r = await fetch("https://api.tap.company/v2/charges/list", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    const list = data?.charges || [];
    for (const c of list) {
      const d = c?.metadata?.booking_date;
      if (c.status === "CAPTURED" && d && d >= today && !fullyRefunded(c)) dates.add(d);
    }
    if (!data?.has_more || list.length === 0) break;
    after = list[list.length - 1].id;
  }
  return [...dates].sort();
}
