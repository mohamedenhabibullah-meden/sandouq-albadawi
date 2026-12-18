"use strict";
/* دوال مساعدة عامة */

function gid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function fm(n) { return Number(n).toLocaleString("fr-FR"); }
function nw() { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1 }; }
function td() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
/* قراءة السنة/الشهر من نص تاريخ YYYY-MM-DD بلا تحويل منطقة زمنية (new Date تُزيح الشهر في بعض المناطق) */
function ymd(s) { const m = /^(\d{4})-(\d{2})/.exec(String(s || "")); return m ? { y: +m[1], m: +m[2] } : null; }
function inY(s, y) { const d = ymd(s); return !!d && d.y === y; }
function inYM(s, y, m) { const d = ymd(s); return !!d && d.y === y && d.m === m; }
/* عدد صحيح موجب أو 0 إن كانت القيمة غير صالحة */
/* يحوّل amount النصي ("1000") إلى رقم؛ غير الصالح يبقى كما هو فيُستبعد */
function numAmt(o) { if (o && typeof o.amount === "string" && o.amount.trim() !== "" && Number.isFinite(Number(o.amount))) o.amount = Number(o.amount); return o; }
function posNum(v) { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; }
function Q(s) { return document.querySelector(s); }
function safeArr(v) { return Array.isArray(v) ? v : []; }

/* إصلاح XSS: أي نص قادم من المستخدم (اسم، وصف، ملاحظة...) يجب تنظيفه قبل
   إدراجه داخل innerHTML حتى لا يستطيع أحد كتابة <script> أو علامات HTML
   في اسمه أو في وصف مصروف ويكسر الصفحة أو ينفّذ كوداً. */
function esc(v) {
  if (v === null || v === undefined) return "";
  return String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function validUser(u) { return u && typeof u === "object" && u.id && u.name && u.username; }
function fixUser(u) {
  if (!validUser(u)) return null;
  const fixed = Object.assign({ password: "1234", phone: "", joinDate: "2026-01-01", role: "member" }, u);
  /* عضو معطّل (active:false) بدل حذفه فعلياً، حتى تبقى مساهماته وسجلّه محفوظين */
  if (fixed.active === undefined) fixed.active = true;
  /* الخادم لا يحفظ حقل active، فالدور "deleted" هو ما يبقى بعد التحميل */
  if (fixed.role === "deleted") fixed.active = false;
  return fixed;
}

function showLoader(msg) { Q("#loader").classList.remove("hidden"); if (msg) Q(".loading-text").textContent = msg; }
function hideLoader() { Q("#loader").classList.add("hidden"); }
function showSync() { Q("#syncBar").classList.add("active"); }
function hideSync() { Q("#syncBar").classList.remove("active"); }

function ld(k, f) { try { const d = localStorage.getItem("sb_" + k); return d ? JSON.parse(d) : f; } catch { return f; } }
function sv(k, v) { try { localStorage.setItem("sb_" + k, JSON.stringify(v)); } catch {} }
function paLocal() { sv("users", U); sv("contribs", CO); sv("committees", CM); sv("expenses", EX); sv("emergencies", EM); sv("meetings", MT); }

/* ===== شواهد الحذف (tombstones) =====
   عند الحفظ نجلب النسخة البعيدة وندمجها مع المحلية؛ بدون هذه القائمة كان أي عنصر
   حذفناه محلياً يعود من النسخة البعيدة. نحفظ معرّفات المحذوفات ونستبعدها عند الدمج. */
let TOMB = new Set(safeArr(ld("tomb", [])));
function tomb(id) { TOMB.add(id); sv("tomb", [...TOMB]); }
function untomb(ids) { ids.forEach(id => TOMB.delete(id)); sv("tomb", [...TOMB]); }
function notTomb(arr) { return safeArr(arr).filter(x => !(x && TOMB.has(x.id))); }

/* ===== كلمات المرور: PBKDF2-SHA256 بملح عشوائي لكل مستخدم، صيغة p1$salt$hash ===== */
const PW_PREFIX = "p1$";
const hasCrypto = () => typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined";
const toHex = b => [...b].map(x => x.toString(16).padStart(2, "0")).join("");
const fromHex = h => new Uint8Array((h.match(/../g) || []).map(x => parseInt(x, 16)));
async function pbkdf2(pw, saltHex) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromHex(saltHex), iterations: 100000, hash: "SHA-256" }, key, 256);
  return toHex(new Uint8Array(bits));
}
function isHashed(s) { return typeof s === "string" && s.startsWith(PW_PREFIX); }
async function makePw(pw) {
  if (!hasCrypto()) return pw; /* متصفح بلا دعم: نبقيها كما هي بدل أن نفقدها */
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return PW_PREFIX + salt + "$" + await pbkdf2(pw, salt);
}
async function checkPw(pw, stored) {
  if (!isHashed(stored)) return String(stored) === pw;
  if (!hasCrypto()) return false;
  const [, salt, hash] = stored.split("$");
  return (await pbkdf2(pw, salt)) === hash;
}
/* تحويل أي كلمات مرور قديمة (نص صريح) إلى تجزئة مرة واحدة */
let migrating = false;
async function migratePasswords() {
  if (migrating || !hasCrypto()) return; migrating = true;
  try {
    let changed = false;
    for (const u of U) if (u && u.password != null && !isHashed(u.password)) { u.password = await makePw(String(u.password)); changed = true; }
    if (changed) pa();
  } finally { migrating = false; }
}

/* إشعار صغير بدل alert */
function toast(msg, type) {
  let box = document.getElementById("toasts");
  if (!box) { box = document.createElement("div"); box.id = "toasts"; document.body.appendChild(box); }
  const t = document.createElement("div"); t.className = "toast " + (type || ""); t.textContent = msg; box.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}

/* يسجّل من عدّل السجل ومتى (يظهر في سجل النشاط) */
function stampEdit(o) { if (o && typeof cu !== "undefined" && cu) { o.upBy = cu.id; o.upAt = new Date().toISOString().slice(0, 16).replace("T", " "); } }

/* بحث فوري داخل جدول معروض: يُخفي الصفوف التي لا تحوي النص */
function fRows(inp, scope) {
  const q = inp.value.trim().toLowerCase();
  document.querySelectorAll(scope + " tbody tr").forEach(tr => { tr.style.display = !q || tr.textContent.toLowerCase().includes(q) ? "" : "none"; });
}
function searchBox(scope, ph) { return `<input type="search" placeholder="${ph || "بحث..."}" oninput="fRows(this,'${scope}')" class="sel" style="min-width:160px">`; }

/* علامة "فُتح التذكير": تُحفظ على هذا الجهاز فقط (لا تتزامن)، ولا يمكن للتطبيق معرفة إن أُرسلت الرسالة فعلاً */
function remindedOn(uid) { return (ld("reminded", {}) || {})[uid] || ""; }
function markReminded(uid) { const r = ld("reminded", {}) || {}; r[uid] = td(); sv("reminded", r); }
/* هل فُتح تذكير هذا العضو في الشهر الحالي؟ */
function remindedThisMonth(uid) { const d = ymd(remindedOn(uid)), n = nw(); return !!d && d.y === n.y && d.m === n.m; }

/* تذكير واتساب لعضو متأخر */
function remindWA(uid) {
  const u = U.find(x => x.id === uid); if (!u) return;
  let ph = String(u.phone || "").replace(/[^\d+]/g, "").replace(/^\+/, "").replace(/^00/, "");
  if (!ph) { toast("لا يوجد رقم هاتف لهذا العضو", "err"); return; }
  const ar = getArr(uid); if (!ar.length) { toast("لا توجد متأخرات لهذا العضو", "ok"); return; }
  const list = ar.slice(0, 6).map(a => MN[a.month - 1] + " " + a.year).join("، ") + (ar.length > 6 ? "..." : "");
  const msg = `السلام عليكم ${u.name}،\nتذكير ودّي من صندوق أسرة أهل البدوي: عليكم ${ar.length} شهر متأخر، بمبلغ ${due(ar)} (${C}): ${list}.\nجزاكم الله خيراً.`;
  window.open("https://wa.me/" + ph + "?text=" + encodeURIComponent(msg), "_blank");
  markReminded(uid);
  if (typeof cp !== "undefined" && cp === "rpt" && Q("#rpt") && Q("#rpt").innerHTML.includes("تقرير المتأخرات")) rArr();
}
/* يفتح تذكير أول متأخر لم يُذكَّر هذا الشهر (ممن لديهم رقم) */
function remindNext() {
  const sy = Q("#rptYear") ? +Q("#rptYear").value : nw().y;
  const next = activeMembers().find(u => u.phone && !remindedThisMonth(u.id) && getArr(u.id).some(x => x.year === sy));
  if (!next) { toast("تم فتح تذكير كل المتأخرين هذا الشهر", "ok"); return; }
  remindWA(next.id);
}
