import { catalog } from "./_catalog.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const secret = process.env.TAP_SECRET_KEY;
  if (!secret) return res.status(500).json({ error: "TAP_SECRET_KEY غير مضاف في Vercel" });

  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const pkg = catalog.packages.find(p => p.id === b.packageId);
  if (!pkg) return res.status(400).json({ error: "اختر باقة" });
  if (!b.name || !b.phone || !b.date) return res.status(400).json({ error: "أكمل البيانات" });
  if (!b.agree) return res.status(400).json({ error: "لازم الموافقة على الشروط" });

  const addons = catalog.addons.filter(a => Array.isArray(b.addons) && b.addons.includes(a.id));
  const deposit = catalog.deposit?.price || 0;
  const total = pkg.price + addons.reduce((s, a) => s + a.price, 0) + deposit;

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
    description: `${pkg.name}${addons.length ? " + " + addons.map(a => a.name).join(" + ") : ""}${deposit ? " + تأمين" : ""}`,
    metadata: {
      package: pkg.name,
      addons: addons.map(a => a.name).join(", ") || "-",
      deposit: String(deposit),
      booking_date: String(b.date).slice(0, 40),
      check_in: "4:00 PM",
      check_out: "4:00 AM (next day)"
    },
    reference: { transaction: ref, order: ref },
    receipt: { email: false, sms: true },
    customer: {
      first_name: String(b.name).slice(0, 60),
      phone: { country_code: "966", number: phone }
    },
    source: { id: "src_card" },
    redirect: { url: `${origin}/success.html` }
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
