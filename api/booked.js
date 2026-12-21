import { getBookedDates, todayRiyadh, fetchCaptured } from "./_booked.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.query.debug === "1") {
      const { all, raw } = await fetchCaptured(1);
      return res.status(200).json({ topKeys: Object.keys(raw || {}), count: all.length, first: all[0] ? { keys: Object.keys(all[0]), status: all[0].status, amount: all[0].amount, metadata: all[0].metadata, refundFields: { refunded_amount: all[0].refunded_amount, amount_refunded: all[0].amount_refunded, refund: all[0].refund } } : null, errors: raw?.errors });
    }
    res.status(200).json({ today: todayRiyadh(), booked: await getBookedDates() });
  } catch (e) {
    console.error(e);
    res.status(200).json({ today: todayRiyadh(), booked: [], error: true });
  }
}
