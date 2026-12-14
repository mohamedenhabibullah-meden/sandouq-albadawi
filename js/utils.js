"use strict";
/* دوال مساعدة عامة */

function gid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function fm(n) { return Number(n).toLocaleString("fr-FR"); }
function nw() { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1 }; }
function td() { return new Date().toISOString().slice(0, 10); }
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
  return fixed;
}

function showLoader(msg) { Q("#loader").classList.remove("hidden"); if (msg) Q(".loading-text").textContent = msg; }
function hideLoader() { Q("#loader").classList.add("hidden"); }
function showSync() { Q("#syncBar").classList.add("active"); }
function hideSync() { Q("#syncBar").classList.remove("active"); }

function ld(k, f) { try { const d = localStorage.getItem("sb_" + k); return d ? JSON.parse(d) : f; } catch { return f; } }
function sv(k, v) { try { localStorage.setItem("sb_" + k, JSON.stringify(v)); } catch {} }
function paLocal() { sv("users", U); sv("contribs", CO); sv("committees", CM); sv("expenses", EX); sv("emergencies", EM); sv("meetings", MT); }
