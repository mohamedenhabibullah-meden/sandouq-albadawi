"use strict";
function pgAcc() {
  if (!cu) return denied();
  const u = U.find(x => x.id === cu.id); if (!u) return '<div class="card empty">لم يتم العثور على حسابك</div>';
  const arr = getArr(u.id); const totalArr = arr.length * A;
  const paid = CO.filter(c => c.memberId === u.id); const totalPaid = paid.reduce((s, c) => s + c.amount, 0);
  const { y } = nw(); const yPaid = paid.filter(c => c.year === y);
  return `<div class="mh"><h1>حسابي</h1><div style="display:flex;gap:8px;align-items:center"><span class="chip">${esc(u.name)}</span><button class="btn bg bsm" onclick="oPw(false)">🔑 تغيير كلمة المرور</button></div></div>
  <div class="sg">
    <div class="sc ${arr.length === 0 ? "s" : "d"}"><span class="sl">الحالة</span><span class="sv ${arr.length === 0 ? "s" : "d"}">${arr.length === 0 ? "✓ منتظم" : "⚠ متأخر"}</span></div>
    <div class="sc a"><span class="sl">إجمالي مساهماتي</span><span class="sv a">${fm(totalPaid)} ${C}</span></div>
    <div class="sc"><span class="sl">مساهمات ${y}</span><span class="sv">${yPaid.length}/12</span></div>
    <div class="sc ${arr.length > 0 ? "d" : ""}"><span class="sl">المتأخرات</span><span class="sv ${arr.length > 0 ? "d" : ""}">${arr.length > 0 ? fm(totalArr) + " " + C : "لا يوجد"}</span></div>
  </div>
  ${arr.length > 0 ? `<div class="card" style="border-right:4px solid var(--danger)"><h3 style="font-size:15px;font-weight:700;color:var(--danger);margin-bottom:10px">الأشهر المتأخرة (${arr.length})</h3>
  <div class="tw"><table><thead><tr><th>الشهر</th><th>السنة</th><th>المبلغ</th></tr></thead>
  <tbody>${arr.map(a => `<tr><td>${MN[a.month - 1]}</td><td>${a.year}</td><td>${fm(A)} ${C}</td></tr>`).join("")}</tbody></table></div></div>` : ""}
  <div class="card"><h3 style="font-size:15px;font-weight:700;margin-bottom:10px">سجل مساهماتي</h3>
  ${paid.length ? `<div class="tw"><table><thead><tr><th>الشهر</th><th>السنة</th><th>المبلغ</th><th>تاريخ الدفع</th></tr></thead>
  <tbody>${[...paid].sort((a, b) => b.year - a.year || b.month - a.month).slice(0, 24).map(c => `<tr><td>${MN[c.month - 1]}</td><td>${c.year}</td><td>${fm(c.amount)}</td><td>${esc(c.date || "—")}</td></tr>`).join("")}</tbody></table></div>`
      : '<div class="empty">لا توجد مساهمات مسجلة</div>'}</div>
  <div class="card"><h3 style="font-size:14px;font-weight:600;margin-bottom:8px">معلومات الحساب</h3>
  <div style="display:grid;grid-template-columns:auto 1fr;gap:6px 16px;font-size:13px">
    <span style="color:var(--text-sec)">الاسم:</span><span style="font-weight:600">${esc(u.name)}</span>
    <span style="color:var(--text-sec)">اسم المستخدم:</span><span>${esc(u.username)}</span>
    <span style="color:var(--text-sec)">الهاتف:</span><span>${esc(u.phone || "—")}</span>
    <span style="color:var(--text-sec)">تاريخ الانضمام:</span><span>${esc(u.joinDate || "—")}</span>
    <span style="color:var(--text-sec)">الدور:</span><span class="badge b-a">${esc(RN[u.role] || "عضو")}</span>
  </div></div>`;
}
