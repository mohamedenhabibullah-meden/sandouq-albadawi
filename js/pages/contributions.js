"use strict";
function pgC() {
  const { y, m } = nw(); const ys = [...YEARS].sort((a, b) => b - a);
  return `<div class="mh"><h1>المساهمات</h1>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
    <select id="cY" onchange="fCon()" class="sel">${ys.map(yr => `<option value="${yr}" ${yr === y ? "selected" : ""}>${yr}</option>`).join("")}</select>
    <select id="cM" onchange="fCon()" class="sel"><option value="0">كل الشهور</option>${MN.map((mn, i) => `<option value="${i + 1}" ${i + 1 === m ? "selected" : ""}>${mn}</option>`).join("")}</select>
    ${searchBox("#ct", "بحث عن عضو...")}
    ${can("add_con") ? `<button class="btn bp" onclick="oAC()">+ تسجيل مساهمة</button><button class="btn bs" onclick="oBulk()">تسجيل جماعي</button><button class="btn bg" style="color:var(--danger)" onclick="oDelMany()">🗑 حذف جماعي</button>` : ""}
    ${can("export_share") ? `<button class="btn bg" onclick="exportContribs(+Q('#cY').value,+Q('#cM').value)">📥 تصدير</button>` : ''}
  </div></div>
  <div class="alert al-w">المساهمة الشهرية: <strong>${fm(A)} ${C}</strong> — تُستحق يوم 1 من كل شهر</div>
  <div id="ct"></div>`;
}
function fCon() {
  if (!Q("#cY") || !Q("#ct")) return; /* غادر المستخدم الصفحة قبل انتهاء المؤقّت */
  const y = +Q("#cY").value, m = +Q("#cM").value; let f = CO.filter(c => c.year === y); if (m > 0) f = f.filter(c => c.month === m); f.sort((a, b) => b.month - a.month);
  const t = f.reduce((s, c) => s + c.amount, 0);
  const vis = shown(f), hid = t - vis.reduce((s, c) => s + c.amount, 0);
  Q("#ct").innerHTML = `<div class="sg"><div class="sc a"><span class="sl">إجمالي الفترة</span><span class="sv a">${fm(t)} ${C}</span></div>
  <div class="sc"><span class="sl">عدد المساهمات</span><span class="sv">${vis.length}</span></div></div>
  ${hid ? `<p style="font-size:12px;color:var(--text-sec);margin-bottom:10px">الإجمالي يشمل ${fm(hid)} ${C} من أعضاء محذوفين.</p>` : ""}
  ${vis.length ? `<div class="card"><div class="tw"><table><thead><tr><th>العضو</th><th>الشهر</th><th>المبلغ</th><th>تاريخ الدفع</th><th class="act">إجراءات</th></tr></thead>
  <tbody>${vis.map(c => { return `<tr><td>${esc(payer(c))}</td><td>${MN[c.month - 1]} ${c.year}</td><td>${fm(c.amount)}</td><td>${esc(c.date || "—")}</td><td class="act">${can("export_share") ? `<button class="btn bg bsm" onclick="exportReceipt('${c.id}')">🧾</button> ` : ""}${can("add_con") ? `<button class="btn bg bsm" onclick="oEC('${c.id}')">تعديل</button> <button class="btn bg bsm" style="color:var(--danger)" onclick="dCo('${c.id}')">حذف</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div></div>` : '<div class="card empty">لا توجد مساهمات</div>'}`;
}
function oAC() {
  const members = activeMembers();
  if (!can("add_con")) return;
  const { y } = nw();
  oM(`<h2>تسجيل مساهمة</h2><form onsubmit="sCo(event)">
  <div class="fg"><label>العضو *</label><select id="cm" onchange="acKind()">${members.map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join("")}<option value="other">أخرى</option></select></div>
  <div class="fg" id="acOther" hidden><label>البيان *</label><input id="cn" maxlength="120" placeholder="مثال: لوحة لتعويض بعض المصروفات"></div>
  <div id="acMonthly">
  <div class="fg"><label>السنة</label><select id="cy" onchange="updMonthGrid('single')">${YEARS.map(yr => `<option value="${yr}" ${yr === y ? "selected" : ""}>${yr}</option>`).join("")}</select></div>
  <div class="fg"><label>اختر الأشهر</label><div id="sMonths" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px"></div></div>
  </div>
  <div class="fg"><label id="caL">المبلغ لكل شهر</label><input id="ca" type="number" value="${A}"></div>
  <div class="fg"><label>تاريخ الدفع</label><input id="cd" type="date" value="${td()}"></div>
  <div class="fa"><button type="submit" class="btn bp">حفظ</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
  setTimeout(acKind, 30);
}
/* "أخرى" تُخفي السنة والأشهر وتُظهر حقل البيان */
function acKind() {
  if (!Q("#cm")) return;
  const other = Q("#cm").value === "other";
  Q("#acOther").hidden = !other; Q("#acMonthly").hidden = other;
  Q("#caL").textContent = other ? "المبلغ *" : "المبلغ لكل شهر"; Q("#ca").value = other ? "" : A;
  if (!other) updMonthGrid('single');
}
function updMonthGrid(mode) {
  const mid = mode === 'single' ? Q("#cm").value : null;
  const y = +(mode === 'single' ? Q("#cy") : Q("#bkY")).value;
  const cont = Q(mode === 'single' ? "#sMonths" : "#bkMonths"); if (!cont) return;
  cont.innerHTML = MN.map((mn, i) => {
    const m = i + 1; const paid = mode === 'single' && mid ? isPaid(mid, y, m) : false;
    const part = mode === 'single' && mid && !paid ? paidSum(mid, y, m) : 0;
    return `<label style="display:flex;align-items:center;gap:6px;padding:6px 8px;border:1px solid var(--border);border-radius:8px;font-size:13px;cursor:${paid ? "not-allowed" : "pointer"};opacity:${paid ? 0.5 : 1};background:var(--bg-card)">
    <input type="checkbox" name="${mode === 'single' ? 'sMo' : 'bkMo'}" value="${m}" ${paid ? "disabled" : ""} style="width:16px;height:16px;accent-color:var(--accent)"> ${mn}${part ? ` <small>(دفع ${fm(part)})</small>` : ""}</label>`;
  }).join("");
}
function sCo(e) {
  e.preventDefault(); const mid = Q("#cm").value, y = +Q("#cy").value, a = posNum(Q("#ca").value); if (!mid) return; if (!a) { alert("أدخل مبلغاً صحيحاً أكبر من صفر"); return; }
  if (mid === "other") {
    const note = Q("#cn").value.trim(); if (!note) { alert("اكتب بيان المساهمة"); return; }
    const date = Q("#cd").value || td(), dm = ymd(date);
    CO.push({ id: gid(), memberId: "other:" + note, year: dm.y, month: dm.m, amount: a, date, by: cu.id });
    pa(); cM(); go("con"); setTimeout(fCon, 50); return;
  }
  const months = [...document.querySelectorAll('input[name="sMo"]:checked')].map(cb => +cb.value);
  if (!months.length) { alert("اختر شهراً واحداً على الأقل"); return; }
  const dupes = months.filter(m => isPaid(mid, y, m));
  if (dupes.length) { if (!confirm(`${dupes.length} شهر(أشهر) مسجلة مسبقاً. هل تريد إضافتها مجدداً؟`)) return; }
  const d = Q("#cd").value; months.forEach(m => { CO.push({ id: gid(), memberId: mid, year: y, month: m, amount: a, date: d, by: cu.id }); });
  pa(); cM(); go("con"); setTimeout(fCon, 50);
}
function oBulk() {
  if (!can("add_con")) return; const { y } = nw();
  oM(`<h2>تسجيل جماعي</h2><p style="font-size:13px;color:var(--text-sec);margin-bottom:12px">اختر السنة والأشهر ثم الأعضاء الذين دفعوا</p>
  <form onsubmit="sBulk(event)">
  <div class="fg"><label>السنة</label><select id="bkY" onchange="updBulkView()">${YEARS.map(yr => `<option value="${yr}" ${yr === y ? "selected" : ""}>${yr}</option>`).join("")}</select></div>
  <div class="fg"><label>اختر الأشهر</label><div id="bkMonths" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px"></div></div>
  <div class="fg"><label>الأعضاء</label><div id="bkMembers"></div></div>
  <div class="fa"><button type="submit" class="btn bp">تسجيل</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
  setTimeout(() => { updMonthGrid('bulk'); updBulkMembers(); }, 30);
}
function updBulkView() { updMonthGrid('bulk'); updBulkMembers(); }
function updBulkMembers() {
  const cont = Q("#bkMembers"); if (!cont) return;
  const members = activeMembers();
  cont.innerHTML = members.map(u => `<label style="display:flex;align-items:center;gap:8px;padding:6px 0;font-size:14px;cursor:pointer"><input type="checkbox" name="bk" value="${u.id}" style="width:18px;height:18px;accent-color:var(--accent)"> ${esc(u.name)}</label>`).join("") || '<div class="empty">لا يوجد أعضاء فعّالون</div>';
}
function sBulk(e) {
  e.preventDefault(); const y = +Q("#bkY").value, d = td();
  const months = [...document.querySelectorAll('input[name="bkMo"]:checked')].map(cb => +cb.value);
  const members = [...document.querySelectorAll('input[name="bk"]:checked')].map(cb => cb.value);
  if (!months.length) { alert("اختر شهراً واحداً على الأقل"); return; }
  if (!members.length) { alert("اختر عضواً واحداً على الأقل"); return; }
  let added = 0;
  members.forEach(mid => { months.forEach(m => { if (!isPaid(mid, y, m)) { CO.push({ id: gid(), memberId: mid, year: y, month: m, amount: A - paidSum(mid, y, m), date: d, by: cu.id }); added++; } }); });
  if (added === 0) alert("جميع المساهمات المحددة مسجلة مسبقاً");
  pa(); cM(); go("con"); setTimeout(fCon, 50);
}
function oEC(id) {
  if (!can("add_con")) return; const c = CO.find(x => x.id === id); if (!c) return;
  const other = isOther(c), list = memberList(), own = U.find(x => x.id === c.memberId);
  if (own && !list.includes(own)) list.push(own); /* مساهمة عضو محذوف تبقى باسمه */
  oM(`<h2>تعديل مساهمة</h2><form onsubmit="uCo(event,'${id}')">
  <div class="fg"><label>العضو *</label><select id="ecm" onchange="ecKind()">${list.map(u => `<option value="${u.id}" ${u.id === c.memberId ? "selected" : ""}>${esc(u.name)}</option>`).join("")}<option value="other" ${other ? "selected" : ""}>أخرى</option></select></div>
  <div class="fg" id="ecOther" ${other ? "" : "hidden"}><label>البيان *</label><textarea id="ecn" rows="2">${other ? esc(c.memberId.slice(6)) : ""}</textarea></div>
  <div id="ecMonthly" ${other ? "hidden" : ""}>
  <div class="fg"><label>السنة</label><select id="ecy">${YEARS.map(yr => `<option value="${yr}" ${yr === c.year ? "selected" : ""}>${yr}</option>`).join("")}</select></div>
  <div class="fg"><label>الشهر</label><select id="ecmo">${MN.map((mn, i) => `<option value="${i + 1}" ${i + 1 === c.month ? "selected" : ""}>${mn}</option>`).join("")}</select></div></div>
  <div class="fg"><label>المبلغ *</label><input id="eca" type="number" required min="1" step="any" value="${c.amount}"></div>
  <div class="fg"><label>تاريخ الدفع</label><input id="ecd" type="date" value="${esc(c.date || "")}"></div>
  <div class="fa"><button type="submit" class="btn bp">تحديث</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function ecKind() { const o = Q("#ecm").value === "other"; Q("#ecOther").hidden = !o; Q("#ecMonthly").hidden = o; }
function uCo(e, id) {
  e.preventDefault(); const c = CO.find(x => x.id === id); if (!c) return;
  const na = posNum(Q("#eca").value); if (!na) { alert("أدخل مبلغاً صحيحاً أكبر من صفر"); return; }
  const who = Q("#ecm").value, date = Q("#ecd").value;
  let mid = who, y = +Q("#ecy").value, m = +Q("#ecmo").value;
  if (who === "other") {
    const note = Q("#ecn").value.trim(); if (!note) { alert("اكتب بيان المساهمة"); return; }
    mid = "other:" + note; const d = ymd(date); y = d ? d.y : c.year; m = d ? d.m : c.month;
  } else if (CO.reduce((s, x) => x.id !== id && x.memberId === mid && x.year === y && x.month === m ? s + x.amount : s, 0) >= A) {
    if (!confirm("لهذا العضو مساهمة مسجلة في نفس الشهر. هل تريد المتابعة؟")) return;
  }
  Object.assign(c, { memberId: mid, year: y, month: m, amount: na, date }); stampEdit(c); pa(); cM();
  if (cp === "rpt" && lastRpt) lastRpt(); else fCon();
}
function dCo(id) { if (confirm("حذف هذه المساهمة؟")) { tomb(id); CO = CO.filter(c => c.id !== id); pa(); fCon(); } }

/* حذف جماعي: سنة كاملة أو أشهر محددة، لكل الأعضاء أو لعضو واحد */
function oDelMany() {
  if (!can("add_con")) return;
  const y = Q("#cY") ? +Q("#cY").value : nw().y;
  oM(`<h2>حذف جماعي للمساهمات</h2>
  <p style="font-size:13px;color:var(--text-sec);margin-bottom:12px">اختر السنة والأشهر (أو السنة كلها) والعضو، ثم تأكد من العدد قبل الحذف.</p>
  <form onsubmit="sDelMany(event)">
  <div class="fg"><label>السنة</label><select id="dmY" onchange="updDelMany()">${YEARS.map(yr => `<option value="${yr}" ${yr === y ? "selected" : ""}>${yr}</option>`).join("")}</select></div>
  <div class="fg"><label>العضو</label><select id="dmU" onchange="updDelMany()"><option value="">الكل</option>${memberList().map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join("")}<option value="other">أخرى</option></select></div>
  <div class="fg"><label>الأشهر</label>
    <div style="display:flex;gap:8px;margin:6px 0"><button type="button" class="btn bg bsm" onclick="dmAll(true)">تحديد السنة كلها</button><button type="button" class="btn bg bsm" onclick="dmAll(false)">إلغاء التحديد</button></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${MN.map((mn, i) => `<label style="display:flex;align-items:center;gap:6px;padding:6px 8px;border:1px solid var(--border);border-radius:8px;font-size:13px;cursor:pointer;background:var(--bg-card)"><input type="checkbox" name="dmMo" value="${i + 1}" onchange="updDelMany()" style="width:16px;height:16px;accent-color:var(--accent)"> ${mn}</label>`).join("")}</div></div>
  <div id="dmInfo" class="alert al-w" style="margin-top:10px"></div>
  <div class="fa"><button type="submit" id="dmBtn" class="btn bp" style="background:var(--danger)">حذف</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
  setTimeout(updDelMany, 30);
}
function dmSel() {
  const y = +Q("#dmY").value, uid = Q("#dmU").value;
  const ms = [...document.querySelectorAll('input[name="dmMo"]:checked')].map(cb => +cb.value);
  return { y, uid, ms, hit: shown(CO).filter(c => c.year === y && ms.includes(c.month) && (!uid || (uid === "other" ? isOther(c) : c.memberId === uid))) };
}
function dmAll(on) { document.querySelectorAll('input[name="dmMo"]').forEach(cb => cb.checked = on); updDelMany(); }
function updDelMany() {
  if (!Q("#dmInfo")) return; const { ms, hit } = dmSel();
  const t = hit.reduce((s, c) => s + c.amount, 0);
  Q("#dmInfo").innerHTML = ms.length ? `سيُحذف <strong>${hit.length}</strong> مساهمة بإجمالي <strong>${fm(t)} ${C}</strong>` : "لم تُحدَّد أشهر بعد";
  Q("#dmBtn").disabled = !hit.length;
}
function sDelMany(e) {
  e.preventDefault(); const { y, ms, hit } = dmSel();
  if (!hit.length) return;
  const all = ms.length === 12 ? `سنة ${y} كاملة` : `${ms.length} شهر(أشهر) من ${y}`;
  if (!confirm(`حذف ${hit.length} مساهمة (${all}) نهائياً؟ لا يمكن التراجع.`)) return;
  const ids = new Set(hit.map(c => c.id)); ids.forEach(id => tomb(id));
  CO = CO.filter(c => !ids.has(c.id)); pa(); cM(); fCon(); toast(`تم حذف ${hit.length} مساهمة`);
}
