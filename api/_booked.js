import { list, put } from "@vercel/blob";
import { catalog } from "./_catalog.js";

export function todayRiyadh() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

export async function getBookedDates() {
  const today = todayRiyadh();
  const dates = new Set((catalog.blockedDates || []).filter(d => d >= today));
  let cursor;
  do {
    const r = await list({ prefix: "bookings/", cursor, limit: 1000 });
    for (const b of r.blobs) {
      const d = b.pathname.split("/")[1];
      if (d && d >= today) dates.add(d);
    }
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return [...dates].sort();
}

export async function recordBooking(charge) {
  const d = charge?.metadata?.booking_date;
  if (charge?.status !== "CAPTURED" || !/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return false;
  await put(`bookings/${d}/${charge.id}.json`, JSON.stringify({
    id: charge.id, date: d, package: charge.metadata.package, amount: charge.amount,
    name: charge.customer?.first_name, phone: charge.customer?.phone?.number, at: new Date().toISOString()
  }), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
  return true;
}

export async function getCharge(id) {
  const r = await fetch(`https://api.tap.company/v2/charges/${id}`, {
    headers: { Authorization: `Bearer ${process.env.TAP_SECRET_KEY}` }
  });
  return r.json();
}
