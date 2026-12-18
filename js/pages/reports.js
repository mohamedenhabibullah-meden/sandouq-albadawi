"use strict";
function pgR() {
  if (!can("view_rpt")) return denied();
  const { y } = nw();
  return `<div class="mh"><h1>التقارير</h1>
  <select id="rptYear" onchange="onRptYearChange()" class="sel">${YEARS.map(yr => `<option value="${yr}" ${yr === y ? "selected" : ""}>${yr}</option>`).join("")}</select></div>
  <div class="rpt-grid" id="rptGrid">
    <div class="rpt-card" onclick="rArr()"><h3>📋 تقرير المتأخرات</h3><p>جميع الأعضاء المتأخرين</p></div>
    <div class="rpt-card" onclick="rMon()"><h3>📅 التقرير الشهري</h3><p>ملخص شهر محدد</p></div>
    <div class="rpt-card" onclick="rAnn()"><h3>📊 التقرير السنوي</h3><p>ملخص شامل للسنة المختارة</p></div>
    <div class="rpt-card" onclick="rGen()"><h3>📈 التقرير العام</h3><p>ملخص شامل لجميع السنوات</p></div>
  </div><div id="rpt"></div>`;
}
function onRptYearChange() { Q("#rpt").innerHTML = ""; const rptGrid = Q("#rptGrid"); if (rptGrid) rptGrid.style.display = "grid"; }
function hideRptGrid() { const g = Q("#rptGrid"); if (g) g.style.display = "none"; }
function rArr() {
  hideRptGrid();
  const sy = Q("#rptYear") ? +Q("#rptYear").value : nw().y;
  const rows = activeMembers().map(u => { const a = getArr(u.id).filter(x => x.year === sy); return { u, a, t: due(a) }; }).filter(r => r.a.length > 0).sort((a, b) => b.a.length - a.a.length);
  const gt = rows.reduce((s, r) => s + r.t, 0);
  Q("#rpt").innerHTML = `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3 style="font-size:15px;font-weight:700">تقرير المتأخرات — ${sy}</h3>
  <div style="display:flex;gap:6px;flex-wrap:wrap">${can("manage_mem") ? '<button class="btn bs bsm" style="background:#25d366" onclick="remindNext()">📱 تذكير التالي</button>' : ""}${can("export_share") ? `<button class="btn bg bsm" onclick="exportArrears(${sy})">📥 تصدير كصورة</button>` : ''}</div></div>
  ${rows.length ? `<div class="alert al-d"><strong>إجمالي:</strong> ${fm(gt)} ${C} — <strong>${rows.length}</strong> عضو</div>
  <div class="tw"><table><thead><tr><th>العضو</th><th>الأشهر</th><th>المبلغ</th><th class="hm">التفاصيل</th><th>التذكير</th></tr></thead>
  <tbody>${rows.map(r => `<tr><td style="font-weight:600">${esc(r.u.name)}</td><td><span class="badge b-d">${r.a.length}</span></td>
  <td>${fm(r.t)} ${C}</td><td class="hm" style="font-size:11px">${esc(r.a.slice(0, 6).map(a => MN[a.month - 1] + " " + a.year).join("، ") + (r.a.length > 6 ? "..." : ""))}</td><td>${r.u.phone ? `<button class="btn bg bsm" onclick="remindWA('${r.u.id}')">📱 ${remindedThisMonth(r.u.id) ? "إعادة" : "تذكير"}</button>` : '<span style="font-size:11px;color:var(--text-sec)">لا رقم</span>'}${remindedOn(r.u.id) ? ` <span class="badge ${remindedThisMonth(r.u.id) ? "b-s" : "b-w"}">✓ ${esc(remindedOn(r.u.id))}</span>` : ""}</td></tr>`).join("")}</tbody></table></div>`
      : `<div class="empty" style="color:var(--success)">لا توجد متأخرات في ${sy}</div>`}</div>`;
}
function rMon() {
  hideRptGrid();
  const { m } = nw(); const sy = Q("#rptYear") ? +Q("#rptYear").value : nw().y;
  oM(`<h2>اختر الشهر</h2><form onsubmit="gMon(event)">
  <div class="fg"><label>السنة</label><select id="ry">${YEARS.map(yr => `<option value="${yr}" ${yr === sy ? "selected" : ""}>${yr}</option>`).join("")}</select></div>
  <div class="fg"><label>الشهر</label><select id="rm">${MN.map((mn, i) => `<option value="${i + 1}" ${i + 1 === m ? "selected" : ""}>${mn}</option>`).join("")}</select></div>
  <div class="fa"><button type="submit" class="btn bp">عرض</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function gMon(e) { e.preventDefault(); const y = +Q("#ry").value, m = +Q("#rm").value; cM(); showMon(y, m); }
/* التقرير المعروض حالياً، ليُعاد رسمه بعد تعديل مساهمة منه */
let lastRpt = null;
function showMon(y, m) {
  lastRpt = () => showMon(y, m);
  const mc = CO.filter(c => c.year === y && c.month === m), me = EX.filter(ex => inYM(ex.date, y, m));
  const tI = mc.reduce((s, c) => s + c.amount, 0), tO = me.reduce((s, e) => s + e.amount, 0);
  const unpaid = activeMembers().filter(u => !isPaid(u.id, y, m));
  Q("#rpt").innerHTML = `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3 style="font-size:15px;font-weight:700">تقرير ${MN[m - 1]} ${y}</h3>
  ${can("export_share") ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn bs bsm" style="background:#25d366" onclick="shareSummary(${y},${m})">📢 مشاركة الملخص في المجموعة</button><button class="btn bg bsm" onclick="exportMonthly(${y},${m})">📥 تصدير كصورة</button></div>` : ''}</div>
  <div class="sg">
    <div class="sc s"><span class="sl">الوارد</span><span class="sv s">${fm(tI)}</span></div>
    <div class="sc d"><span class="sl">الصادر</span><span class="sv d">${fm(tO)}</span></div>
    <div class="sc a"><span class="sl">الصافي</span><span class="sv a">${fm(tI - tO)}</span></div>
    <div class="sc"><span class="sl">نسبة التحصيل</span><span class="sv">${activeMembers().length ? Math.round(paidCount(y, m) / activeMembers().length * 100) : 0}%</span></div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:10px">
    <div><h4 style="font-size:13px;font-weight:600;color:var(--success);margin-bottom:6px">دفعوا (${memberCos(mc).length})</h4>
    ${memberCos(mc).map(c => { return `<div style="padding:3px 0;font-size:12px">${esc(payer(c))}</div>`; }).join("") || '<div style="font-size:12px;color:var(--text-sec)">—</div>'}</div>
    <div><h4 style="font-size:13px;font-weight:600;color:var(--danger);margin-bottom:6px">لم يدفعوا (${unpaid.length})</h4>
    ${unpaid.map(u => { const p = paidSum(u.id, y, m); return `<div style="padding:3px 0;font-size:12px">${esc(u.name)}${p ? ` (جزئي، المتبقي ${fm(A - p)})` : ""}</div>`; }).join("") || '<div style="font-size:12px;color:var(--success)">الكل دفع</div>'}</div>
  </div>${otherBox(mc, true)}</div>`;
}
function rAnn() {
  lastRpt = rAnn; hideRptGrid();
  const sy = Q("#rptYear") ? +Q("#rptYear").value : nw().y;
  const yc = CO.filter(c => c.year === sy), ye = EX.filter(e => inY(e.date, sy));
  const tI = yc.reduce((s, c) => s + c.amount, 0), tO = ye.reduce((s, e) => s + e.amount, 0);
  const bd = []; for (let m = 1; m <= 12; m++) { const mc = yc.filter(c => c.month === m), me = ye.filter(e => (ymd(e.date) || {}).m === m); bd.push({ mo: MN[m - 1], ci: mc.reduce((s, c) => s + c.amount, 0), co: me.reduce((s, e) => s + e.amount, 0), pc: memberCos(mc).length }); }
  Q("#rpt").innerHTML = `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3 style="font-size:15px;font-weight:700">التقرير السنوي ${sy}</h3>
  ${can("export_share") ? `<button class="btn bg bsm" onclick="exportAnnual(${sy})">📥 تصدير كصورة</button>` : ''}</div>
  <div class="sg">
    <div class="sc s"><span class="sl">إجمالي الوارد</span><span class="sv s">${fm(tI)}</span></div>
    <div class="sc d"><span class="sl">إجمالي الصادر</span><span class="sv d">${fm(tO)}</span></div>
    <div class="sc a"><span class="sl">الصافي</span><span class="sv a">${fm(tI - tO)}</span></div>
    <div class="sc"><span class="sl">المتوقع</span><span class="sv">${fm(activeMembers().length * A * 12)}</span></div>
  </div>
  <div class="tw"><table><thead><tr><th>الشهر</th><th>الوارد</th><th>الصادر</th><th>الصافي</th><th>المساهمون</th></tr></thead>
  <tbody>${bd.map(b => `<tr><td style="font-weight:600">${b.mo}</td><td style="color:var(--success)">${fm(b.ci)}</td><td style="color:var(--danger)">${fm(b.co)}</td><td>${fm(b.ci - b.co)}</td><td>${b.pc}/${activeMembers().length}</td></tr>`).join("")}</tbody></table></div>${otherBox(yc, true)}</div>`;
}
function rGen() {
  lastRpt = rGen; hideRptGrid();
  const tI = CO.reduce((s, c) => s + c.amount, 0), tO = EX.reduce((s, e) => s + e.amount, 0);
  const yd = YEARS.filter(y => CO.some(c => c.year === y) || EX.some(e => inY(e.date, y)));
  Q("#rpt").innerHTML = `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3 style="font-size:15px;font-weight:700">التقرير العام الشامل</h3>
  ${can("export_share") ? '<button class="btn bg bsm" onclick="exportGeneral()">📥 تصدير كصورة</button>' : ''}</div>
  <div class="sg">
    <div class="sc s"><span class="sl">إجمالي الوارد</span><span class="sv s">${fm(tI)}</span></div>
    <div class="sc d"><span class="sl">إجمالي الصادر</span><span class="sv d">${fm(tO)}</span></div>
    <div class="sc a"><span class="sl">الرصيد</span><span class="sv a">${fm(tI - tO)}</span></div>
    <div class="sc"><span class="sl">السنوات</span><span class="sv">${yd.length}</span></div>
  </div>
  ${yd.length ? `<div class="tw"><table><thead><tr><th>السنة</th><th>الوارد</th><th>الصادر</th><th>الصافي</th><th>المساهمات</th></tr></thead>
  <tbody>${yd.map(y => { const yc = CO.filter(c => c.year === y), ye = EX.filter(e => inY(e.date, y)); const yi = yc.reduce((s, c) => s + c.amount, 0), yo = ye.reduce((s, e) => s + e.amount, 0);
      return `<tr><td style="font-weight:600">${y}</td><td style="color:var(--success)">${fm(yi)}</td><td style="color:var(--danger)">${fm(yo)}</td><td>${fm(yi - yo)}</td><td>${shown(yc).length}</td></tr>`; }).join("")}</tbody></table></div>`
      : '<div class="empty">لا توجد بيانات</div>'}${otherBox(CO, true)}</div>`;
}
