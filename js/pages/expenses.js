"use strict";
function pgE() {
  const sorted = [...EX].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return `<div class="mh"><h1>المصروفات</h1><div style="display:flex;gap:8px">${can("add_exp") ? '<button class="btn bp" onclick="oAE()">+ تسجيل مصروف</button>' : ''}
  ${can("export_share") ? '<button class="btn bg" onclick="exportExpenses()">📥 تصدير</button>' : ''}</div></div>
  <div class="sg"><div class="sc d"><span class="sl">إجمالي المصروفات</span><span class="sv d">${fm(tEx())} ${C}</span></div>
  <div class="sc"><span class="sl">عدد العمليات</span><span class="sv">${EX.length}</span></div></div>
  ${sorted.length ? `<div class="card"><div class="tw"><table><thead><tr><th>الوصف</th><th>المستفيد</th><th>المبلغ</th><th>التاريخ</th><th>اللجنة</th>${can("add_exp") ? '<th></th>' : ''}</tr></thead>
  <tbody>${sorted.map(e => `<tr><td>${esc(e.desc)}</td><td>${esc(e.ben || "—")}</td><td>${fm(e.amount)}</td><td>${esc(e.date || "—")}</td><td><span class="badge b-a">${esc(e.com || "—")}</span></td>
  ${can("add_exp") ? `<td><button class="btn bg bsm" style="color:var(--danger)" onclick="dEx('${e.id}')">حذف</button></td>` : ""}</tr>`).join("")}</tbody></table></div></div>` : '<div class="card empty">لا توجد مصروفات</div>'}`;
}
function oAE() {
  if (!can("add_exp")) return;
  oM(`<h2>تسجيل مصروف</h2><form onsubmit="sEx(event)">
  <div class="fg"><label>الوصف *</label><input id="ed" required></div>
  <div class="fg"><label>المستفيد</label><input id="eb"></div>
  <div class="fg"><label>المبلغ *</label><input id="ea" type="number" required min="1"></div>
  <div class="fg"><label>التاريخ</label><input id="edt" type="date" value="${td()}"></div>
  <div class="fg"><label>اللجنة</label><select id="ec"><option value="لجنة التنفيذ">لجنة التنفيذ</option><option value="لجنة معرفة الأحوال">لجنة معرفة الأحوال</option><option value="اللجنة الخارجية">اللجنة الخارجية</option></select></div>
  <div class="fg"><label>ملاحظات</label><textarea id="en" rows="2"></textarea></div>
  <div class="fa"><button type="submit" class="btn bp">حفظ</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function sEx(e) { e.preventDefault(); EX.push({ id: gid(), desc: Q("#ed").value.trim(), ben: Q("#eb").value.trim(), amount: +Q("#ea").value, date: Q("#edt").value, com: Q("#ec").value, notes: Q("#en").value.trim(), by: cu.id }); pa(); cM(); go("exp"); }
function dEx(id) { if (confirm("حذف؟")) { EX = EX.filter(e => e.id !== id); pa(); go("exp"); } }
