// لوحة الإدارة: محمية بكلمة مرور ADMIN_PASSWORD (من إعدادات Vercel)
import { list, put, del } from "@vercel/blob";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const cleanPhone = p => String(p || "").replace(/\D/g, "").slice(0, 15);

async function readPrivate(url) {
  try {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` } });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
async function listAll(prefix) {
  const out = []; let cursor;
  do { const r = await list({ prefix, cursor, limit: 1000 }); out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined; } while (cursor);
  return out;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return res.status(500).json({ error: "كلمة مرور الإدارة غير مضافة في Vercel (ADMIN_PASSWORD)" });
  if (req.headers["x-admin-key"] !== pass) return res.status(401).json({ error: "كلمة المرور غلط" });

  if (req.method === "GET") {
    const blobs = await listAll("bookings/");
    const days = {};
    await Promise.all(blobs.map(async b => {
      const [, date, file] = b.pathname.split("/");
      if (!DATE.test(date || "")) return;
      if (file.startsWith("manual~")) {
        const phone = decodeURIComponent(file.slice(7).replace(/\.json$/, ""));
        days[date] = days[date] || { source: "manual", phone };
        if (days[date].source === "manual") days[date].phone = phone;
      } else {
        const info = await readPrivate(b.downloadUrl || b.url);
        const phone = info?.phone ? "0" + info.phone : "";
        days[date] = { source: "site", phone, package: info?.package || "", name: info?.name || "" };
      }
    }));
    return res.status(200).json({ days });
  }

  if (req.method === "POST") {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const date = String(b.date || "");
    if (!DATE.test(date)) return res.status(400).json({ error: "تاريخ غير صحيح" });
    const existing = await listAll(`bookings/${date}/`);
    if (b.action === "set") {
      if (existing.some(x => !x.pathname.split("/")[2].startsWith("manual~"))) return res.status(200).json({ ok: true, site: true });
      const old = existing.map(x => x.url);
      await put(`bookings/${date}/manual~${cleanPhone(b.phone)}.json`, JSON.stringify({ date, at: new Date().toISOString() }),
        { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
      const toDel = old.filter(u => !u.includes(`manual~${cleanPhone(b.phone)}.json`));
      if (toDel.length) await del(toDel);
      return res.status(200).json({ ok: true });
    }
    if (b.action === "unblock") {
      if (existing.length) await del(existing.map(x => x.url));
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: "طلب غير معروف" });
  }
  res.status(405).json({ error: "Method not allowed" });
}
