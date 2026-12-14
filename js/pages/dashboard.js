"use strict";
function pgD() {
  const { y, m } = nw(), b = bal(), tc = tCo(), te = tEx(), an = arrNow();
  const mc = CO.filter(c => c.year === y && c.month === m);
  const ae = EM.filter(e => e.status === "active");
  const rc = [...CO].filter(c => c && c.memberId).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 5);
  const re = [...EX].filter(e => e && e.desc !== undefined).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 5);
  const connStatus = API_URL ? '<span class="badge b-s">متصل بـ Google Sheets</span>' : '<span class="badge b-w">وضع محلي</span>';
  return `<div class="mh"><h1>لوحة التحكم</h1><div style="display:flex;gap:8px;align-items:center"><span class="chip">${MN[m - 1]} ${y}</span>${connStatus}</div></div>
  ${ae.length ? `<div class="alert al-d"><strong>تنبيه:</strong> يوجد ${ae.length} حالة مستعجلة نشطة</div>` : ""}
  <div class="sg">
    <div class="sc a"><span class="sl">رصيد الصندوق</span><span class="sv a">${fm(b)} <small style="font-size:13px">${C}</small></span></div>
    <div class="sc s"><span class="sl">إجمالي الوارد</span><span class="sv s">${fm(tc)}</span></div>
    <div class="sc d"><span class="sl">إجمالي الصادر</span><span class="sv d">${fm(te)}</span></div>
    <div class="sc"><span class="sl">الأعضاء</span><span class="sv">${activeMembers().length}</span></div>
    <div class="sc"><span class="sl">مساهمات الشهر</span><span class="sv">${mc.length}/${activeMembers().length}</span></div>
    <div class="sc ${an > 0 ? "d" : "s"}"><span class="sl">متأخرات الشهر</span><span class="sv ${an > 0 ? "d" : "s"}">${an}</span></div>
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px">
    <div class="card"><h3 style="font-size:14px;font-weight:600;margin-bottom:12px">آخر المساهمات</h3>
    ${rc.length ? `<div class="tw"><table><thead><tr><th>العضو</th><th>الشهر</th><th>المبلغ</th></tr></thead>
    <tbody>${rc.map(c => { const u = U.find(x => x.id === c.memberId); return `<tr><td>${esc(u ? u.name : "—")}</td><td>${MN[c.month - 1]} ${c.year}</td><td>${fm(c.amount)}</td></tr>`; }).join("")}</tbody></table></div>` : '<div class="empty">لا توجد مساهمات</div>'}</div>
    <div class="card"><h3 style="font-size:14px;font-weight:600;margin-bottom:12px">آخر المصروفات</h3>
    ${re.length ? `<div class="tw"><table><thead><tr><th>الوصف</th><th>المبلغ</th><th>التاريخ</th></tr></thead>
    <tbody>${re.map(e => `<tr><td>${esc(e.desc)}</td><td>${fm(e.amount)}</td><td>${esc(e.date || "—")}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">لا توجد مصروفات</div>'}</div>
  </div>`;
}
