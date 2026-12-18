"use strict";
/* تحميل وحفظ البيانات (Google Sheets أو localStorage) */

let U = [], CO = [], CM = [], EX = [], EM = [], MT = [];

function defs() {
  const u = [{ id: "u1", name: "محمدن محمد البدوي", username: "محمدن", password: "1234", role: "admin", phone: "", joinDate: "2026-01-01", active: true }];
  const co = [];
  for (let m = 1; m <= 7; m++) co.push({ id: gid(), memberId: "u1", year: 2026, month: m, amount: A, date: `2026-${String(m).padStart(2, "0")}-01`, by: "system" });
  const cm = [
    { id: "c1", name: "لجنة معرفة الأحوال", role: "conditions", desc: "متابعة أحوال الأسر ومعرفة الحالات الطارئة وإبلاغ اللجنة التنفيذية", members: [] },
    { id: "c2", name: "اللجنة التنفيذية", role: "execution", desc: "إدارة الصرف واتخاذ القرارات المالية وتنفيذ أوامر الصندوق", members: [] },
    { id: "c3", name: "لجنة الشؤون الخارجية", role: "external", desc: "إدارة العلاقات الخارجية مع باقي الأهل والعائلات", members: [] }
  ];
  return { u, co, cm };
}

const KINDS = ["users", "contribs", "committees", "expenses", "emergencies", "meetings"];
function allData() { return { users: U, contribs: CO, committees: CM, expenses: EX, emergencies: EM, meetings: MT }; }
function setData(d) { U = d.users; CO = d.contribs; CM = d.committees; EX = d.expenses; EM = d.emergencies; MT = d.meetings; if (typeof cu !== "undefined" && cu) cu = U.find(u => u.id === cu.id) || cu; }

/* أسماء قديمة محفوظة في البيانات تُعرض بالأسماء الجديدة */
function renameOld(s) {
  if (typeof s !== "string") return s;
  return s.replace(/(?<!ال)لجنة التنفيذ(?!ية)/g, "اللجنة التنفيذية").replace(/اللجنة الخارجية/g, "لجنة الشؤون الخارجية").replace(/أسرة البدوي/g, "أسرة أهل البدوي");
}

/* تنظيف البيانات القادمة من الخادم أو من التخزين المحلي بنفس الطريقة */
function normalize(d) {
  d = d || {};
  const nd = v => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) ? new Date(v).toISOString().slice(0, 10) : v;
  const fixRow = o => { if (!o || typeof o !== "object") return o; for (const k of ["date", "joinDate"]) if (k in o) o[k] = nd(o[k]); for (const k of ["password", "username", "phone", "id", "memberId"]) if (k in o && o[k] !== "" && o[k] != null) o[k] = String(o[k]); return o; };
  for (const k of KINDS) safeArr(d[k]).forEach(fixRow);
  const cm = safeArr(d.committees).filter(c => c && c.id && c.name); cm.forEach(c => { c.name = renameOld(c.name); c.desc = renameOld(c.desc); if (!Array.isArray(c.members)) c.members = []; });
  const em = safeArr(d.emergencies).filter(e => e && e.id); em.forEach(e => { if (!Array.isArray(e.don)) e.don = []; });
  const mt = safeArr(d.meetings).filter(m => m && m.id); mt.forEach(m => { m.title = renameOld(m.title); if (!Array.isArray(m.mc)) m.mc = []; });
  return {
    users: safeArr(d.users).map(fixUser).filter(Boolean),
    contribs: safeArr(d.contribs).map(numAmt).filter(c => c && c.id && c.memberId && typeof c.amount === "number"),
    committees: cm,
    expenses: safeArr(d.expenses).map(numAmt).filter(e => e && e.id && typeof e.amount === "number").map(e => { e.com = renameOld(e.com); return e; }),
    emergencies: em, meetings: mt
  };
}

/* ===== المزامنة =====
   BASE = آخر نسخة معروفة من الخادم (نص كل سجل حسب معرّفه). السجل المحلي "معدَّل" إذا اختلف عنها.
   عند الدمج: نأخذ نسخة الخادم، إلا ما عدّله هذا الجهاز فتطغى نسخته. وما غاب عن الخادم ولم يُعدَّل
   هنا يُعتبر محذوفاً من جهاز آخر فلا نعيده. هكذا لا يمحو جهاز بنسخة قديمة تعديلات غيره ولا يعيد محذوفاته. */
let BASE = ld("base", null);
/* بصمة سجل لا تتأثر بترتيب الحقول */
function sig(x) { return JSON.stringify(x, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(n => [n, v[n]])) : v); }
function baseOf(d) { const b = {}; for (const k of KINDS) { b[k] = {}; safeArr(d[k]).forEach(x => { if (x && x.id) b[k][x.id] = sig(x); }); } return b; }
function isDirty(k, x) { return !BASE || !BASE[k] || BASE[k][x.id] !== sig(x); }
function hasDirty() { const d = allData(); return KINDS.some(k => safeArr(d[k]).some(x => x && x.id && isDirty(k, x))); }
function mergeKind(k, remote, local) {
  const out = [], seen = new Set(), loc = new Map();
  safeArr(local).forEach(x => { if (x && x.id) loc.set(x.id, x); });
  notTomb(remote).forEach(r => { if (!r || !r.id || seen.has(r.id)) return; seen.add(r.id); const l = loc.get(r.id); out.push(l && isDirty(k, l) ? l : r); });
  loc.forEach(l => { if (!seen.has(l.id) && !TOMB.has(l.id) && isDirty(k, l)) out.push(l); });
  return out;
}
function mergeAll(remote) { const loc = allData(), out = {}; for (const k of KINDS) out[k] = mergeKind(k, remote[k], loc[k]); return out; }
function setBase(b) { BASE = b; sv("base", b); }

async function fetchRemote() {
  const res = await fetch(API_URL + "?action=load");
  const json = await res.json();
  if (!json || !json.success || !json.data) throw new Error("استجابة غير صالحة من الخادم");
  return normalize(json.data);
}

async function loadFromSheets() {
  if (!API_URL) return false;
  try {
    const remote = await fetchRemote();
    if (!remote.users.length) {
      /* الخادم فارغ: نرفع ما على هذا الجهاز إن وُجد، وإلا البيانات الافتراضية */
      if (!U.length) { const def = defs(); setData({ users: def.u, contribs: def.co, committees: def.cm, expenses: [], emergencies: [], meetings: [] }); }
      setBase(baseOf({}));
      await saveToSheets();
      return true;
    }
    /* أول تشغيل بعد التحديث (لا BASE): نثق بالخادم كما كان التطبيق يفعل سابقاً */
    const trusted = {}; for (const k of KINDS) trusted[k] = notTomb(remote[k]);
    setData(BASE ? mergeAll(remote) : trusted);
    setBase(baseOf(remote));
    paLocal();
    if (hasDirty() || TOMB.size) saveToSheets(); /* تعديلات أو محذوفات بقيت من جلسة سابقة بلا اتصال */
    return true;
  } catch (e) { console.error("Sheets load error:", e); return false; }
}

/* حفظ واحد في كل مرة: إن جاء طلب حفظ أثناء حفظ جارٍ نؤجله ونعيده بعده،
   حتى لا يتداخل طلبان من نفس الجهاز ويمحو أحدهما الآخر. */
let saving = false, savePending = false;
async function saveToSheets() {
  paLocal();
  if (!API_URL) return;
  if (saving) { savePending = true; return; }
  saving = true; showSync();
  try { do { savePending = false; if (!(await doSave())) break; } while (savePending); }
  finally { saving = false; hideSync(); }
}
async function doSave() {
  try {
    /* لا نرسل أبداً دون جلب أحدث نسخة أولاً: الإرسال الأعمى كان يمحو تعديلات الآخرين */
    const remote = await fetchRemote();
    const merged = mergeAll(remote), dead = [...TOMB]; setData(merged); paLocal(); setBase(baseOf(remote));
    const sent = baseOf(merged), body = JSON.stringify(merged);
    const res = await fetch(API_URL + "?action=save", { method: "POST", headers: { "Content-Type": "text/plain" }, body });
    let ok = true;
    try { const j = await res.json(); ok = !(j && (j.success === false || j.error)); } catch { ok = res.ok !== false; }
    if (!ok) throw new Error("رفض الخادم الحفظ");
    setBase(sent);
    untomb(dead); /* وصل الحذف إلى الخادم فلا حاجة لشاهده، وإلا منع استعادته من جهاز آخر */
    return true;
  } catch (e) {
    console.error("Sheets save error:", e);
    toast("تعذّر الحفظ على الخادم — التعديلات محفوظة على هذا الجهاز وستُرسل عند الحفظ التالي", "err");
    return false;
  }
}

function pa() { saveToSheets(); }

/* قراءة البيانات المحفوظة على هذا الجهاز؛ ترجع true إن وُجدت بيانات صالحة */
function loadLocal() {
  const u = ld("users", null);
  if (!(Array.isArray(u) && u.length && u.some(validUser))) return false;
  setData(normalize({ users: u, contribs: ld("contribs", []), committees: ld("committees", []), expenses: ld("expenses", []), emergencies: ld("emergencies", []), meetings: ld("meetings", []) }));
  return true;
}

function showOffline() {
  showLoader(); const sp = Q(".spinner"); if (sp) sp.style.display = "none";
  Q(".loading-text").innerHTML = 'تعذّر الاتصال بالخادم، ولا توجد بيانات محفوظة على هذا الجهاز.<br>تحقق من الاتصال ثم أعد المحاولة.<br><button class="btn bp" style="margin-top:12px" onclick="location.reload()">إعادة المحاولة</button>';
}

async function initApp() {
  showLoader("جاري تحميل البيانات...");
  const hadLocal = loadLocal();
  let loaded = false;
  if (API_URL) {
    showLoader("جاري الاتصال بـ Google Sheets...");
    loaded = await loadFromSheets();
  }
  if (!loaded) {
    /* جهاز جديد بلا اتصال: لا ننشئ بيانات افتراضية، لأنها كانت تسمح بالدخول بكلمة 1234
       ثم تُدمج فوق بيانات الخادم الحقيقية عند عودة الاتصال */
    if (API_URL && !hadLocal) { showOffline(); return; }
    if (!hadLocal) { const d = defs(); setData({ users: d.u, contribs: d.co, committees: d.cm, expenses: [], emergencies: [], meetings: [] }); paLocal(); }
    if (API_URL && !BASE) setBase(baseOf(allData())); /* ما على الجهاز هو آخر ما نعرفه عن الخادم */
    if (!CM.length) CM = defs().cm;
    if (API_URL) toast("تعذّر الاتصال بالخادم — تعمل الآن على النسخة المحفوظة في هذا الجهاز", "err");
  }
  hideLoader();
  const sid = ld("session", null);
  if (sid) { const u = U.find(x => x.id === sid); if (u && u.active !== false && !isDeleted(u)) { cu = u; enterApp(); return; } }
  Q("#WS").style.display = "block";
}
