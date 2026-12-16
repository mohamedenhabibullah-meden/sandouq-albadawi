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
  ${dashChart(y)}
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px">
    <div class="card"><h3 style="font-size:14px;font-weight:600;margin-bottom:12px">آخر المساهمات</h3>
    ${rc.length ? `<div class="tw"><table><thead><tr><th>العضو</th><th>الشهر</th><th>المبلغ</th></tr></thead>
    <tbody>${rc.map(c => { const u = U.find(x => x.id === c.memberId); return `<tr><td>${esc(u ? u.name : "—")}</td><td>${MN[c.month - 1]} ${c.year}</td><td>${fm(c.amount)}</td></tr>`; }).join("")}</tbody></table></div>` : '<div class="empty">لا توجد مساهمات</div>'}</div>
    <div class="card"><h3 style="font-size:14px;font-weight:600;margin-bottom:12px">آخر المصروفات</h3>
    ${re.length ? `<div class="tw"><table><thead><tr><th>الوصف</th><th>المبلغ</th><th>التاريخ</th></tr></thead>
    <tbody>${re.map(e => `<tr><td>${esc(e.desc)}</td><td>${fm(e.amount)}</td><td>${esc(e.date || "—")}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">لا توجد مصروفات</div>'}</div>
  </div>`;
}

/* رسم أعمدة بسيط: الوارد والصادر لكل شهر في السنة الحالية */
function dashChart(y) {
  const inn = [], out = [];
  for (let m = 1; m <= 12; m++) {
    inn.push(CO.filter(c => c.year === y && c.month === m).reduce((s, c) => s + c.amount, 0));
    out.push(EX.filter(e => e.date && new Date(e.date).getFullYear() === y && new Date(e.date).getMonth() + 1 === m).reduce((s, e) => s + e.amount, 0));
  }
  const mx = Math.max(1, ...inn, ...out);
  const h = v => Math.max(v ? 3 : 0, Math.round(v / mx * 100));
  return `<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px"><h3 style="font-size:14px;font-weight:600">الوارد والصادر شهرياً — ${y}</h3>
  <div style="display:flex;gap:12px;font-size:12px;color:var(--text-sec)"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--success);margin-left:4px"></i>الوارد</span><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--danger);margin-left:4px"></i>الصادر</span></div></div>
  <div style="display:flex;align-items:flex-end;gap:6px;height:140px;direction:rtl" role="img" aria-label="رسم بياني للوارد والصادر الشهري">
  ${MN.map((mn, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end" title="${mn}: وارد ${fm(inn[i])} / صادر ${fm(out[i])}">
    <div style="display:flex;align-items:flex-end;gap:2px;width:100%;flex:1;justify-content:center"><div style="width:42%;height:${h(inn[i])}%;background:var(--success);border-radius:3px 3px 0 0"></div><div style="width:42%;height:${h(out[i])}%;background:var(--danger);border-radius:3px 3px 0 0"></div></div>
    <span style="font-size:10px;color:var(--text-sec)">${i + 1}</span></div>`).join("")}</div></div>`;
}
