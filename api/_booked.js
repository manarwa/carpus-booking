import { list, put, head } from "@vercel/blob";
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

async function exists(path) {
  try { await head(path); return true; } catch { return false; }
}

async function sendEmail(info) {
  const key = process.env.RESEND_API_KEY;
  const to = catalog.contact?.email;
  if (!key || !to) return;
  const rows = [
    ["الاسم", info.name], ["الجوال", "0" + (info.phone || "")], ["الباقة", info.package],
    ["التاريخ", info.dates], ["عدد الليالي", info.nights], ["النوع", info.dayType === "weekend" ? "ويكند" : "وسط الأسبوع"],
    ["المبلغ", info.amount + " ريال (شامل التأمين)"], ["رقم العملية", info.id]
  ];
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial;font-size:15px"><h2>حجز جديد ✅</h2><table cellpadding="6">${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${String(v ?? "-").replace(/[<>&"]/g, "")}</td></tr>`).join("")}</table></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "carpus <onboarding@resend.dev>", to: [to], subject: `حجز جديد - ${info.date} - ${info.name}`, html })
  });
  if (!r.ok) console.error("email failed", await r.text());
}

export async function recordBooking(charge) {
  const d = charge?.metadata?.booking_date;
  if (charge?.status !== "CAPTURED" || !/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return false;
  const all = String(charge.metadata.booking_dates || d).split(",").filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x));
  if (!all.includes(d)) all.unshift(d);
  const path = `bookings/${d}/${charge.id}.json`;
  if (await exists(path)) return true;
  const info = {
    id: charge.id, date: d, dates: all.join("، "), nights: all.length, package: charge.metadata.package, dayType: charge.metadata.day_type,
    amount: charge.amount, name: charge.customer?.first_name, phone: charge.customer?.phone?.number,
    at: new Date().toISOString()
  };
  for (const x of all) await put(`bookings/${x}/${charge.id}.json`, JSON.stringify(info), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
  try { await sendEmail(info); } catch (e) { console.error("email error", e); }
  return true;
}

export async function getCharge(id) {
  const r = await fetch(`https://api.tap.company/v2/charges/${id}`, {
    headers: { Authorization: `Bearer ${process.env.TAP_SECRET_KEY}` }
  });
  return r.json();
}
