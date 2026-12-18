"use strict";
/* سجل النشاط — مشتق من حقول by/upBy الموجودة في البيانات (لا يحتاج تخزيناً إضافياً).
   يعرض الإضافات والتعديلات؛ عمليات الحذف لا تُسجَّل لأن السجل المحذوف يختفي. */
function pgLog() {
  if (!can("view_log")) return denied();
  const nm = id => { const u = U.find(x => x.id === id); return u && !isDeleted(u) ? u.name : (id === "system" ? "النظام" : "—"); };
  const ev = [];
  shown(CO).forEach(c => ev.push({ t: "مساهمة", d: `${payer(c)} — ${MN[c.month - 1]} ${c.year} (${fm(c.amount)})`, by: c.by, at: c.date || "", up: c }));
  EX.forEach(e => ev.push({ t: "مصروف", d: `${e.desc} (${fm(e.amount)})`, by: e.by, at: e.date || "", up: e }));
  EM.forEach(e => ev.push({ t: "حالة مستعجلة", d: e.title, by: e.by, at: e.date || "", up: e }));
  MT.forEach(m => ev.push({ t: "اجتماع", d: m.title, by: m.by, at: m.date || "", up: m }));
  U.filter(u => !isDeleted(u)).forEach(u => ev.push({ t: "عضو", d: u.name, by: "", at: u.joinDate || "", up: u }));
  const rows = [];
  ev.forEach(x => {
    rows.push({ t: x.t, d: x.d, who: nm(x.by), at: x.at, k: "إضافة" });
    if (x.up && x.up.upAt) rows.push({ t: x.t, d: x.d, who: nm(x.up.upBy), at: x.up.upAt, k: "تعديل" });
  });
  rows.sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  return `<div class="mh"><h1>سجل النشاط</h1></div>
  <div class="alert al-w">يُظهر آخر الإضافات والتعديلات ومن قام بها. عمليات الحذف لا تظهر هنا.</div>
  <div class="card">${rows.length ? `<div class="tw"><table><thead><tr><th>التاريخ</th><th>العملية</th><th>النوع</th><th>التفاصيل</th><th>بواسطة</th></tr></thead>
  <tbody>${rows.slice(0, 200).map(r => `<tr><td style="white-space:nowrap">${esc(r.at || "—")}</td><td><span class="badge ${r.k === "تعديل" ? "b-w" : "b-s"}">${r.k}</span></td><td>${esc(r.t)}</td><td>${esc(r.d)}</td><td>${esc(r.who)}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">لا توجد عمليات</div>'}</div>`;
}
