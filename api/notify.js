import { getCharge, recordBooking } from "./_booked.js";
export default async function handler(req, res) {
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const id = String(b.id || "");
    if (/^chg_[A-Za-z0-9]+$/.test(id)) {
      const c = await getCharge(id);
      await recordBooking(c);
    }
  } catch (e) { console.error("notify failed", e); }
  res.status(200).json({ ok: true });
}
