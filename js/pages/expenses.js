"use strict";
function pgE() {
  const sorted = [...EX].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return `<div class="mh"><h1>المصروفات</h1><div style="display:flex;gap:8px;flex-wrap:wrap">${searchBox("#etab", "بحث في المصروفات...")}${can("add_exp") ? '<button class="btn bp" onclick="oAE()">+ تسجيل مصروف</button>' : ''}
  ${can("export_share") ? '<button class="btn bg" onclick="exportExpenses()">📥 تصدير</button>' : ''}</div></div>
  <div class="sg"><div class="sc d"><span class="sl">إجمالي المصروفات</span><span class="sv d">${fm(tEx())} ${C}</span></div>
  <div class="sc"><span class="sl">عدد العمليات</span><span class="sv">${EX.length}</span></div></div>
  ${sorted.length ? `<div class="card"><div class="tw"><table id="etab"><thead><tr><th>الوصف</th><th>المستفيد</th><th>المبلغ</th><th>التاريخ</th><th>اللجنة</th>${can("add_exp") ? '<th></th>' : ''}</tr></thead>
  <tbody>${sorted.map(e => `<tr><td>${esc(e.desc)}</td><td>${esc(e.ben || "—")}</td><td>${fm(e.amount)}</td><td>${esc(e.date || "—")}</td><td><span class="badge b-a">${esc(e.com || "—")}</span></td>
  ${can("add_exp") ? `<td style="white-space:nowrap"><button class="btn bg bsm" onclick="oAE('${e.id}')">تعديل</button> <button class="btn bg bsm" style="color:var(--danger)" onclick="dEx('${e.id}')">حذف</button></td>` : ""}</tr>`).join("")}</tbody></table></div></div>` : '<div class="card empty">لا توجد مصروفات</div>'}`;
}
function oAE(id) {
  if (!can("add_exp")) return;
  const x = id ? EX.find(e => e.id === id) : null; if (id && !x) return;
  const v = x || { desc: "", ben: "", amount: "", date: td(), com: "اللجنة التنفيذية", notes: "" };
  oM(`<h2>${x ? "تعديل مصروف" : "تسجيل مصروف"}</h2><form onsubmit="sEx(event,${x ? `'${x.id}'` : "null"})">
  <div class="fg"><label>الوصف *</label><input id="ed" required value="${esc(v.desc)}"></div>
  <div class="fg"><label>المستفيد</label><input id="eb" value="${esc(v.ben || "")}"></div>
  <div class="fg"><label>المبلغ *</label><input id="ea" type="number" required min="1" value="${v.amount}"></div>
  <div class="fg"><label>التاريخ</label><input id="edt" type="date" required value="${esc(v.date || td())}"></div>
  <div class="fg"><label>اللجنة</label><select id="ec">${["اللجنة التنفيذية", "لجنة معرفة الأحوال", "لجنة الشؤون الخارجية"].map(c => `<option value="${c}" ${v.com === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
  <div class="fg"><label>ملاحظات</label><textarea id="en" rows="2">${esc(v.notes || "")}</textarea></div>
  <div class="fa"><button type="submit" class="btn bp">${x ? "تحديث" : "حفظ"}</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function sEx(e, id) {
  e.preventDefault();
  const d = { desc: Q("#ed").value.trim(), ben: Q("#eb").value.trim(), amount: posNum(Q("#ea").value), date: Q("#edt").value || td(), com: Q("#ec").value, notes: Q("#en").value.trim() };
  if (!d.amount) { alert("أدخل مبلغاً صحيحاً أكبر من صفر"); return; }
  const old = id ? EX.find(t => t.id === id) : null, avail = bal() + (old ? old.amount : 0);
  if (d.amount > avail && d.amount > (old ? old.amount : 0) && !confirm(`المبلغ أكبر من رصيد الصندوق (${fm(avail)} ${C}). هل تريد المتابعة؟`)) return;
  if (id) { const x = EX.find(t => t.id === id); if (!x) return; Object.assign(x, d); stampEdit(x); }
  else EX.push({ id: gid(), ...d, by: cu.id });
  pa(); cM(); go("exp");
}
function dEx(id) { if (confirm("حذف؟")) { tomb(id); EX = EX.filter(e => e.id !== id); pa(); go("exp"); } }
