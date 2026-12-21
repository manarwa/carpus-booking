import { getBookedDates, todayRiyadh } from "./_booked.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    res.status(200).json({ today: todayRiyadh(), booked: await getBookedDates() });
  } catch (e) {
    console.error(e);
    res.status(200).json({ today: todayRiyadh(), booked: [], error: true });
  }
}
