"use strict";
/* تسجيل الدخول والصلاحيات */

let cu = null;

function openLogin(fromHistory) { if (!fromHistory) history.pushState({ login: true }, ""); Q("#WS").style.display = "none"; Q("#LS").style.display = "flex"; }
function backToWelcome(fromHistory) {
  if (!fromHistory && history.state && history.state.login) { history.back(); return; }
  Q("#LS").style.display = "none"; Q("#le").style.display = "none"; Q("#WS").style.display = "block"; }

async function login(e) {
  e.preventDefault();
  const un = Q("#lu").value.trim(), pw = Q("#lp").value;
  const u = U.find(x => x.username === un && !isDeleted(x));
  const ok = !!u && u.active !== false && await checkPw(pw, u.password);
  if (!ok) { Q("#le").style.display = "block"; return; }
  cu = u; sv("session", u.id); enterApp();
  if (pw === "1234") oPw(true); /* كلمة المرور الافتراضية: تغيير إجباري */
}
function logout() { cu = null; localStorage.removeItem("sb_session"); Q("#app").hidden = true; Q("#LS").style.display = "flex"; Q("#lu").value = ""; Q("#lp").value = ""; Q("#le").style.display = "none"; }

function enterApp() {
  Q("#LS").style.display = "none"; Q("#app").hidden = false;
  Q("#ui").textContent = cu.name; Q("#rbdg").textContent = RN[cu.role] || "عضو";
  Q("#sbAv").textContent = cu.name.charAt(0);
  const rb = Q('.ni[data-p="rpt"]'); if (rb) rb.hidden = !can("view_rpt");
  Q("#adnav").innerHTML = cu.role === "admin" ? `<div class="ns">إدارة النظام</div><button class="ni" data-p="usr" onclick="go('usr')"><span class="ni-icon">⚙️</span>إدارة المستخدمين</button><button class="ni" data-p="log" onclick="go('log')"><span class="ni-icon">🕘</span>سجل النشاط</button>` : "";
  Q("#stmtnav").innerHTML = can("view_stmt") ? `<button class="ni" data-p="stmt" onclick="go('stmt')"><span class="ni-icon">📒</span>سجل المساهمين</button>` : "";
  navReset(); go("dash");
  migratePasswords();
}

function can(a) {
  if (!cu) return false; if (cu.role === "admin") return true;
  const p = { view_dash: 1, manage_mem: ["admin", "execution"], add_con: ["admin", "execution"], view_con: 1, add_exp: ["admin", "execution"], view_exp: 1, manage_com: ["admin"], manage_emg: ["admin", "execution", "conditions"], view_emg: 1, manage_mtg: ["admin", "execution"], view_rpt: ["admin", "execution", "conditions"], manage_usr: ["admin"], export_share: ["admin", "execution", "conditions", "external"], view_acc: 1, view_stmt: ["admin", "execution", "conditions"] };
  const v = p[a]; if (v === 1) return true; return (v || []).includes(cu.role);
}
function denied() { return '<div class="denied"><h2>غير مصرح</h2><p>ليس لديك صلاحية الوصول لهذه الصفحة</p></div>'; }

/* تغيير كلمة المرور (إجباري عند الدخول بالكلمة الافتراضية) */
function oPw(force) {
  oM(`<h2>${force ? "يجب تغيير كلمة المرور الافتراضية" : "تغيير كلمة المرور"}</h2>
  ${force ? '<p style="font-size:13px;color:var(--text-sec);margin-bottom:12px">كلمة المرور الحالية معروفة للجميع (1234). اختر كلمة مرور جديدة قبل المتابعة.</p>' : ""}
  <form onsubmit="sPw(event)">
  <div class="fg"><label>كلمة المرور الجديدة (6 أحرف على الأقل)</label><input id="pw1" type="password" required minlength="6" autocomplete="new-password"></div>
  <div class="fg"><label>تأكيد كلمة المرور</label><input id="pw2" type="password" required minlength="6" autocomplete="new-password"></div>
  <div class="fa"><button type="submit" class="btn bp">حفظ</button>${force ? "" : '<button type="button" class="btn bg" onclick="cM()">إلغاء</button>'}</div></form>`);
  modalLock = !!force;
}
async function sPw(e) {
  e.preventDefault(); const a = Q("#pw1").value, b = Q("#pw2").value;
  if (a.length < 6) { toast("كلمة المرور قصيرة (6 أحرف على الأقل)", "err"); return; }
  if (a !== b) { toast("كلمتا المرور غير متطابقتين", "err"); return; }
  if (a === "1234") { toast("اختر كلمة مرور غير الافتراضية", "err"); return; }
  const hash = await makePw(a); cu.password = hash; stampEdit(cu); pa(); /* cu قد يتبدّل أثناء الانتظار */ cM(); toast("تم تغيير كلمة المرور", "ok");
}
