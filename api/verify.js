export default async function handler(req, res) {
  const id = String(req.query.tap_id || "");
  if (!/^chg_[A-Za-z0-9]+$/.test(id)) return res.status(400).json({ error: "رقم عملية غير صحيح" });
  try {
    const r = await fetch(`https://api.tap.company/v2/charges/${id}`, {
      headers: { Authorization: `Bearer ${process.env.TAP_SECRET_KEY}` }
    });
    const d = await r.json();
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({
      status: d.status, amount: d.amount, currency: d.currency,
      ref: d?.reference?.order, description: d.description
    });
  } catch (e) {
    return res.status(500).json({ error: "تعذر التحقق" });
  }
}
