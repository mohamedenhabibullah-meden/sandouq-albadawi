"use strict";
/* التنقل بين الصفحات والنوافذ المنبثقة */

let cp = "dash";
/* التنقل مسجَّل في سجل المتصفح، فيعمل زر الرجوع في الهاتف مثل زر «رجوع» داخل الصفحة.
   navS يميّز جلسة الدخول الحالية، و navD عدد الصفحات التي يمكن الرجوع إليها. */
let navS = 0, navD = 0;
function navState() { return { s: navS, d: navD, p: cp }; }
function navReset() { navS = Date.now(); navD = 0; cp = "dash"; history.replaceState(navState(), ""); }
function go(p) {
  if (p !== cp) { cp = p; navD++; history.pushState(navState(), ""); }
  render(p);
}
function render(p) {
  cp = p; document.querySelectorAll(".ni").forEach(el => el.classList.toggle("active", el.dataset.p === p));
  const pg = { dash: pgD, mem: pgM, con: pgC, exp: pgE, com: pgCm, emg: pgEm, mtg: pgMt, acc: pgAcc, stmt: pgStmt, log: pgLog, rpt: pgR, usr: pgU };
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
  if (navD) mc.insertAdjacentHTML("afterbegin", '<button type="button" class="btn bg bsm btn-back" onclick="goBack()">→ رجوع</button>');
  if (p === "con") setTimeout(fCon, 30);
  if (innerWidth < 769) tSb(false);
}
function goBack() { history.back(); }
function onNavBack(e) {
  const st = e.state;
  if (!cu) { if (st && st.login) openLogin(true); else backToWelcome(true); return; }
  if (!Q("#mdl").hidden) { history.pushState(navState(), ""); if (!modalLock) cM(); return; } /* الرجوع يغلق النافذة أولاً */
  if (!st || st.s !== navS) { history.back(); return; } /* تخطّي ما قبل الدخول الحالي */
  navD = st.d; render(st.p);
}
addEventListener("popstate", onNavBack);
function tSb(f) { const sb = Q("#sb"), ov = Q("#ov"); const o = typeof f === "boolean" ? f : !sb.classList.contains("open"); sb.classList.toggle("open", o); ov.classList.toggle("show", o); }
let modalLock = false;
function oM(h) { modalLock = false; const b = Q("#mdb"); b.innerHTML = h; b.classList.toggle("wide", !!b.querySelector("#rptCapture")); Q("#mdl").hidden = false; }
function cM() { modalLock = false; Q("#mdl").hidden = true; }

function initModalClose() {
  Q("#mdl").addEventListener("click", function (e) { if (e.target === this && !modalLock) cM(); });
}

window.addEventListener("error", function (e) {
  console.error("Global error:", e.message);
  const mc = Q("#mc");
  if (mc && (!mc.innerHTML || mc.innerHTML.trim() === "")) {
    mc.innerHTML = '<div class="card" style="margin:20px;padding:24px"><h2 style="color:var(--danger)">خطأ غير متوقع</h2><p>' + esc(e.message) + '</p></div>';
  }
});

/* الوضع الداكن: يُحفظ في المتصفح ويتبع تفضيل النظام أول مرة */
function applyTheme(t) { document.documentElement.setAttribute("data-theme", t); const b = document.getElementById("themeBtn"); if (b) b.textContent = t === "dark" ? "☀️" : "🌙"; }
function toggleTheme() { const t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"; sv("theme", t); applyTheme(t); }
function initTheme() { applyTheme(ld("theme", null) || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")); }
