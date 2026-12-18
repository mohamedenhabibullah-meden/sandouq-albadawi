"use strict";
function pgCm() {
  return `<div class="mh"><h1>اللجان</h1></div>
  <div class="com-grid">
  ${CM.map(c => {
    const ms = c.members.map(mid => U.find(u => u.id === mid)).filter(u => u && !isDeleted(u));
    return `<div class="card"><h3 style="font-size:15px;font-weight:700;color:var(--accent);margin-bottom:4px">${esc(c.name)}</h3>
  <p style="font-size:12px;color:var(--text-sec);margin-bottom:14px">${esc(c.desc)}</p>
  <div style="font-size:12px;font-weight:600;margin-bottom:8px">الأعضاء (${ms.length})</div>
  ${ms.length ? ms.map(m => `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)"><span style="font-size:13px">${esc(m.name)}${m.active === false ? ' <span class="badge b-d">معطّل</span>' : ''}</span>
  ${can("manage_com") ? `<button class="btn bg bsm" style="color:var(--danger)" onclick="rFC('${c.id}','${m.id}')">إزالة</button>` : ""}</div>`).join("")
        : '<div style="font-size:12px;color:var(--text-sec);padding:8px 0">لم يتم تعيين أعضاء</div>'}
  ${can("manage_com") ? `<button class="btn bg" style="margin-top:10px;font-size:12px" onclick="aTC('${c.id}')">+ إضافة عضو</button>` : ""}</div>`;
  }).join("")}</div>`;
}
function aTC(cid) {
  const c = CM.find(x => x.id === cid); if (!c) return;
  const av = activeMembers().filter(u => !c.members.includes(u.id));
  if (!av.length) { alert("جميع الأعضاء الفعّالين مضافون بالفعل"); return; }
  oM(`<h2>إضافة عضو إلى ${esc(c.name)}</h2><form onsubmit="sTC(event,'${cid}')">
  <div class="fg"><label>اختر العضو</label><select id="tcm">${av.map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join("")}</select></div>
  <div class="fa"><button type="submit" class="btn bp">إضافة</button><button type="button" class="btn bg" onclick="cM()">إلغاء</button></div></form>`);
}
function sTC(e, cid) { e.preventDefault(); const mid = Q("#tcm").value; const c = CM.find(x => x.id === cid); if (c && !c.members.includes(mid)) c.members.push(mid); pa(); cM(); go("com"); }
function rFC(cid, mid) { const c = CM.find(x => x.id === cid); if (c) { c.members = c.members.filter(x => x !== mid); pa(); go("com"); } }
