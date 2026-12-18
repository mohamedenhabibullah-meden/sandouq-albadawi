"use strict";
/* سجل المساهمين: كشف حساب لكل عضو حسب السنة — للإدارة واللجان فقط */

let stmtUid = "", stmtYear = 0;

/* حالة شهر واحد للعضو: paid | partial | unpaid | before (قبل الانضمام) | future. due = المتبقي المستحق */
function stmtRows(u, y) {
  const jd = ymd(u.joinDate || "2026-01-01") || { y: 2026, m: 1 }, n = nw();
  const jy = jd.y, jm = jd.m;
  return MN.map((name, i) => {
    const m = i + 1, c = gc(u.id, y, m), sum = paidSum(u.id, y, m), date = (c && c.date) || "—";
    const before = y < jy || (y === jy && m < jm), future = y > n.y || (y === n.y && m > n.m);
    if (sum >= A || (sum > 0 && before)) return { m, name, st: "paid", amount: sum, due: 0, date };
    if (sum > 0) return { m, name, st: "partial", amount: sum, due: future ? 0 : A - sum, date };
    if (before) return { m, name, st: "before", amount: 0, due: 0, date };
    if (future) return { m, name, st: "future", amount: 0, due: 0, date };
    return { m, name, st: "unpaid", amount: A, due: A, date };
  });
}
/* مجموع ما دُفع فعلاً (كاملاً أو جزئياً) */
function stmtPaid(rows) { return rows.reduce((s, r) => r.st === "paid" || r.st === "partial" ? s + r.amount : s, 0); }
const STMT_LBL = { paid: "دفع", partial: "دفع جزئي", unpaid: "لم يدفع", before: "قبل الانضمام", future: "لم يحن بعد" };
const STMT_CLR = { paid: "#10b981", partial: "#f59e0b", unpaid: "#ef4444", before: "#9ca3af", future: "#9ca3af" };

function pgStmt() {
  if (!can("view_stmt")) return denied();
  const list = memberList();
  if (!list.some(x => x.id === stmtUid)) stmtUid = (list[0] || {}).id || "";
  if (!stmtYear) stmtYear = nw().y;
  const u = U.find(x => x.id === stmtUid);
  const sel = `<select id="stU" onchange="stmtSet()" class="sel">${list.map(x => `<option value="${x.id}" ${x.id === stmtUid ? "selected" : ""}>${esc(x.name)}${x.active === false ? " (معطّل)" : ""}</option>`).join("")}</select>
  <select id="stY" onchange="stmtSet()" class="sel">${YEARS.map(yr => `<option value="${yr}" ${yr === stmtYear ? "selected" : ""}>${yr}</option>`).join("")}</select>`;
  if (!u) return `<div class="mh"><h1>سجل المساهمين</h1></div><div class="card empty">لا يوجد أعضاء</div>`;
  const rows = stmtRows(u, stmtYear);
  const paid = rows.filter(r => r.st === "paid"), owed = due(rows);
  const tp = stmtPaid(rows);
  const all = YEARS.map(y => { const r = stmtRows(u, y); return { y, sum: stmtPaid(r), p: r.filter(x => x.st === "paid"), d: r.filter(x => x.due > 0) }; })
    .filter(x => x.sum || x.d.length);
  return `<div class="mh"><h1>سجل المساهمين</h1><div style="display:flex;gap:8px;flex-wrap:wrap">${sel}${can("export_share") ? '<button class="btn bg" onclick="exportStatement()">📥 تصدير كصورة</button>' : ""}</div></div>
  <div class="sg">
    <div class="sc s"><span class="sl">المدفوع في ${stmtYear}</span><span class="sv s">${fm(tp)} ${C}</span></div>
    <div class="sc"><span class="sl">الأشهر المدفوعة</span><span class="sv">${paid.length}/12</span></div>
    <div class="sc ${owed ? "d" : ""}"><span class="sl">المتأخر</span><span class="sv ${owed ? "d" : ""}">${owed ? fm(owed) + " " + C : "لا يوجد"}</span></div>
  </div>
  <div class="card"><h3 style="font-size:15px;font-weight:700;margin-bottom:10px">كشف حساب ${esc(u.name)} — ${stmtYear}</h3>
  <div class="tw"><table><thead><tr><th>الشهر</th><th>الحالة</th><th>المبلغ</th><th>تاريخ الدفع</th></tr></thead>
  <tbody>${rows.map(r => `<tr><td>${r.name}</td><td style="color:${STMT_CLR[r.st]};font-weight:600">${STMT_LBL[r.st]}</td><td>${r.st === "before" || r.st === "future" ? "—" : fm(r.amount)}</td><td>${esc(r.date)}</td></tr>`).join("")}</tbody></table></div></div>
  <div class="card"><h3 style="font-size:15px;font-weight:700;margin-bottom:10px">ملخص كل السنوات</h3>
  ${all.length ? `<div class="tw"><table><thead><tr><th>السنة</th><th>المدفوع</th><th>أشهر مدفوعة</th><th>أشهر متأخرة</th></tr></thead>
  <tbody>${all.map(x => `<tr><td style="font-weight:600">${x.y}</td><td>${fm(x.sum)} ${C}</td><td>${x.p.length}</td><td style="${x.d.length ? "color:var(--danger)" : ""}">${x.d.length}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">لا توجد بيانات</div>'}</div>`;
}
function stmtSet() { stmtUid = Q("#stU").value; stmtYear = +Q("#stY").value; go("stmt"); }
