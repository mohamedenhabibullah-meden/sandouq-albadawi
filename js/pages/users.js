"use strict";
/* إدارة المستخدمين — لم تعد كلمات المرور تُعرض هنا؛ عرضها كان يكشفها
   لكل من يفتح هذه الصفحة أو يقرأ استجابة الـ API مباشرة. */
function pgU() {
  if (!can("manage_usr")) return denied();
  return `<div class="mh"><h1>إدارة المستخدمين</h1><button class="btn bp" onclick="oAM()">+ إضافة مستخدم</button></div>
  <div class="card"><div class="tw"><table><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الدور</th><th>الحالة</th><th>إجراءات</th></tr></thead>
  <tbody>${U.map(u => `<tr><td style="font-weight:600">${esc(u.name)}</td><td>${esc(u.username)}</td>
  <td><span class="badge b-a">${esc(RN[u.role])}</span></td><td>${u.active === false ? '<span class="badge b-d">معطّل</span>' : '<span class="badge b-s">فعّال</span>'}</td>
  <td><button class="btn bg bsm" onclick="oEM('${u.id}')">تعديل</button> ${u.id !== cu.id ? `<button class="btn bg bsm" style="color:var(--danger)" onclick="toggleMember('${u.id}')">${u.active === false ? "تفعيل" : "تعطيل"}</button>` : ""}</td></tr>`).join("")}</tbody></table></div></div>
  <div class="alert al-w" style="margin-top:16px"><strong>ملاحظة:</strong> لإعادة تعيين كلمة مرور عضو استخدم زر "تعديل" ثم أدخل كلمة مرور جديدة. كلمات المرور الحالية لا تُعرض لأي أحد لحمايتها.</div>
  <div class="card" style="margin-top:16px"><h3 style="font-size:14px;font-weight:600;margin-bottom:8px">النسخ الاحتياطي</h3>
  <p style="font-size:12px;color:var(--text-sec);margin-bottom:10px">النسخة الاحتياطية تحتوي كل البيانات (وكلمات المرور مجزّأة)، فاحفظها في مكان آمن.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="btn bp bsm" onclick="backupDownload()">💾 تنزيل نسخة احتياطية</button>
    <label class="btn bg bsm" style="cursor:pointer">♻️ استعادة من ملف<input type="file" accept=".json,application/json" style="display:none" onchange="backupRestore(this)"></label>
    <button class="btn bg bsm" onclick="csvDownload('contribs')">📄 المساهمات CSV</button>
    <button class="btn bg bsm" onclick="csvDownload('expenses')">📄 المصروفات CSV</button>
    <button class="btn bg bsm" onclick="csvDownload('members')">📄 الأعضاء CSV</button></div></div>
  ${API_URL ? `<div class="card" style="margin-top:16px"><h3 style="font-size:14px;font-weight:600;margin-bottom:8px">إعدادات Google Sheets</h3>
  <p style="font-size:12px;color:var(--text-sec);margin-bottom:8px">النظام متصل بـ Google Sheets. البيانات مشتركة بين جميع المستخدمين.</p>
  <button class="btn bp bsm" onclick="loadFromSheets().then(()=>go(cp))">🔄 تحديث من Sheets</button></div>`
      : `<div class="card" style="margin-top:16px;border:2px dashed var(--warning)"><h3 style="font-size:14px;font-weight:600;margin-bottom:8px;color:var(--warning)">⚠️ وضع محلي</h3>
  <p style="font-size:12px;color:var(--text-sec)">البيانات محفوظة في هذا المتصفح فقط. لربط النظام بـ Google Sheets وجعل البيانات مشتركة، اتبع دليل الإعداد.</p></div>`}`;
}

function downloadFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement("a");
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function backupDownload() {
  if (!can("manage_usr")) return;
  const data = { app: "sandouq-albadawi", v: 1, at: new Date().toISOString(), users: U, contribs: CO, expenses: EX, committees: CM, emergencies: EM, meetings: MT };
  downloadFile(`نسخة_احتياطية_${td()}.json`, JSON.stringify(data, null, 1), "application/json");
}
function backupRestore(inp) {
  if (!can("manage_usr")) return; const f = inp.files && inp.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (d.app !== "sandouq-albadawi" || !Array.isArray(d.users) || !d.users.some(u => u.id === cu.id)) throw new Error("ملف غير صالح أو لا يحتوي حسابك الحالي");
      if (!confirm(`استعادة النسخة؟ سيتم استبدال كل البيانات الحالية ببيانات النسخة (${d.at || ""}).`)) return;
      /* ما غاب عن النسخة يُعتبر محذوفاً حتى لا يعود من الخادم عند الدمج */
      const keep = { users: d.users, contribs: d.contribs, expenses: d.expenses, committees: d.committees, emergencies: d.emergencies, meetings: d.meetings };
      const cur = { users: U, contribs: CO, expenses: EX, committees: CM, emergencies: EM, meetings: MT };
      for (const k in cur) { const ids = new Set(safeArr(keep[k]).map(x => x && x.id)); cur[k].forEach(x => { if (x && !ids.has(x.id)) tomb(x.id); }); }
      U = safeArr(d.users).map(fixUser).filter(Boolean); CO = safeArr(d.contribs); EX = safeArr(d.expenses); CM = safeArr(d.committees); EM = safeArr(d.emergencies); MT = safeArr(d.meetings);
      cu = U.find(u => u.id === cu.id) || cu; pa(); toast("تمت الاستعادة", "ok"); go("usr");
    } catch (e) { toast("تعذّرت الاستعادة: " + e.message, "err"); }
  };
  r.readAsText(f); inp.value = "";
}
function csvCell(v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function csvDownload(kind) {
  if (!can("export_share")) return; const nm = id => { const u = U.find(x => x.id === id); return u ? u.name : ""; };
  const sets = {
    contribs: [["العضو", "السنة", "الشهر", "المبلغ", "تاريخ الدفع"], CO.map(c => [nm(c.memberId), c.year, c.month, c.amount, c.date])],
    expenses: [["الوصف", "المستفيد", "المبلغ", "التاريخ", "اللجنة", "ملاحظات"], EX.map(e => [e.desc, e.ben, e.amount, e.date, e.com, e.notes])],
    members: [["الاسم", "اسم المستخدم", "الهاتف", "الانضمام", "الدور", "فعّال"], U.map(u => [u.name, u.username, u.phone, u.joinDate, RN[u.role] || "", u.active === false ? "لا" : "نعم"])]
  }[kind]; if (!sets) return;
  /* BOM حتى يفتح Excel العربية بشكل صحيح */
  downloadFile(`${kind}_${td()}.csv`, "\ufeff" + [sets[0], ...sets[1]].map(r => r.map(csvCell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
}
