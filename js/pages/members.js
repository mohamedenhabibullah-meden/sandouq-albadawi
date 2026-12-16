"use strict";
/* صفحة الأعضاء — التعطيل يحلّ محل الحذف الفعلي حتى لا تُفقد مساهماته القديمة */

function pgM() {
  return `<div class="mh"><h1>الأعضاء <span class="chip">${activeMembers().length}</span></h1>
  <div style="display:flex;gap:8px;flex-wrap:wrap">${searchBox("#mtab", "بحث عن عضو...")}${can("manage_mem") ? '<button class="btn bp" onclick="oAM()">+ إضافة عضو</button>' : ''}
  ${can("export_share") ? '<button class="btn bg" onclick="exportMembers()">📥 تصدير</button>' : ''}</div></div>
  ${U.length ? `<div class="card"><div class="tw"><table id="mtab">
  <thead><tr><th>#</th><th>الاسم</th><th>الهاتف</th><th>الانضمام</th><th>الدور</th><th>الحالة</th>${can("manage_mem") ? '<th>إجراءات</th>' : ''}</tr></thead>
  <tbody>${U.map((u, i) => { const ar = getArr(u.id); const disabled = u.active === false; return `<tr style="${disabled ? 'opacity:.55' : ''}"><td>${i + 1}</td><td style="font-weight:600">${esc(u.name)}</td><td style="direction:ltr;text-align:right">${esc(u.phone || "—")}</td>
  <td>${esc(u.joinDate || "—")}</td><td><span class="badge b-a">${esc(RN[u.role] || "عضو")}</span></td>
  <td>${disabled ? '<span class="badge b-d">معطّل</span>' : (ar.length > 0 ? `<span class="badge b-d">متأخر (${ar.length})</span>` : '<span class="badge b-s">منتظم</span>')}</td>
  ${can("manage_mem") ? `<td style="white-space:nowrap">${ar.length > 0 && !disabled && u.phone ? `<button class="btn bg bsm" title="تذكير واتساب" onclick="remindWA('${u.id}')">📱</button> ` : ""}<button class="btn bg bsm" onclick="oEM('${u.id}')">تعديل</button> ${u.id !== cu.id ? `<button class="btn bg bsm" style="color:var(--danger)" onclick="toggleMember('${u.id}')">${disabled ? "تفعيل" : "تعطيل"}</button>` : ""}</td>` : ""}</tr>`; }).join("")}</tbody></table></div></div>` : '<div class="card empty">لم يتم إضافة أعضاء</div>'}`;
}

function oAM() {
  if (!can("manage_mem")) return;
  oM(`<h2>إضافة عضو جديد</h2><form onsubmit="sM(event)">
  <div class="fg"><label>الاسم الكامل *</label><input id="mn" required></div>
  <div class="fg"><label>اسم المستخدم (للدخول) *</label><input id="mu" required></div>
  <div class="fg"><label>كلمة المرور *</label><input id="mp" type="password" value="1234"></div>
  <div class="fg"><label>رقم الهاتف</label><input id="mh" type="tel"></div>
  <div class="fg"><label>تاريخ الانضمام</label><input id="mj" type="date" value="${td()}"></div>
  <div class="fg"><label>الدور</label><select id="mr"><option value="member">عضو عادي</option><option value="conditions">لجنة معرفة الأحوال</option><option value="execution">لجنة التنفيذ</option><option value="external">اللجنة الخارجية</option><option value="admin">مسؤول النظام</option></select></div>
  <div class="fa"><button type="submit" class="btn bp">حفظ</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
async function sM(e) {
  e.preventDefault(); const n = Q("#mn").value.trim(), un = Q("#mu").value.trim(); if (!n || !un) return;
  if (U.find(x => x.username === un)) { alert("اسم المستخدم موجود"); return; }
  const rec = { id: gid(), name: n, username: un, phone: Q("#mh").value.trim(), joinDate: Q("#mj").value, role: Q("#mr").value, active: true };
  rec.password = await makePw(Q("#mp").value || "1234");
  U.push(rec); pa(); cM(); go("mem");
}
function oEM(id) {
  if (!can("manage_mem")) return; const u = U.find(x => x.id === id); if (!u) return;
  oM(`<h2>تعديل بيانات العضو</h2><form onsubmit="uM(event,'${id}')">
  <div class="fg"><label>الاسم الكامل</label><input id="mn" required value="${esc(u.name)}"></div>
  <div class="fg"><label>اسم المستخدم</label><input id="mu" required value="${esc(u.username)}"></div>
  <div class="fg"><label>كلمة المرور الجديدة</label><input id="mp" type="password"></div>
  <div class="fg"><label>الهاتف</label><input id="mh" type="tel" value="${esc(u.phone || "")}"></div>
  <div class="fg"><label>الانضمام</label><input id="mj" type="date" value="${esc(u.joinDate || "")}"></div>
  <div class="fg"><label>الدور</label><select id="mr">${["member", "conditions", "execution", "external", "admin"].map(r => `<option value="${r}" ${u.role === r ? "selected" : ""}>${RN[r]}</option>`).join("")}</select></div>
  <div class="fa"><button type="submit" class="btn bp">تحديث</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
async function uM(e, id) {
  e.preventDefault(); const u = U.find(x => x.id === id); if (!u) return;
  const nu = Q("#mu").value.trim(), name = Q("#mn").value.trim(), pw = Q("#mp").value;
  if (nu !== u.username && U.find(x => x.username === nu && x.id !== id)) { alert("اسم المستخدم موجود"); return; }
  const phone = Q("#mh").value.trim(), jd = Q("#mj").value, role = Q("#mr").value;
  if (pw) u.password = await makePw(pw);
  u.name = name; u.username = nu; u.phone = phone; u.joinDate = jd; u.role = role; pa(); cM(); go("mem");
}

/* تعطيل/تفعيل بدل الحذف الفعلي: الحذف كان يمسح مساهمات العضو من CO،
   فيتغيّر رصيد الصندوق وتقارير السنوات الماضية بأثر رجعي. التعطيل
   يُخرج العضو من قوائم الإضافة الجديدة فقط، ويُبقي سجله وتاريخه كاملَين. */
function toggleMember(id) {
  const u = U.find(x => x.id === id); if (!u) return;
  if (u.active === false) { u.active = true; pa(); go("mem"); return; }
  if (u.id === cu.id) { alert("لا يمكنك تعطيل حسابك الحالي"); return; }
  if (!confirm(`تعطيل "${u.name}"؟ ستبقى مساهماته وسجلّه محفوظين، ويمكن تفعيله مجدداً لاحقاً.`)) return;
  u.active = false; pa(); go("mem");
}
