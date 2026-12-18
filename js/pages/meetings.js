"use strict";
function pgMt() {
  const sorted = [...MT].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return `<div class="mh"><h1>الاجتماع السنوي</h1>${can("manage_mtg") ? '<button class="btn bp" onclick="oAMt()">+ اجتماع جديد</button>' : ""}</div>
  <p style="font-size:13px;color:var(--text-sec);margin-bottom:16px">الاجتماع السنوي لأسرة أهل البدوي — للتعارف وصلة الرحم ومناقشة قضايا الأسرة</p>
  ${sorted.length ? sorted.map(rMt).join("") : '<div class="card empty">لم يتم تسجيل اجتماعات</div>'}`;
}
function rMt(mt) {
  const col = mt.mc ? mt.mc.reduce((s, c) => s + c.amount, 0) : 0;
  const pct = mt.budget ? Math.min(100, Math.round(col / mt.budget * 100)) : 0;
  return `<div class="card" style="margin-bottom:14px">
  <div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:8px">
    <div><h3 style="font-size:16px;font-weight:700">${esc(mt.title)}</h3>
    <p style="font-size:12px;color:var(--text-sec);margin-top:2px">${mt.loc ? "المكان: " + esc(mt.loc) : ""} ${mt.date ? " | التاريخ: " + esc(mt.date) : ""}</p></div>
    <span class="badge ${mt.status === "upcoming" ? "b-w" : mt.status === "done" ? "b-s" : "b-a"}">${mt.status === "upcoming" ? "قادم" : mt.status === "done" ? "منتهي" : "جاري"}</span>
  </div>
  ${mt.agenda ? `<div style="margin-top:10px;font-size:13px"><strong>جدول الأعمال:</strong><br>${esc(mt.agenda).replace(/\n/g, "<br>")}</div>` : ""}
  <div style="margin-top:12px"><div style="font-size:13px;font-weight:600;margin-bottom:6px">لائحة المساهمة في تغطية الاجتماع</div>
  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>المُجمع: ${fm(col)} ${C}</span><span>الميزانية: ${fm(mt.budget || 0)} ${C}</span></div>
  <div class="pbar"><div style="width:${pct}%"></div></div></div>
  ${mt.mc && mt.mc.length ? `<div style="margin-top:8px"><div class="tw"><table><thead><tr><th>المساهم</th><th>المبلغ</th>${can("manage_mtg") ? "<th></th>" : ""}</tr></thead>
  <tbody>${mt.mc.map((c, i) => { if (isGone(c.mid)) return ""; const u = U.find(x => x.id === c.mid); return `<tr><td>${esc(u ? u.name : (c.name || "—"))}</td><td>${fm(c.amount)}</td>${can("manage_mtg") ? `<td><button class="btn bg bsm" onclick="oEMtC('${mt.id}',${i})">تعديل</button></td>` : ""}</tr>`; }).join("")}</tbody></table></div></div>` : ""}
  ${can("manage_mtg") ? `<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
  <button class="btn bp bsm" onclick="oMtC('${mt.id}')">+ مساهمة</button>
  <button class="btn bg bsm" onclick="tMtS('${mt.id}')">تغيير الحالة</button>
  <button class="btn bg bsm" style="color:var(--danger)" onclick="dMt('${mt.id}')">حذف</button></div>` : ""}</div>`;
}
function oAMt() {
  oM(`<h2>اجتماع سنوي جديد</h2><form onsubmit="sMt(event)">
  <div class="fg"><label>العنوان *</label><input id="mtt" required value="الاجتماع السنوي لأسرة أهل البدوي ${nw().y}"></div>
  <div class="fg"><label>التاريخ</label><input id="mtd" type="date"></div>
  <div class="fg"><label>المكان</label><input id="mtl"></div>
  <div class="fg"><label>الميزانية (${C})</label><input id="mtb" type="number" min="0"></div>
  <div class="fg"><label>جدول الأعمال</label><textarea id="mta" rows="4" placeholder="التعارف وصلة الرحم&#10;مراجعة الصندوق&#10;مناقشة قضايا الأسرة"></textarea></div>
  <div class="fa"><button type="submit" class="btn bp">إنشاء</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function sMt(e) { e.preventDefault(); MT.push({ id: gid(), title: Q("#mtt").value.trim(), date: Q("#mtd").value, loc: Q("#mtl").value.trim(), budget: posNum(Q("#mtb").value), agenda: Q("#mta").value.trim(), status: "upcoming", mc: [], by: cu.id }); pa(); cM(); go("mtg"); }
function oMtC(mid) {
  const members = activeMembers();
  oM(`<h2>مساهمة في الاجتماع</h2><form onsubmit="sMtC(event,'${mid}')">
  <div class="fg"><label>المساهم</label><select id="mcm">${members.map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join("")}</select></div>
  <div class="fg"><label>المبلغ *</label><input id="mca" type="number" required min="1"></div>
  <div class="fa"><button type="submit" class="btn bp">حفظ</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function sMtC(e, mid) { e.preventDefault(); const mt = MT.find(x => x.id === mid); if (!mt) return; const a = posNum(Q("#mca").value); if (!a) { alert("أدخل مبلغاً صحيحاً أكبر من صفر"); return; } mt.mc.push({ mid: Q("#mcm").value, amount: a, date: td() }); pa(); cM(); go("mtg"); }
function oEMtC(mid, i) {
  if (!can("manage_mtg")) return; const mt = MT.find(x => x.id === mid), c = mt && mt.mc[i]; if (!c) return;
  const list = memberList(), own = U.find(x => x.id === c.mid);
  if (own && !list.includes(own)) list.push(own);
  oM(`<h2>تعديل مساهمة</h2><form onsubmit="uMtC(event,'${mid}',${i})">
  <div class="fg"><label>المساهم</label><select id="mcm">${list.map(u => `<option value="${u.id}" ${u.id === c.mid ? "selected" : ""}>${esc(u.name)}</option>`).join("")}</select></div>
  <div class="fg"><label>المبلغ *</label><input id="mca" type="number" required min="1" step="any" value="${c.amount}"></div>
  <div class="fa"><button type="submit" class="btn bp">تحديث</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function uMtC(e, mid, i) { e.preventDefault(); const mt = MT.find(x => x.id === mid), c = mt && mt.mc[i]; const a = posNum(Q("#mca").value); if (!c || !a) return; c.mid = Q("#mcm").value; c.amount = a; stampEdit(mt); pa(); cM(); go("mtg"); }
function tMtS(mid) { const mt = MT.find(x => x.id === mid); if (!mt) return; mt.status = mt.status === "upcoming" ? "active" : mt.status === "active" ? "done" : "upcoming"; pa(); go("mtg"); }
function dMt(id) { if (confirm("حذف؟")) { tomb(id); MT = MT.filter(m => m.id !== id); pa(); go("mtg"); } }
