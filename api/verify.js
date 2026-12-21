import { getCharge, recordBooking } from "./_booked.js";
export default async function handler(req, res) {
  const id = String(req.query.tap_id || "");
  if (!/^chg_[A-Za-z0-9]+$/.test(id)) return res.status(400).json({ error: "رقم عملية غير صحيح" });
  try {
    const d = await getCharge(id);
    try { await recordBooking(d); } catch (e) { console.error("record failed", e); }
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({
      status: d.status, amount: d.amount, currency: d.currency,
      ref: d?.reference?.order, description: d.description
    });
  } catch (e) {
    return res.status(500).json({ error: "تعذر التحقق" });
  }
}
