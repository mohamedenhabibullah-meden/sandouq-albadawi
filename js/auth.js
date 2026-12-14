"use strict";
/* تسجيل الدخول والصلاحيات */

let cu = null;

function openLogin() { Q("#WS").style.display = "none"; Q("#LS").style.display = "flex"; }

function login(e) {
  e.preventDefault();
  const un = Q("#lu").value.trim(), pw = Q("#lp").value;
  const u = U.find(x => x.username === un && x.password === pw);
  if (!u || u.active === false) { Q("#le").style.display = "block"; return; }
  cu = u; sv("session", u.id); enterApp();
}
function logout() { cu = null; localStorage.removeItem("sb_session"); Q("#app").hidden = true; Q("#LS").style.display = "flex"; Q("#lu").value = ""; Q("#lp").value = ""; Q("#le").style.display = "none"; }

function enterApp() {
  Q("#LS").style.display = "none"; Q("#app").hidden = false;
  Q("#ui").textContent = cu.name; Q("#rbdg").textContent = RN[cu.role] || "عضو";
  Q("#sbAv").textContent = cu.name.charAt(0);
  Q("#adnav").innerHTML = cu.role === "admin" ? `<div class="ns">إدارة النظام</div><button class="ni" data-p="usr" onclick="go('usr')"><span class="ni-icon">⚙️</span>إدارة المستخدمين</button>` : "";
  Q("#stmtnav").innerHTML = can("view_stmt") ? `<button class="ni" data-p="stmt" onclick="go('stmt')"><span class="ni-icon">📒</span>سجل المساهمين</button>` : "";
  go("dash");
}

function can(a) {
  if (!cu) return false; if (cu.role === "admin") return true;
  const p = { view_dash: 1, manage_mem: ["admin", "execution"], add_con: ["admin", "execution"], view_con: 1, add_exp: ["admin", "execution"], view_exp: 1, manage_com: ["admin"], manage_emg: ["admin", "execution", "conditions"], view_emg: 1, manage_mtg: ["admin", "execution"], view_rpt: ["admin", "execution", "conditions"], manage_usr: ["admin"], export_share: ["admin", "execution", "conditions", "external"], view_acc: 1, view_stmt: ["admin", "execution", "conditions"] };
  const v = p[a]; if (v === 1) return true; return (v || []).includes(cu.role);
}
function denied() { return '<div class="denied"><h2>غير مصرح</h2><p>ليس لديك صلاحية الوصول لهذه الصفحة</p></div>'; }
