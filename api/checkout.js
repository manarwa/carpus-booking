import { catalog, priceFor, isWeekend } from "./_catalog.js";
import { getBookedDates, todayRiyadh } from "./_booked.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const secret = process.env.TAP_SECRET_KEY;
  if (!secret) return res.status(500).json({ error: "TAP_SECRET_KEY غير مضاف في Vercel" });

  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const pkg = catalog.packages.find(p => p.id === b.packageId);
  if (!pkg) return res.status(400).json({ error: "اختر باقة" });
  if (!b.name || !b.phone || !b.date) return res.status(400).json({ error: "أكمل البيانات" });
  if (!b.agree) return res.status(400).json({ error: "لازم الموافقة على الشروط" });

  const date = String(b.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: "تاريخ غير صحيح" });
  if (date < todayRiyadh()) return res.status(400).json({ error: "هذا التاريخ مضى، اختر تاريخ ثاني" });
  const nights = pkg.overnight ? Math.min(Math.max(parseInt(b.nights) || 1, 1), 7) : 1;
  const dates = Array.from({ length: nights }, (_, i) => { const [y, m, dd] = date.split("-").map(Number); return new Date(Date.UTC(y, m - 1, dd + i)).toISOString().slice(0, 10); });
  try {
    const booked = await getBookedDates();
    const clash = dates.find(x => booked.includes(x));
    if (clash) return res.status(409).json({ error: `يوم ${clash} محجوز، اختر تاريخ ثاني أو قلل عدد الليالي` });
  } catch (e) { console.error("booked check failed", e); }

  const addons = catalog.addons.filter(a => Array.isArray(b.addons) && b.addons.includes(a.id));
  const deposit = catalog.deposit?.price || 0;
  const pkgPrice = dates.reduce((s, x) => s + priceFor(pkg, x), 0);
  const total = pkgPrice + addons.reduce((s, a) => s + a.price, 0) + deposit;

  let phone = String(b.phone).replace(/\D/g, "");
  if (phone.startsWith("966")) phone = phone.slice(3);
  if (phone.startsWith("0")) phone = phone.slice(1);

  const origin = `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
  const ref = "BK" + Date.now();

  const body = {
    amount: total,
    currency: catalog.currency,
    customer_initiated: true,
    threeDSecure: true,
    save_card: false,
    description: `${pkg.name}${addons.length ? " + " + addons.map(a => a.name).join(" + ") : ""}${deposit ? " + تأمين" : ""} - ${date}${nights > 1 ? " (" + nights + " ليالي)" : ""}`,
    metadata: {
      package: pkg.name,
      addons: addons.map(a => a.name).join(", ") || "-",
      deposit: String(deposit),
      booking_date: date,
      nights: String(nights),
      booking_dates: dates.join(","),
      day_type: isWeekend(date) ? "weekend" : "weekday",
      package_price: String(pkgPrice),
      check_in: "3:00 PM",
      check_out: pkg.overnight ? "12:00 PM (next day)" : "4:00 AM (next day)"
    },
    reference: { transaction: ref, order: ref },
    receipt: { email: false, sms: true },
    customer: {
      first_name: String(b.name).slice(0, 60),
      phone: { country_code: "966", number: phone }
    },
    source: { id: "src_all" },
    redirect: { url: `${origin}/success.html` },
    post: { url: `${origin}/api/notify` }
  };

  try {
    const r = await fetch("https://api.tap.company/v2/charges/", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify(body)
    });
    const data = await r.json();
    const url = data?.transaction?.url;
    if (!r.ok || !url) {
      console.error("Tap error:", JSON.stringify(data));
      return res.status(502).json({ error: data?.errors?.[0]?.description || "تعذر إنشاء عملية الدفع" });
    }
    return res.status(200).json({ url });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "خطأ في الاتصال ببوابة الدفع" });
  }
}
