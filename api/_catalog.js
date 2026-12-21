// ===== عدّلي هنا: الباقات والتأمين والشروط والمواعيد =====
export const catalog = {
  brand: "carpus",
  currency: "SAR",
  // أيام الويكند (0=الأحد ... 4=الخميس، 5=الجمعة، 6=السبت) حسب تاريخ الدخول
  weekendDays: [4, 5, 6],
  packages: [
    { id: "basic",  name: "الباقة الأساسية",    weekday: 900,  weekend: 1400, overnight: false, desc: "بدون غرف النوم وبدون طاولات الطعام" },
    { id: "tables", name: "باقة طاولات الطعام", weekday: 1100, weekend: 1600, overnight: false, desc: "طاولات الطعام" },
    { id: "rooms",  name: "باقة غرف النوم",     weekday: 1200, weekend: 1700, overnight: true,  desc: "غرف النوم + المبيت" },
    { id: "full",   name: "الباقة الشاملة",     weekday: 1400, weekend: 1900, overnight: true,  desc: "غرف النوم + المبيت + طاولات الطعام" }
  ],
  times: {
    day:       { in: "3:00 مساءً", out: "4:00 صباحاً" },
    overnight: { in: "3:00 مساءً", out: "12:00 ظهراً" }
  },
  contact: { whatsapp: "966558229798", phone: "0558229798", email: "carpus.ksa@gmail.com" },
  addons: [],
  deposit: { name: "مبلغ التأمين (مسترد)", price: 500 },
  // تواريخ تبين تقفلينها يدوياً (حجوزات من برا الموقع) بصيغة "2027-01-15"
  blockedDates: [],
  terms: "📋 سياسة الحجز\n• نعتذر عن استقبال الأطفال.\n• يُرجى الالتزام بمواعيد الدخول والمغادرة المحددة.\n• يلتزم المستأجر بالمحافظة على المرافق والممتلكات، ويتحمل مسؤولية أي تلفيات ناتجة عن سوء الاستخدام.\n• يُرجى عدم رفع صوت السماعات مراعاةً لراحة الجيران واحتراماً لخصوصية الحي.\n\n❌ الإلغاء والتأجيل\n• لا يمكن إلغاء الحجز أو تأجيله بعد الدفع، ومبلغ الحجز غير مسترد.\n\n💰 مبلغ التأمين\n• يُعاد مبلغ التأمين بعد الخروج والتأكد من عدم وجود أضرار أو مخالفات.\n• في حال وجود أضرار تُخصم قيمتها من مبلغ التأمين.\n• ⚠️ ملاحظة مهمة: نقوم بإرجاع التأمين خلال 48 ساعة من الخروج، لكن وصوله إلى حسابك يأخذ وقتاً حسب البنك وقد يستغرق من 7 إلى 14 يوم عمل، وهذا إجراء بنكي لا نتحكم فيه."
};

export function isWeekend(date) {
  const [y, m, d] = String(date).split("-").map(Number);
  return catalog.weekendDays.includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay());
}
export function priceFor(pkg, date) {
  return date && isWeekend(date) ? pkg.weekend : pkg.weekday;
}
