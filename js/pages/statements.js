"use strict";
/* سجل المساهمين: كشف حساب لكل عضو حسب السنة — للإدارة واللجان فقط */

let stmtUid = "", stmtYear = 0;

/* حالة شهر واحد للعضو: paid | unpaid | before (قبل الانضمام) | future */
function stmtRows(u, y) {
  const jd = new Date(u.joinDate || "2026-01-01"), n = nw();
  const jy = jd.getFullYear(), jm = jd.getMonth() + 1;
  return MN.map((name, i) => {
    const m = i + 1, c = gc(u.id, y, m);
    if (c) return { m, name, st: "paid", amount: c.amount, date: c.date || "—" };
    if (y < jy || (y === jy && m < jm)) return { m, name, st: "before", amount: 0, date: "—" };
    if (y > n.y || (y === n.y && m > n.m)) return { m, name, st: "future", amount: 0, date: "—" };
    return { m, name, st: "unpaid", amount: A, date: "—" };
  });
}
const STMT_LBL = { paid: "دفع", unpaid: "لم يدفع", before: "قبل الانضمام", future: "لم يحن بعد" };
const STMT_CLR = { paid: "#10b981", unpaid: "#ef4444", before: "#9ca3af", future: "#9ca3af" };

function pgStmt() {
  if (!can("view_stmt")) return denied();
  if (!stmtUid || !U.find(x => x.id === stmtUid)) stmtUid = (U[0] || {}).id || "";
  if (!stmtYear) stmtYear = nw().y;
  const u = U.find(x => x.id === stmtUid);
  const sel = `<select id="stU" onchange="stmtSet()" style="padding:8px 12px;border:1px solid var(--border);border-radius:10px;font-family:var(--font);font-size:13px;background:var(--bg-card)">${U.map(x => `<option value="${x.id}" ${x.id === stmtUid ? "selected" : ""}>${esc(x.name)}${x.active === false ? " (معطّل)" : ""}</option>`).join("")}</select>
  <select id="stY" onchange="stmtSet()" style="padding:8px 12px;border:1px solid var(--border);border-radius:10px;font-family:var(--font);font-size:13px;background:var(--bg-card)">${YEARS.map(yr => `<option value="${yr}" ${yr === stmtYear ? "selected" : ""}>${yr}</option>`).join("")}</select>`;
  if (!u) return `<div class="mh"><h1>سجل المساهمين</h1></div><div class="card empty">لا يوجد أعضاء</div>`;
  const rows = stmtRows(u, stmtYear);
  const paid = rows.filter(r => r.st === "paid"), unpaid = rows.filter(r => r.st === "unpaid");
  const tp = paid.reduce((s, r) => s + r.amount, 0);
  const all = YEARS.map(y => { const r = stmtRows(u, y); return { y, p: r.filter(x => x.st === "paid"), d: r.filter(x => x.st === "unpaid") }; })
    .filter(x => x.p.length || x.d.length);
  return `<div class="mh"><h1>سجل المساهمين</h1><div style="display:flex;gap:8px;flex-wrap:wrap">${sel}${can("export_share") ? '<button class="btn bg" onclick="exportStatement()">📥 تصدير كصورة</button>' : ""}</div></div>
  <div class="sg">
    <div class="sc s"><span class="sl">المدفوع في ${stmtYear}</span><span class="sv s">${fm(tp)} ${C}</span></div>
    <div class="sc"><span class="sl">الأشهر المدفوعة</span><span class="sv">${paid.length}/12</span></div>
    <div class="sc ${unpaid.length ? "d" : ""}"><span class="sl">المتأخر</span><span class="sv ${unpaid.length ? "d" : ""}">${unpaid.length ? fm(unpaid.length * A) + " " + C : "لا يوجد"}</span></div>
  </div>
  <div class="card"><h3 style="font-size:15px;font-weight:700;margin-bottom:10px">كشف حساب ${esc(u.name)} — ${stmtYear}</h3>
  <div class="tw"><table><thead><tr><th>الشهر</th><th>الحالة</th><th>المبلغ</th><th>تاريخ الدفع</th></tr></thead>
  <tbody>${rows.map(r => `<tr><td>${r.name}</td><td style="color:${STMT_CLR[r.st]};font-weight:600">${STMT_LBL[r.st]}</td><td>${r.st === "paid" || r.st === "unpaid" ? fm(r.amount) : "—"}</td><td>${esc(r.date)}</td></tr>`).join("")}</tbody></table></div></div>
  <div class="card"><h3 style="font-size:15px;font-weight:700;margin-bottom:10px">ملخص كل السنوات</h3>
  ${all.length ? `<div class="tw"><table><thead><tr><th>السنة</th><th>المدفوع</th><th>أشهر مدفوعة</th><th>أشهر متأخرة</th></tr></thead>
  <tbody>${all.map(x => `<tr><td style="font-weight:600">${x.y}</td><td>${fm(x.p.reduce((s, r) => s + r.amount, 0))} ${C}</td><td>${x.p.length}</td><td style="${x.d.length ? "color:var(--danger)" : ""}">${x.d.length}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">لا توجد بيانات</div>'}</div>`;
}
function stmtSet() { stmtUid = Q("#stU").value; stmtYear = +Q("#stY").value; go("stmt"); }
