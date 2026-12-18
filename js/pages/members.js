"use strict";
/* صفحة الأعضاء — حذف العضو يُبقي مساهماته القديمة */

function pgM() {
  const list = memberList();
  return `<div class="mh"><h1>الأعضاء <span class="chip">${activeMembers().length}</span></h1>
  <div style="display:flex;gap:8px;flex-wrap:wrap">${searchBox("#mtab", "بحث عن عضو...")}${can("manage_mem") ? '<button class="btn bp" onclick="oAM()">+ إضافة عضو</button>' : ''}
  ${can("export_share") ? '<button class="btn bg" onclick="exportMembers()">📥 تصدير</button>' : ''}</div></div>
  ${list.length ? `<div class="card"><div class="tw"><table id="mtab">
  <thead><tr><th>#</th><th>الاسم</th>${can("manage_mem") ? "<th>الهاتف</th>" : ""}<th>الانضمام</th><th>الدور</th><th>الحالة</th>${can("manage_mem") ? '<th>إجراءات</th>' : ''}</tr></thead>
  <tbody>${list.map((u, i) => { const ar = getArr(u.id); const disabled = u.active === false; return `<tr style="${disabled ? 'opacity:.55' : ''}"><td>${i + 1}</td><td style="font-weight:600">${esc(u.name)}</td>${can("manage_mem") ? `<td style="direction:ltr;text-align:right">${esc(u.phone || "—")}</td>` : ""}
  <td>${esc(u.joinDate || "—")}</td><td><span class="badge b-a">${esc(RN[u.role] || "عضو")}</span></td>
  <td>${disabled ? '<span class="badge b-d">معطّل</span>' : (ar.length > 0 ? `<span class="badge b-d">متأخر (${ar.length})</span>` : '<span class="badge b-s">منتظم</span>')}</td>
  ${can("manage_mem") ? `<td style="white-space:nowrap">${ar.length > 0 && !disabled && u.phone ? `<button class="btn bg bsm" title="تذكير واتساب" onclick="remindWA('${u.id}')">📱</button> ` : ""}${canEditUser(u) ? `<button class="btn bg bsm" onclick="oEM('${u.id}')">تعديل</button> ` : ""}${memberActions(u)}</td>` : ""}</tr>`; }).join("")}</tbody></table></div></div>` : '<div class="card empty">لم يتم إضافة أعضاء</div>'}`;
}

function oAM() {
  if (!can("manage_mem")) return;
  oM(`<h2>إضافة عضو جديد</h2><form onsubmit="sM(event)">
  <div class="fg"><label>الاسم الكامل *</label><input id="mn" required></div>
  <div class="fg"><label>اسم المستخدم (للدخول) *</label><input id="mu" required></div>
  <div class="fg"><label>كلمة المرور *</label><input id="mp" type="password" value="1234"></div>
  <div class="fg"><label>رقم الهاتف</label><input id="mh" type="tel"></div>
  <div class="fg"><label>تاريخ الانضمام</label><input id="mj" type="date" value="${td()}"></div>
  <div class="fg"><label>الدور</label><select id="mr">${roleOptions("member")}</select></div>
  <div class="fa"><button type="submit" class="btn bp">حفظ</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
async function sM(e) {
  e.preventDefault(); const n = Q("#mn").value.trim(), un = Q("#mu").value.trim(); if (!n || !un) return;
  if (U.find(x => x.username === un && !isDeleted(x))) { alert("اسم المستخدم موجود"); return; }
  if (!allowedRoles().includes(Q("#mr").value)) { alert("لا تملك صلاحية تعيين هذا الدور"); return; }
  const rec = { id: gid(), name: n, username: un, phone: Q("#mh").value.trim(), joinDate: Q("#mj").value, role: Q("#mr").value, active: true };
  rec.password = await makePw(Q("#mp").value || "1234");
  U.push(rec); pa(); cM(); go("mem");
}
function oEM(id) {
  const u = U.find(x => x.id === id); if (!u || !canEditUser(u)) return;
  oM(`<h2>تعديل بيانات العضو</h2><form onsubmit="uM(event,'${id}')">
  <div class="fg"><label>الاسم الكامل</label><input id="mn" required value="${esc(u.name)}"></div>
  <div class="fg"><label>اسم المستخدم</label><input id="mu" required value="${esc(u.username)}"></div>
  <div class="fg"><label>كلمة المرور الجديدة</label><input id="mp" type="password"></div>
  <div class="fg"><label>الهاتف</label><input id="mh" type="tel" value="${esc(u.phone || "")}"></div>
  <div class="fg"><label>الانضمام</label><input id="mj" type="date" value="${esc(u.joinDate || "")}"></div>
  <div class="fg"><label>الدور</label><select id="mr"${u.id === cu.id && cu.role !== "admin" ? " disabled" : ""}>${roleOptions(u.role)}</select></div>
  <div class="fa"><button type="submit" class="btn bp">تحديث</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
async function uM(e, id) {
  e.preventDefault();
  /* التجزئة أولاً: المزامنة قد تستبدل السجلات أثناء الانتظار */
  const newPw = Q("#mp").value, hash = newPw ? await makePw(newPw) : "";
  const u = U.find(x => x.id === id); if (!u || !canEditUser(u)) return;
  const nu = Q("#mu").value.trim(), name = Q("#mn").value.trim();
  if (nu !== u.username && U.find(x => x.username === nu && x.id !== id && !isDeleted(x))) { alert("اسم المستخدم موجود"); return; }
  const phone = Q("#mh").value.trim(), jd = Q("#mj").value;
  /* غير المسؤول لا يغيّر دوره بنفسه ولا يعيّن دور المسؤول */
  const role = u.id === cu.id && cu.role !== "admin" ? u.role : Q("#mr").value;
  if (role !== u.role && !allowedRoles().includes(role)) { alert("لا تملك صلاحية تعيين هذا الدور"); return; }
  if (hash) u.password = hash;
  u.name = name; u.username = nu; u.phone = phone; u.joinDate = jd; u.role = role; stampEdit(u); pa(); cM(); go(cp);
}

/* زر الحذف، مع زر تفعيل لمن عُطّل سابقاً */
/* المسؤول يعدّل الجميع؛ غيره (اللجنة التنفيذية) لا يعدّل حسابات المسؤولين ولا يعيّن دور المسؤول */
function canEditUser(u) { return !!cu && can("manage_mem") && (cu.role === "admin" || u.role !== "admin"); }
function allowedRoles() { const r = ["member", "conditions", "execution", "external"]; return cu && cu.role === "admin" ? [...r, "admin"] : r; }
function roleOptions(sel) { const list = allowedRoles(); if (sel && !list.includes(sel) && RN[sel]) list.push(sel); return list.map(r => `<option value="${r}" ${sel === r ? "selected" : ""}>${RN[r]}</option>`).join(""); }
function memberActions(u) {
  if (u.id === cu.id || !canEditUser(u)) return "";
  return `${u.active === false ? `<button class="btn bg bsm" onclick="enableMember('${u.id}')">تفعيل</button> ` : ""}<button class="btn bg bsm" style="color:var(--danger)" onclick="deleteMember('${u.id}')">حذف</button>`;
}
function enableMember(id) {
  const u = U.find(x => x.id === id); if (!u || !canEditUser(u)) return;
  u.active = true; pa(); go(cp);
}
/* الحذف لا يمسح المساهمات من CO، حتى لا يتغيّر رصيد الصندوق وتقارير السنوات الماضية بأثر رجعي */
function deleteMember(id) {
  const u = U.find(x => x.id === id); if (!u || !canEditUser(u)) return;
  if (u.id === cu.id) { alert("لا يمكنك حذف حسابك الحالي"); return; }
  if (!confirm(`حذف "${u.name}" نهائياً من قائمة الأعضاء؟ ستبقى مساهماته السابقة باسمه في السجلات.`)) return;
  u.role = "deleted"; u.active = false;
  CM.forEach(c => { c.members = c.members.filter(m => m !== id); });
  pa(); go(cp);
}
