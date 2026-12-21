import { catalog } from "./_catalog.js";

export function todayRiyadh() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

function refundedAmount(c) {
  return Number(c?.refunded_amount ?? c?.amount_refunded ?? c?.refund?.amount ?? 0);
}

export async function fetchCaptured(maxPages = 10) {
  const secret = process.env.TAP_SECRET_KEY;
  let after = null, all = [], raw = null;
  for (let page = 0; page < maxPages; page++) {
    const body = { status: "CAPTURED", limit: 50, order: "reverse_chronological" };
    if (after) body.starting_after = after;
    const r = await fetch("https://api.tap.company/v2/charges/list", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    if (!raw) raw = data;
    const list = data?.charges || [];
    all = all.concat(list);
    if (!data?.has_more || list.length === 0) break;
    after = list[list.length - 1].id;
  }
  return { all, raw };
}

export async function getBookedDates() {
  const today = todayRiyadh();
  const dates = new Set((catalog.blockedDates || []).filter(d => d >= today));
  const { all } = await fetchCaptured();
  for (const c of all) {
    const d = c?.metadata?.booking_date;
    if (c.status === "CAPTURED" && d && d >= today && refundedAmount(c) < Number(c.amount || 0)) dates.add(d);
  }
  return [...dates].sort();
}
