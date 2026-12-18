"use strict";
function pgEm() {
  if (!can("view_emg")) return denied();
  const ac = EM.filter(e => e.status === "active"), cl = EM.filter(e => e.status === "closed");
  return `<div class="mh"><h1>الحالات المستعجلة</h1>${can("manage_emg") ? '<button class="btn bd" onclick="oAEm()">+ حالة مستعجلة جديدة</button>' : ""}</div>
  <p style="font-size:13px;color:var(--text-sec);margin-bottom:16px">لوائح الحالات المستعجلة — توزع على الأفراد المستعدين وتُجمع لتغطية كل حالة</p>
  ${ac.length ? `<h3 style="font-size:15px;font-weight:600;margin-bottom:10px;color:var(--danger)">النشطة (${ac.length})</h3>${ac.map(rEm).join("")}` : ""}
  ${cl.length ? `<h3 style="font-size:15px;font-weight:600;margin:20px 0 10px;color:var(--success)">المغلقة (${cl.length})</h3>${cl.map(rEm).join("")}` : ""}
  ${!EM.length ? '<div class="card empty">لا توجد حالات مسجلة</div>' : ""}`;
}
function rEm(em) {
  const col = em.don ? em.don.reduce((s, d) => s + d.amount, 0) : 0;
  const pct = em.target ? Math.min(100, Math.round(col / em.target * 100)) : 0;
  return `<div class="card" style="margin-bottom:12px">
  <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:8px">
    <div><h4 style="font-size:14px;font-weight:700">${esc(em.title)}</h4><p style="font-size:12px;color:var(--text-sec)">${esc(em.desc || "")}</p>
    <p style="font-size:12px;margin-top:4px"><strong>المستفيد:</strong> ${esc(em.ben || "—")} | <strong>التاريخ:</strong> ${esc(em.date || "—")}</p></div>
    <span class="badge ${em.status === "active" ? "b-d" : "b-s"}">${em.status === "active" ? "نشطة" : "مغلقة"}</span>
  </div>
  <div style="margin-top:10px"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>المُجمع: ${fm(col)} ${C}</span><span>المطلوب: ${fm(em.target || 0)} ${C}</span></div>
  <div class="pbar"><div style="width:${pct}%"></div></div></div>
  ${em.don && em.don.length ? `<div style="margin-top:10px"><div style="font-size:12px;font-weight:600;margin-bottom:4px">المساهمون (${shown(em.don).length})</div>
  <div class="tw"><table><thead><tr><th>الاسم</th><th>المبلغ</th><th>التاريخ</th>${can("manage_emg") ? "<th></th>" : ""}</tr></thead>
  <tbody>${em.don.map((d, i) => { if (isGone(d.mid)) return ""; const u = U.find(x => x.id === d.mid); return `<tr><td>${esc(u ? u.name : (d.name || "—"))}</td><td>${fm(d.amount)}</td><td>${esc(d.date || "—")}</td>${can("manage_emg") ? `<td style="white-space:nowrap"><button class="btn bg bsm" onclick="oEDn('${em.id}',${i})">تعديل</button> <button class="btn bg bsm" style="color:var(--danger)" onclick="dDn('${em.id}',${i})">حذف</button></td>` : ""}</tr>`; }).join("")}</tbody></table></div></div>` : ""}
  ${can("manage_emg") ? `<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
  <button class="btn bp bsm" onclick="oADn('${em.id}')">+ مساهمة</button>
  <button class="btn bg bsm" onclick="oEEm('${em.id}')">تعديل</button>
  ${em.status === "active" ? `<button class="btn bs bsm" onclick="clEm('${em.id}')">إغلاق</button>` : ""}
  <button class="btn bg bsm" style="color:var(--danger)" onclick="dlEm('${em.id}')">حذف</button></div>` : ""}</div>`;
}
function oAEm() {
  oM(`<h2>حالة مستعجلة جديدة</h2><form onsubmit="sEm(event)">
  <div class="fg"><label>العنوان *</label><input id="emt" required></div>
  <div class="fg"><label>الوصف</label><textarea id="emd" rows="2"></textarea></div>
  <div class="fg"><label>المستفيد</label><input id="emb"></div>
  <div class="fg"><label>المبلغ المطلوب</label><input id="ema" type="number" min="0"></div>
  <div class="fg"><label>التاريخ</label><input id="emdt" type="date" value="${td()}"></div>
  <div class="fa"><button type="submit" class="btn bd">إنشاء</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function sEm(e) { e.preventDefault(); EM.push({ id: gid(), title: Q("#emt").value.trim(), desc: Q("#emd").value.trim(), ben: Q("#emb").value.trim(), target: posNum(Q("#ema").value), date: Q("#emdt").value, status: "active", don: [], by: cu.id }); pa(); cM(); go("emg"); }
function oEEm(id) {
  if (!can("manage_emg")) return; const em = EM.find(x => x.id === id); if (!em) return;
  oM(`<h2>تعديل الحالة المستعجلة</h2><form onsubmit="uEm(event,'${id}')">
  <div class="fg"><label>العنوان *</label><input id="emt" required value="${esc(em.title)}"></div>
  <div class="fg"><label>الوصف</label><textarea id="emd" rows="2">${esc(em.desc || "")}</textarea></div>
  <div class="fg"><label>المستفيد</label><input id="emb" value="${esc(em.ben || "")}"></div>
  <div class="fg"><label>المبلغ المطلوب</label><input id="ema" type="number" min="0" value="${em.target || 0}"></div>
  <div class="fg"><label>التاريخ</label><input id="emdt" type="date" value="${esc(em.date || "")}"></div>
  <div class="fg"><label>الحالة</label><select id="ems"><option value="active" ${em.status === "active" ? "selected" : ""}>نشطة</option><option value="closed" ${em.status === "closed" ? "selected" : ""}>مغلقة</option></select></div>
  <div class="fa"><button type="submit" class="btn bp">تحديث</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function uEm(e, id) {
  e.preventDefault(); const em = EM.find(x => x.id === id); if (!em) return;
  em.title = Q("#emt").value.trim(); em.desc = Q("#emd").value.trim(); em.ben = Q("#emb").value.trim();
  em.target = +Q("#ema").value || 0; em.date = Q("#emdt").value; em.status = Q("#ems").value; stampEdit(em);
  pa(); cM(); go("emg");
}
function oADn(eid) {
  const members = activeMembers();
  oM(`<h2>إضافة مساهمة</h2><form onsubmit="sDn(event,'${eid}')">
  <div class="fg"><label>المساهم</label><select id="dnM"><option value="">مساهم خارجي</option>${members.map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join("")}</select></div>
  <div class="fg"><label>اسم المساهم (خارجي)</label><input id="dnN"></div>
  <div class="fg"><label>المبلغ *</label><input id="dnA" type="number" required min="1"></div>
  <div class="fg"><label>التاريخ</label><input id="dnD" type="date" value="${td()}"></div>
  <div class="fa"><button type="submit" class="btn bp">حفظ</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function sDn(e, eid) { e.preventDefault(); const em = EM.find(x => x.id === eid); if (!em) return; if (!em.don) em.don = []; const a = posNum(Q("#dnA").value); if (!a) { alert("أدخل مبلغاً صحيحاً أكبر من صفر"); return; } em.don.push({ mid: Q("#dnM").value, name: Q("#dnN").value.trim(), amount: a, date: Q("#dnD").value }); pa(); cM(); go("emg"); }
function oEDn(eid, i) {
  if (!can("manage_emg")) return; const em = EM.find(x => x.id === eid); const d = em && em.don[i]; if (!d) return;
  oM(`<h2>تعديل مساهمة</h2><form onsubmit="uDn(event,'${eid}',${i})">
  <div class="fg"><label>المبلغ *</label><input id="dnA" type="number" required min="1" value="${d.amount}"></div>
  <div class="fg"><label>التاريخ</label><input id="dnD" type="date" value="${esc(d.date || "")}"></div>
  <div class="fa"><button type="submit" class="btn bp">تحديث</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function uDn(e, eid, i) { e.preventDefault(); const em = EM.find(x => x.id === eid); const d = em && em.don[i]; if (!d) return; d.amount = posNum(Q("#dnA").value) || d.amount; d.date = Q("#dnD").value; stampEdit(em); pa(); cM(); go("emg"); }
function dDn(eid, i) { const em = EM.find(x => x.id === eid); if (!em || !em.don[i]) return; if (confirm("حذف هذه المساهمة؟")) { em.don.splice(i, 1); stampEdit(em); pa(); go("emg"); } }
function clEm(id) { const em = EM.find(x => x.id === id); if (em) { em.status = "closed"; pa(); go("emg"); } }
function dlEm(id) { if (confirm("حذف؟")) { tomb(id); EM = EM.filter(e => e.id !== id); pa(); go("emg"); } }
