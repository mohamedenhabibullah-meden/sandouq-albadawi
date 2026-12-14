"use strict";
/* التنقل بين الصفحات والنوافذ المنبثقة */

let cp = "dash";
function go(p) {
  cp = p; document.querySelectorAll(".ni").forEach(el => el.classList.toggle("active", el.dataset.p === p));
  const pg = { dash: pgD, mem: pgM, con: pgC, exp: pgE, com: pgCm, emg: pgEm, mtg: pgMt, acc: pgAcc, stmt: pgStmt, rpt: pgR, usr: pgU };
  const mc = Q("#mc");
  try {
    const html = (pg[p] || pgD)();
    mc.innerHTML = html || '<div class="card" style="margin:20px;padding:24px"><p>الصفحة فارغة</p></div>';
  } catch (e) {
    console.error("Page render error:", e);
    mc.innerHTML = '<div class="card" style="margin:20px;padding:24px"><h2 style="color:var(--danger);margin-bottom:12px">خطأ في تحميل الصفحة</h2><p>' + esc(e.message) + '</p></div>';
  }
  if (!mc.innerHTML || mc.innerHTML.trim() === "") {
    mc.innerHTML = '<div class="card" style="margin:20px;padding:24px"><p>تعذر عرض المحتوى</p></div>';
  }
  if (p === "con") setTimeout(fCon, 30);
  if (innerWidth < 769) tSb(false);
}
function tSb(f) { const sb = Q("#sb"), ov = Q("#ov"); const o = typeof f === "boolean" ? f : !sb.classList.contains("open"); sb.classList.toggle("open", o); ov.classList.toggle("show", o); }
function oM(h) { const b = Q("#mdb"); b.innerHTML = h; b.classList.toggle("wide", !!b.querySelector("#rptCapture")); Q("#mdl").hidden = false; }
function cM() { Q("#mdl").hidden = true; }

function initModalClose() {
  Q("#mdl").addEventListener("click", function (e) { if (e.target === this) cM(); });
}

window.addEventListener("error", function (e) {
  console.error("Global error:", e.message);
  const mc = Q("#mc");
  if (mc && (!mc.innerHTML || mc.innerHTML.trim() === "")) {
    mc.innerHTML = '<div class="card" style="margin:20px;padding:24px"><h2 style="color:var(--danger)">خطأ غير متوقع</h2><p>' + esc(e.message) + '</p></div>';
  }
});
